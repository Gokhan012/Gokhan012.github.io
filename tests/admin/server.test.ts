import assert from "node:assert/strict";
import { test } from "node:test";
import { request } from "node:http";
import {
  existsSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
  renameSync,
  unlinkSync,
} from "node:fs";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import sharp from "sharp";
import { repository } from "./repository.ts";
import { startAdmin } from "../../admin/server/server.ts";
import { dataDir, publicDir } from "../../admin/server/files.ts";
import type { Content } from "../../content-check/schema.ts";
import type { Api, Job, State } from "../../admin/api.ts";

test("admin boundaries, editing, private media, publishing to a bare remote and restoring", async (t) => {
  const { root, git, dir, remote } = repository();

  const initial = git("rev-parse", "HEAD");
  let preview: Content | undefined;
  const server = await startAdmin(root, async () => ({
    origin: "http://127.0.0.1:4100",
    update(value) {
      preview = value;
    },
    async close() {
      return;
    },
  }));
  t.after(async () => {
    await server.close();
    unlinkSync(join(root, "node_modules"));
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  });
  const headers = { "x-admin-token": server.url.split("=")[1] ?? "", origin: server.origin };
  const call = async <K extends keyof Api>(key: K, input?: Api[K]["send"], status = 200, query = "") => {
    const [method, path] = key.split(" ");
    const response = await fetch(server.origin + path + query, {
      method,
      headers,
      body: input instanceof Blob ? input : JSON.stringify(input),
    });
    const body = (await response.json()) as Api[K]["get"];
    assert.equal(response.status, status, key + " " + JSON.stringify(body).slice(0, 300));
    return body;
  };
  const state = async () => (await call("GET /api/state")) as State & { content: Content };
  assert.equal((await fetch(server.origin + "/api/state")).status, 403);
  for (const origin of ["", "https://example.invalid"]) {
    assert.equal(
      (await fetch(server.origin + "/api/save", { method: "POST", headers: { ...headers, origin } })).status,
      403,
    );
  }
  assert.equal(
    await new Promise((resolve) => {
      request(server.origin + "/api/state", { headers: { ...headers, host: "example.invalid" } }, (r) => {
        r.resume();
        resolve(r.statusCode);
      }).end();
    }),
    403,
  );
  assert.equal((await fetch(server.origin)).headers.get("x-frame-options"), "DENY");
  const original = await state();
  const content = structuredClone(original.content);
  const { version } = original;

  const unknown = { ...content, site: { ...content.site, unknown: true } };
  await call("POST /api/save", { version, content: unknown }, 422);
  await call("POST /api/media/delete", { src: "/media/../site.json" }, 400);
  await call("POST /api/drafts/delete", { id: "../site", changed: "" }, 422);
  await call("POST /api/upload", new Blob(["not a jpeg"]), 422, "?name=photo.jpg");
  for (const format of ["png", "avif", "webp"] as const) {
    const bytes = await sharp({ create: { width: 12, height: 16, channels: 3, background: "blue" } })
      .toFormat(format)
      .toBuffer();
    const result = await call("POST /api/upload", new Blob([Uint8Array.from(bytes)]));
    assert.equal(result.file.width, 12);
    assert.equal(result.file.height, 16);
    assert.equal(result.file.kind, "image");
    await call("POST /api/media/delete", { src: result.file.src });
  }
  // What comes while a picture is still being worked on waits for it instead of being refused.
  const large = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: "green" } }).png().toBuffer();
  const [slow] = await Promise.all([
    call("POST /api/upload", new Blob([Uint8Array.from(large)])),
    call("PUT /api/preview", { content }),
    call("POST /api/save", { content, version }),
  ]);
  await call("POST /api/media/delete", { src: slow.file.src });
  const pdf = new Blob(["%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF"]);
  await call("POST /api/upload", pdf, 422, "?name=cv.pdf");
  const attachment = await call("POST /api/upload", pdf, 200, "?name=cv.pdf&understood=1");
  await call("POST /api/media/delete", { src: attachment.file.src });
  const media = join(root, publicDir);
  renameSync(media, media + "-safe");
  symlinkSync(dir, media, "junction");
  await call("POST /api/upload", pdf, 400, "?understood=1");
  unlinkSync(media);
  renameSync(media + "-safe", media);
  const image = await sharp({ create: { width: 2400, height: 1200, channels: 3, background: "red" } })
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toBuffer();
  const { file } = await call("POST /api/upload", new Blob([Uint8Array.from(image)]), 200, "?draft=1&name=other.exe");
  assert.equal(file.width, 1000);
  assert.equal(file.height, 2000);
  assert.match(file.src, /^\/taslak-media\/[a-f0-9-]+\.webp$/);
  const privateFile = join(root, "admin/drafts/media", file.src.split("/")[2] ?? "");
  const meta = await sharp(readFileSync(privateFile)).metadata();
  assert.equal(meta.exif, undefined);
  const base = content.projects[0];
  assert.ok(base);
  const project = structuredClone(base);
  project.id = "example";
  project.slug = { tr: "ornek", en: "example" };
  delete project.slide;
  project.screenshots = [{ id: "shot", src: file.src, width: 1000, height: 2000, alt: project.name }];
  const draft = { id: "example", list: "projects" as const, entry: project, changed: "" };
  await call("PUT /api/drafts", { ...draft, entry: { unknown: true } }, 422);
  await call("PUT /api/drafts", draft);
  // Two windows with the same draft: the second does not overwrite what the first saved.
  const seen = (await state()).drafts;
  assert.equal(seen.length, 1);
  const changed = seen[0]?.changed ?? "";
  await call("PUT /api/drafts", draft, 409);
  await call("POST /api/drafts/delete", { id: draft.id, changed: "" }, 409);
  await call("POST /api/drafts/publish", { version, id: draft.id, changed: "" }, 409);
  assert.deepEqual((await state()).drafts, seen);
  // A draft that was deleted in one window does not come back when the other saves an old edit of it.
  const gone = { ...draft, id: "gone" };
  const stamp = (await call("PUT /api/drafts", gone)).drafts.find((d) => d.id === "gone")?.changed ?? "";
  await call("POST /api/drafts/delete", { id: "gone", changed: stamp });
  await call("PUT /api/drafts", { ...gone, changed: stamp }, 409);
  // An upload that stands still keeps nobody waiting.
  const stuck = request(server.origin + "/api/upload", { method: "POST", headers: { ...headers, "content-length": 1000 } });
  stuck.on("error", () => undefined);
  stuck.write("half");
  await wait(100);
  await Promise.race([
    call("POST /api/save", { content, version }),
    wait(3000).then(() => assert.fail("The upload blocks the others.")),
  ]);
  stuck.destroy();
  const unsaved = structuredClone(content);
  unsaved.projects.push(project);
  assert.deepEqual((await call("PUT /api/preview", { content: unsaved })).problems, []);
  assert.ok(JSON.stringify(preview) === JSON.stringify(unsaved));
  assert.equal((await state()).version, version);
  assert.equal(git("status", "--porcelain"), "");
  const twice = await call("PUT /api/drafts", { ...draft, changed, entry: { ...project, slug: base.slug } });
  const again = twice.drafts[0]?.changed ?? "";
  await call("POST /api/drafts/publish", { version, id: draft.id, changed: again }, 422);
  assert.ok(existsSync(privateFile));
  assert.equal(
    (await state()).media.some((m) => !m.draft),
    false,
  );
  const last = (await call("PUT /api/drafts", { ...draft, changed: again })).drafts[0]?.changed ?? "";
  const published = await call("POST /api/drafts/publish", { version, id: draft.id, changed: last });
  assert.equal(published.drafts.length, 0);
  // A preview of the draft that was still on its way: its picture has moved, which is a note and no failure.
  assert.match((await call("PUT /api/preview", { content: unsaved })).problems[0]?.path.join(".") ?? "", /screenshots/);
  assert.equal(existsSync(privateFile), false);
  const publicFile = published.media[0];
  assert.ok(publicFile?.usedBy.length);
  await call("POST /api/media/delete", { src: publicFile.src }, 409);
  await call("POST /api/save", { content, version }, 409);
  const next = (await state()).content;
  next.projects.reverse();
  next.experience.pop();
  next.site.home.title.en = "literal $(echo hi) & | ;";
  const saved = await call("POST /api/save", { content: next, version: published.version });
  assert.ok((await call("GET /api/changes")).changes.some((c) => c.after === next.site.home.title.en));
  const site = join(root, dataDir, "site.json");
  const savedText = readFileSync(site);
  writeFileSync(site, Buffer.concat([savedText, Buffer.from("\n")]));
  await call("POST /api/save", { content: next, version: saved.version }, 409);
  writeFileSync(site, savedText);
  await call("POST /api/save", { version, content }, 409);
  git("switch", "-c", "other");
  await call("POST /api/send", { version: saved.version }, 409);
  git("switch", "develop");
  writeFileSync(join(root, "unrelated"), "other");
  git("add", "unrelated");
  await call("POST /api/send", { version: saved.version }, 409);
  git("restore", "--staged", "unrelated");
  let job: Job | null = await call("POST /api/send", { version: saved.version });
  await call("POST /api/send", { version: saved.version }, 409);
  for (let i = 0; i < 900 && !job?.finished; i++) {
    await wait(100);
    job = await call("GET /api/job");
  }
  assert.ok(job?.commit, job?.error);
  const client = join(root, "build/client");
  await t.test("the built site excludes the editor, its API and image library", () => {
    const root = client;
    const files = readdirSync(root, { recursive: true, encoding: "utf8" });
    assert.ok(files.includes("index.html"));
    const privateText =
      /x-admin-token|taslak-media|\/api\/drafts|admin\/(server|ui|drafts)|Yönetim Paneli|Bu depo herkese açık|@img\/sharp|libvips|sharp[.]node|MediaManager|PreviewPane|DraftsView/i;
    for (const file of files) {
      assert.doesNotMatch(file.replaceAll("\\", "/"), privateText);
      if (/\.(js|css|html|map|data|json)$/.test(file))
        assert.equal(privateText.test(readFileSync(join(root, file), "utf8")), false, file);
    }
  });

  const sent = git("rev-parse", "HEAD");
  assert.equal(git("--git-dir=" + remote, "rev-parse", "develop"), sent);
  assert.equal(git("--git-dir=" + remote, "branch", "--list", "main"), "");
  assert.equal(git("ls-files", "unrelated", "admin/drafts"), "");
  assert.equal((await call("GET /api/history")).length, 2);
  const restored = await call("POST /api/restore", { commit: initial, version: saved.version });
  assert.deepEqual(restored.content, original.content);
  assert.equal(restored.unsent, true);
  assert.notEqual(git("rev-parse", "HEAD"), sent);
  assert.equal(git("--git-dir=" + remote, "rev-parse", "develop"), sent);
  // A commit on another checkout must block the next send.
  const other = join(dir, "other");
  git("clone", remote, other);
  git(
    "-C",
    other,
    "-c",
    "user.name=Other",
    "-c",
    "user.email=other@example.invalid",
    "commit",
    "--allow-empty",
    "-m",
    "Newer",
  );
  git("-C", other, "push", "origin", "develop");
  await call("POST /api/send", { version: restored.version }, 409);
});
