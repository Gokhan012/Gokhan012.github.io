// npm run test:panel
// The whole way through the real panel in a browser: add, edit, reorder, delete, upload, save, send, restore. The
// repository and its "GitHub" are folders made for this test.
import assert from "node:assert/strict";
import { existsSync, readFileSync, rmSync, unlinkSync } from "node:fs";
import { EventEmitter, once } from "node:events";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { chromium, expect, type Page } from "@playwright/test";
import sharp from "sharp";
import { startPreview } from "../../admin/server/preview.ts";
import { startAdmin } from "../../admin/server/server.ts";
import type { Content } from "../../content-check/schema.ts";
import { repository } from "./repository.ts";

const SHOTS = process.env.PANEL_SHOTS;
const { root, git, dir, remote } = repository();
const start = git("rev-parse", "HEAD");
const read = <K extends keyof Content>(name: K) =>
  JSON.parse(readFileSync(join(root, "src/content/data", `${name}.json`), "utf8")) as Content[K];
const before = { projects: read("projects"), experience: read("experience"), skills: read("skills") };

const server = await startAdmin(root, startPreview);
const browser = await chromium.launch();
const errors: string[] = [];

/** All texts of the data, except what the panel keeps to itself. */
function leaves(node: unknown, path: (string | number)[] = []): (string | number)[][] {
  if (Array.isArray(node)) return node.flatMap((entry, i) => leaves(entry, [...path, i]));
  if (!node || typeof node !== "object") return path[path.length - 1] === "id" ? [] : [path];
  const keys = Object.keys(node);
  if (keys.length === 2 && "tr" in node && "en" in node) return [path];
  return Object.entries(node).flatMap(([key, child]) => leaves(child, [...path, key]));
}

const menu = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Bölüm menüsü" }).getByRole("button", { name: new RegExp(`^${name}`) }).click();
const field = (page: Page, path: string) => page.locator(`[data-field-path="${path}"]`);
const approve = (page: Page) => page.getByRole("button", { name: "Onayla" }).click();
const save = async (page: Page) => {
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(page.getByRole("button", { name: "Kaydet", exact: true })).toBeDisabled();
  await expect(page.getByText(/^Değişikliklerin kaydedildi\.$/)).toBeVisible();
};
const shot = async (page: Page, name: string) => {
  if (SHOTS) await page.screenshot({ path: join(SHOTS, `panel-${name}.png`) });
};
async function step(name: string, run: () => Promise<void>) {
  const from = Date.now();
  await run();
  assert.deepEqual(errors, [], name);
  console.log(`  ok ${name} (${String(Date.now() - from)} ms)`);
}

try {
  const context = await browser.newContext({ viewport: { width: 1600, height: 950 } });
  const page = await context.newPage();
  let edited = false;
  page.on("pageerror", (error) => {
    // Only the preview hydrates. When the content changes while its page starts, React builds the page again with the new
    // content, which is what should be seen; the steps below check that it is.
    // Before the first edit such an error is a fault.
    if (!edited || !error.message.startsWith("Hydration failed")) errors.push(error.message);
  });
  page.on("console", (message) => {
    // Only the panel itself. The preview reloads while it is being read.
    if (message.type() === "error" && message.location().url.startsWith(server.origin)) errors.push(`${message.location().url}: ${message.text()}`);
  });
  const site = page.frameLocator('iframe[title="Canlı site önizlemesi"]');

  await step("without the key of this start the panel shows nothing", async () => {
    await page.goto(server.origin);
    await expect(page.getByRole("heading", { name: "Paneli npm run admin ile aç" })).toBeVisible();
  });

  await step("the panel opens, hides its key and shows the real page", async () => {
    await page.goto("about:blank");
    await page.goto(server.url);
    await page.reload();
    await expect(page.getByRole("heading", { name: "Yönetim Paneli" })).toBeVisible();
    assert.equal(page.url(), server.origin + "/");
    await expect(site.locator("h1")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("button", { name: "Yayına al" })).toBeDisabled();
    await shot(page, "start");
  });

  await step("every value of the data has its field", async () => {
    const where: [string, (keyof Content)[]][] = [
      ["Deneyim", ["experience"]],
      ["Yetenekler", ["skills"]],
      ["Telefon ekranı", ["phone"]],
      ["Laptop ekranı", ["laptop", "questions"]],
      ["Sahne etiketleri", ["labels"]],
      ["Diğer yazılar", ["texts"]],
    ];
    const missing: string[] = [];
    const look = async (paths: (string | number)[][]) => {
      const shown = new Set(
        await page.locator("[data-field-path]").evaluateAll((all) => all.map((el) => el.getAttribute("data-field-path"))),
      );
      for (const path of paths) {
        // A list of choices and a picture with its size are one field, a CV has one for each language.
        if (![path, path.slice(0, -1), [...path, "tr"]].some((at) => shown.has(at.join(".")))) missing.push(path.join("."));
      }
    };
    for (const [name, files] of where) {
      await menu(page, name);
      for (const file of files) await look(leaves(read(file), [file]));
    }
    await menu(page, "Projeler");
    for (const [i, project] of before.projects.entries()) {
      await page.getByRole("tab").nth(i).click();
      await look(leaves(project, ["projects", i]));
    }
    await menu(page, "Profil");
    const { home, profile } = read("site");
    await look([...leaves(home, ["site", "home"]), ...leaves(profile, ["site", "profile"])]);
    assert.deepEqual(missing, []);
  });

  await step("an edit is in the page at once, marked, and asks before leaving", async () => {
    edited = true;
    await menu(page, "Diğer yazılar");
    await page.getByRole("searchbox").fill(read("texts").portfolio.about.title.tr);
    await page.getByRole("button", { name: /Hakkımda › Başlık/ }).first().click();
    const title = field(page, "texts.portfolio.about.title");
    await title.getByLabel("Türkçe").fill("Ben kimim <b>&");
    await expect(title.getByText("Değişti")).toBeVisible();
    await expect(site.locator("#hak h2")).toHaveText("Ben kimim <b>&", { timeout: 15_000 });
    await title.getByLabel("İngilizce").fill("");
    await expect(title.getByText("İngilizcesi eksik")).toBeVisible();
    let asked = false;
    page.once("dialog", (dialog) => {
      asked = dialog.type() === "beforeunload";
      void dialog.dismiss();
    });
    await page.reload({ timeout: 3000 }).catch(() => undefined);
    assert.ok(asked);
    await title.getByLabel("İngilizce").fill("Who am I");
    await shot(page, "edit");
  });

  await step("experience: add, reorder by button and keyboard, delete, undo", async () => {
    await menu(page, "Deneyim");
    await page.getByRole("button", { name: "Deneyim ve eğitim: yeni ekle" }).click();
    const last = before.experience.length;
    const entry = (path: string) => field(page, `experience.${String(last)}.${path}`);
    await entry("title").getByLabel("Türkçe").fill("Deneme kaydı");
    await entry("title").getByLabel("İngilizce").fill("Sample entry");
    await entry("text").getByLabel("Türkçe").fill("Açıklama");
    await entry("text").getByLabel("İngilizce").fill("Text");
    await entry("start").getByRole("textbox").fill("2026-13");
    await expect(entry("start").getByText("Tarihi YYYY veya YYYY-AA biçiminde yaz.")).toBeVisible();
    await expect(page.getByText("Önizleme, aşağıda işaretli alanlar düzelince yenilenir.")).toBeVisible();
    await entry("start").getByRole("textbox").fill("2026-06");
    await page.getByRole("button", { name: "Deneme kaydı yukarı taşı" }).click();
    await field(page, `experience.${String(last - 1)}.title`).getByLabel("Türkçe").press("Alt+ArrowUp");
    await expect(field(page, `experience.${String(last - 2)}.title`).getByLabel("Türkçe")).toHaveValue("Deneme kaydı");
    await page.getByRole("button", { name: "Deneme kaydı sil" }).click();
    await approve(page);
    await expect(page.getByLabel("Türkçe").and(page.locator('[value="Deneme kaydı"]'))).toHaveCount(0);
    await page.getByRole("button", { name: "Geri al", exact: true }).click();
    await expect(field(page, `experience.${String(last - 2)}.title`).getByLabel("Türkçe")).toHaveValue("Deneme kaydı");
  });

  await step("deleting a project takes it out of every list", async () => {
    await menu(page, "Projeler");
    await page.getByRole("tab", { name: /Fiksera/ }).click();
    await page.getByRole("button", { name: "Projeyi sil" }).click();
    await approve(page);
    await expect(page.getByRole("tab", { name: /Fiksera/ })).toHaveCount(0);
    await expect(page.getByText("Düzeltilmesi gereken alanlar")).toHaveCount(0);
    await page.getByRole("tab").nth(1).click();
    await page.getByRole("button", { name: "← Sola taşı" }).click();
  });

  await step("save writes the files", async () => {
    await save(page);
    assert.equal(read("texts").portfolio.about.title.tr, "Ben kimim <b>&");
    assert.equal(read("experience").at(-3)?.title.tr, "Deneme kaydı");
    const projects = read("projects").map((p) => p.id);
    assert.deepEqual(projects.slice(0, 2), [before.projects[1]?.id, before.projects[0]?.id]);
    assert.ok(!projects.includes("fiksera"));
    assert.ok(!JSON.stringify([read("site"), read("skills")]).includes('"fiksera"'));
    assert.equal(git("rev-parse", "HEAD"), start);
  });

  await step("a photo loses its place and size, a PDF is asked about first", async () => {
    await menu(page, "Profil");
    const photo = await sharp({ create: { width: 3000, height: 1500, channels: 3, background: "#b8532f" } })
      .withExif({ IFD0: { Copyright: "secret" }, IFD3: { GPSLatitudeRef: "N" } })
      .jpeg()
      .toBuffer();
    const place = field(page, "site.profile.photo");
    // Dropped, as from a folder.
    const data = await page.evaluateHandle((bytes) => {
      const transfer = new DataTransfer();
      transfer.items.add(new File([Uint8Array.from(bytes)], "me.jpg", { type: "image/jpeg" }));
      return transfer;
    }, [...photo]);
    await place.dispatchEvent("drop", { dataTransfer: data });
    await expect(place.getByText(/EXIF, GPS/)).toBeVisible({ timeout: 15_000 });
    await place.getByLabel("Türkçe").fill("Portre");
    await place.getByLabel("İngilizce").fill("Portrait");
    // The picture is really drawn in the panel, not only linked.
    await expect.poll(() => place.locator("img").evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(2000);
    const cv = field(page, "site.profile.cv.tr");
    await cv.locator('input[type="file"]').setInputFiles({
      name: "cv.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF"),
    });
    await expect(cv.getByRole("button", { name: "PDF dosyasını yükle" })).toBeDisabled();
    await cv.getByLabel(/herkese açık olacağını anladım/).check();
    await cv.getByRole("button", { name: "PDF dosyasını yükle" }).click();
    await expect(cv.getByText(/olduğu gibi saklandı/)).toBeVisible();
    await shot(page, "profile");
    await save(page);
    const { profile } = read("site");
    const file = readFileSync(join(root, "public", profile.photo.src));
    const meta = await sharp(file).metadata();
    assert.deepEqual([meta.format, meta.width, meta.height, meta.exif], ["webp", 2000, 1000, undefined]);
    assert.ok(!file.includes("secret"));
    assert.ok(existsSync(join(root, "public", profile.cv.tr)));
  });

  await step("text typed while a draft is being saved stays, and a second window adds to it", async () => {
    await menu(page, "Taslaklar");
    await page.getByRole("button", { name: "+ Yetenek taslağı" }).click();
    const name = (where: Page) => field(where, "draft.name");
    await name(page).getByLabel("Türkçe").fill("Birinci");
    const gate = new EventEmitter();
    const held = once(gate, "open");
    await page.route("**/api/drafts", async (route) => {
      await held;
      await route.continue();
    });
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await name(page).getByLabel("Türkçe").fill("İkinci");
    gate.emit("open");
    await expect(page.getByText("Taslaklar kaydedildi.")).toBeVisible();
    await expect(name(page).getByLabel("Türkçe")).toHaveValue("İkinci");
    await page.unroute("**/api/drafts");
    await page.getByRole("button", { name: "Taslağı kaydet" }).click();
    await expect(page.getByText("Taslak kaydedildi.")).toBeVisible();

    const second = await context.newPage();
    await second.goto(server.url);
    await menu(second, "Taslaklar");
    await name(page).getByLabel("Türkçe").fill("Üçüncü");
    await page.getByRole("button", { name: "Taslağı kaydet" }).click();
    await expect(page.getByRole("button", { name: "Taslağı kaydet" })).toBeDisabled();
    await name(second).getByLabel("İngilizce").fill("Third");
    await second.getByRole("button", { name: "Taslağı kaydet" }).click();
    await second.getByRole("button", { name: "Güncel halini al, yazdıklarımı koru" }).click();
    await expect(name(second).getByLabel("Türkçe")).toHaveValue("Üçüncü");
    await expect(name(second).getByLabel("İngilizce")).toHaveValue("Third");
    await second.getByRole("button", { name: "Taslağı kaydet" }).click();
    await expect(second.getByRole("button", { name: "Taslağı kaydet" })).toBeDisabled();
    await second.getByRole("button", { name: "Taslağı sil" }).click();
    await approve(second);
    await expect(second.getByText(/Henüz taslak yok/)).toBeVisible();
    await second.close();
    await page.reload();
    await expect(page.getByRole("heading", { name: "Yönetim Paneli" })).toBeVisible();
  });

  await step("a draft project gets all its fields and its picture, and only then reaches the site", async () => {
    await menu(page, "Taslaklar");
    await page.getByRole("button", { name: "+ Proje taslağı" }).click();
    const both = async (path: string, tr: string, en: string) => {
      await field(page, `draft.${path}`).getByLabel("Türkçe").fill(tr);
      await field(page, `draft.${path}`).getByLabel("İngilizce").fill(en);
    };
    await both("name", "Yağmur Ölçer", "Rain Gauge");
    // Without all its fields it has no page yet: the site stays, no error page.
    await wait(1500);
    await expect(site.locator("h1")).toBeVisible();
    await expect(site.getByText("Application Error")).toHaveCount(0);
    await expect(field(page, "draft.slug").getByLabel("Türkçe")).toHaveValue("yagmur-olcer");
    await expect(field(page, "draft.slug").getByLabel("İngilizce")).toHaveValue("rain-gauge");
    await both("description", "Yağmuru ölçer.", "Measures rain.");
    await page.getByText("Hızlı bakış", { exact: true }).last().click();
    await both("quick.description", "Yağmuru ölçer.", "Measures rain.");
    await both("quick.tools", "C", "C");
    await field(page, "draft.tags").getByLabel("Donanım").check();
    await page.getByRole("button", { name: "Ekran görüntüleri: yeni ekle" }).click();
    const picture = field(page, "draft.screenshots.0");
    await picture.locator('input[type="file"]').setInputFiles({
      name: "a.png",
      mimeType: "image/png",
      buffer: await sharp({ create: { width: 640, height: 400, channels: 3, background: "#1f8a5f" } })
        .png()
        .toBuffer(),
    });
    await expect(picture.getByText(/EXIF, GPS/)).toBeVisible({ timeout: 15_000 });
    await picture.getByLabel("Türkçe").fill("Ekran");
    await picture.getByLabel("İngilizce").fill("Screen");
    await expect(site.locator("h1")).toHaveText("Yağmur Ölçer", { timeout: 20_000 });
    await expect(site.getByRole("img", { name: "Ekran" }).first()).toBeVisible();
    await shot(page, "draft");
    await page.getByRole("button", { name: "Taslağı kaydet" }).click();
    await expect(page.getByText("Taslak kaydedildi.")).toBeVisible();
    assert.ok(!read("projects").some((p) => p.slug.tr === "yagmur-olcer"));
    assert.equal(git("status", "--porcelain", "admin"), "");
    await page.getByRole("button", { name: "Siteye ekle" }).click();
    await approve(page);
    await expect(page.getByText("Taslak site verilerine eklendi.")).toBeVisible();
    const added = read("projects").at(-1);
    assert.equal(added?.slug.tr, "yagmur-olcer");
    assert.equal(added?.visible, true);
    assert.match(added?.screenshots[0]?.src ?? "", /^\/media\//);
    assert.ok(existsSync(join(root, "public", added?.screenshots[0]?.src ?? "")));
  });

  await step("send shows the changes, builds, commits and pushes only the content", async () => {
    await page.getByRole("button", { name: "Gönder", exact: true }).first().click();
    const dialog = page.getByRole("dialog", { name: "Değişiklikleri gönder" });
    await expect(dialog.getByText("Sonra: Ben kimim <b>&")).toBeVisible();
    await shot(page, "send");
    await expect(dialog).not.toContainText(/photo|width|height|visible|screenshots/);
    await dialog.getByRole("button", { name: "Gönder", exact: true }).click();
    await expect(dialog.getByText("Tamamlandı. Değişiklikler gönderildi.")).toBeVisible({ timeout: 120_000 });
    await dialog.getByRole("button", { name: "Kapat" }).click();
    const sent = git("rev-parse", "HEAD");
    assert.equal(git("--git-dir=" + remote, "rev-parse", "develop"), sent);
    const names = git("diff", "--name-only", start, sent).split("\n");
    assert.ok(names.length > 4 && names.every((name) => /^(src\/content\/data|public\/media)\//.test(name)), names.join());
    const built = readFileSync(join(root, "build/client/projeler/yagmur-olcer/index.html"), "utf8");
    assert.ok(built.includes("Yağmur Ölçer"));
    await expect(page.getByText("Gönderilmedi")).toHaveCount(0);
  });

  await step("history brings the first version back as a new commit", async () => {
    await menu(page, "Geçmiş");
    await page.getByRole("button", { name: "Bu sürüme dön" }).last().click();
    await approve(page);
    await expect(page.getByText("Önceki sürüm geri yüklendi.")).toBeVisible();
    assert.deepEqual(read("projects"), before.projects);
    assert.deepEqual(read("experience"), before.experience);
    assert.deepEqual(read("skills"), before.skills);
    assert.equal(git("rev-list", "--count", `${start}..HEAD`), "2");
    await expect(page.getByText("Gönderilmedi")).toBeVisible();
  });

  assert.deepEqual(errors, []);
  console.log("The panel works from start to end.");
} catch (error) {
  // GitHub shows such a line without signing in.
  const text = (error instanceof Error ? (error.stack ?? error.message) : String(error)).slice(0, 1500);
  if (process.env.GITHUB_ACTIONS) console.log(`::error title=panel::${text.replaceAll("%", "%25").replaceAll("\n", "%0A")}`);
  throw error;
} finally {
  await browser.close();
  await server.close();
  unlinkSync(join(root, "node_modules"));
  rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
}
