import assert from "node:assert/strict";
import { rmSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { Files } from "../../admin/server/files.ts";
import { startPreview } from "../../admin/server/preview.ts";
import type { Content } from "../../content-check/schema.ts";
import { repository } from "./repository.ts";

test("the preview stays whole while the content changes, and keeps the files of the panel to itself", async (t) => {
  const { root, dir } = repository();
  const files = new Files(root);
  const preview = await startPreview(files, "http://127.0.0.1:1");
  t.after(async () => {
    await preview.close();
    unlinkSync(join(root, "node_modules"));
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  });
  const content = files.snapshot().content as Content;
  const titled = (title: string) => {
    const next = structuredClone(content);
    next.site.home.title.tr = title;
    return next;
  };
  // The very first pages take a second or two. The content keeps changing all that time.
  let built = false;
  const pages = Promise.all(["/", "/en/", "/projeler/kutu/"].map((path) => fetch(preview.origin + path))).finally(() => {
    built = true;
  });
  let title = "";
  for (let i = 0; !built; i++) {
    title = `Başlık ${String(i)}`;
    preview.update(titled(title));
    await wait(150);
  }
  for (const page of await pages) assert.equal(page.status, 200, (await page.text()).slice(0, 600));
  assert.match(await (await fetch(preview.origin + "/")).text(), new RegExp(`<title>${title}</title>`));
  // The last content counts, also when it is the one shown already; and a visitor who left does not block the rest.
  const html = async (path: string, ms = 20_000) => (await fetch(preview.origin + path, { signal: AbortSignal.timeout(ms) })).text();
  for (let round = 0; round < 3; round++) {
    const first = html("/");
    await wait(5);
    preview.update(titled("Vazgeçilen"));
    await html("/en/", 1).catch(() => undefined);
    preview.update(titled(title));
    await first;
    assert.match(await html("/"), new RegExp(`<title>${title}</title>`));
    preview.update(titled("Sonraki"));
    assert.match(await html("/"), /<title>Sonraki<\/title>/);
    preview.update(titled(title));
  }
  for (const path of ["/api/state", "/admin/api.ts", "/admin/drafts/a.json", "/src/content/data/site.json", "/.git/config"])
    assert.equal((await fetch(preview.origin + path)).status, 403, path);
});
