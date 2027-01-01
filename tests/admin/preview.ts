// node tests/with-browser-lock.ts node tests/admin/preview.ts
import assert from "node:assert/strict";
import { request } from "node:http";
import { chromium } from "@playwright/test";
import { startAdmin } from "../../admin/server/server.ts";
import { startPreview } from "../../admin/server/preview.ts";
import type { Content } from "../../content-check/schema.ts";

const server = await startAdmin(process.cwd(), startPreview);
try {
  const headers = { "x-admin-token": server.url.split("=")[1] ?? "", origin: server.origin };
  const state = async () =>
    (await (await fetch(server.origin + "/api/state", { headers })).json()) as { content: Content; version: string };
  const { content, version } = await state();
  for (const path of ["/api/state", "/admin/api.ts", "/admin/drafts/media/a.webp", "/src/content/data/site.json"]) {
    assert.equal((await fetch(server.preview + path)).status, 403, path);
  }
  assert.equal(
    await new Promise((resolve) =>
      request(server.preview, { headers: { host: "example.invalid" } }, (r) => {
        r.resume();
        resolve(r.statusCode);
      }).end(),
    ),
    403,
  );
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const response = await page.goto(server.preview + "/en/?gece=1");
    assert.equal(response?.headers()["content-security-policy"], "frame-ancestors " + server.origin);
    await page.waitForSelector("html[lang=en].night", { state: "attached" });
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => scrollTo(0, 1050));
    await page.waitForFunction(() => scrollY === 1050);
    content.site.home.title.en = "Unsaved preview";
    const result = await fetch(server.origin + "/api/preview", {
      method: "PUT",
      headers,
      body: JSON.stringify({ content }),
    });
    assert.equal(result.status, 200);
    await page.waitForFunction(
      () => document.querySelector("h1")?.textContent === "Unsaved preview" && scrollY === 1050,
    );
    assert.equal((await state()).version, version);
    await page.goto(server.preview + "/?gece=0");
    await page.waitForSelector("html[lang=tr]:not(.night)", { state: "attached" });
    console.log("Preview boundaries, language, theme, unsaved edits and scroll passed.");
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
