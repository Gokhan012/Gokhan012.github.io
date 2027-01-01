import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

test("the built site excludes the editor, its API and image library", () => {
  const root = "build/client";
  const files = readdirSync(root, { recursive: true, encoding: "utf8" });
  assert.ok(files.includes("index.html"), "Run npm run build first");
  const privateText =
    /x-admin-token|taslak-media|\/api\/drafts|admin\/(server|ui|drafts)|Yönetim Paneli|Bu depo herkese açık|@img\/sharp|libvips|sharp[.]node|MediaManager|PreviewPane|DraftsView/i;
  for (const file of files) {
    assert.doesNotMatch(file.replaceAll("\\", "/"), privateText);
    if (/\.(js|css|html|map|data|json)$/.test(file))
      assert.equal(privateText.test(readFileSync(join(root, file), "utf8")), false, file);
  }
});
