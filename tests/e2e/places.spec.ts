import { readFile, writeFile } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { resolve } from "node:path";

import { expect, test, type Page } from "@playwright/test";
import { createServer, type ViteDevServer } from "vite";

import { check } from "../../content-check/check.ts";
import { data } from "../../src/content/raw.ts";

const SITE = "https://gokhan012.github.io";
const SLOW = { timeout: 90_000 };
const MEDIA = resolve("tests/fixtures/media");
type Content = typeof data;

const text = (tr: string, en: string) => ({ tr, en });

/** The content with every optional place filled. The values are examples and exist only in this test. */
function filled(): Content {
  const copy = structuredClone(data);
  Object.assign(copy.site.profile, {
    photo: { src: "/media/photo.webp", width: 400, height: 400, alt: text("Örnek fotoğraf", "Example photo") },
    cv: text("/media/cv-tr.pdf", ""),
    linkedin: "https://www.linkedin.com/in/example",
    lookingFor: { on: true, text: text("Örnek arayış", "Example search") },
    languages: [{ id: "l1", name: text("Örnekçe", "Examplish"), level: text("B2", "B2") }],
    certificates: [
      {
        id: "c1",
        name: text("Örnek belge", "Example certificate"),
        issuer: text("Örnek kurum", "Example school"),
        date: "2025-03",
        href: "https://example.com/",
        file: "",
      },
    ],
  });
  const [school] = copy.experience;
  if (school) Object.assign(school, { start: "2022-09", ongoing: true });
  const project = copy.projects.find(({ id }) => id === "kutu");
  if (project) {
    Object.assign(project, {
      role: text("Örnek rol", "Example role"),
      team: text("Örnek ekip", "Example team"),
      start: "2024",
      end: "2025-02",
      screenshots: [
        { id: "s1", src: "/media/screen-1.webp", width: 900, height: 600, alt: text("Birinci ekran", "First screen") },
        { id: "s2", src: "/media/screen-2.webp", width: 500, height: 900, alt: text("İkinci ekran", "Second screen") },
      ],
      video: { src: "/media/film.mp4", poster: "/media/screen-1.webp", alt: text("Örnek film", "Example film") },
    });
  }
  return copy;
}

const { extras } = data.texts.portfolio;

/** The content with every optional place empty, whatever Gökhan has filled by then. */
function emptied(): Content {
  const copy = structuredClone(data);
  Object.assign(copy.site.profile, {
    photo: { src: "", width: 0, height: 0, alt: text("", "") },
    cv: text("", ""),
    linkedin: "",
    lookingFor: { on: false, text: text("Kapalıyken görünmez", "Not shown while off") },
    languages: [],
    certificates: [],
  });
  for (const entry of copy.experience) Object.assign(entry, { start: "", end: "", ongoing: false });
  for (const project of copy.projects) {
    Object.assign(project, { role: text("", ""), team: text("", ""), start: "", end: "", screenshots: [] });
    Object.assign(project.video, { src: "", poster: "" });
  }
  return copy;
}

test("the home page has an address in each language", async ({ page, request }) => {
  for (const [path, language, title] of [
    ["/", "tr", data.site.home.description.tr],
    ["/en/", "en", data.site.home.description.en],
  ] as const) {
    const html = await (await request.get(path)).text();
    expect(html).toContain(`<html lang="${language}"`);
    expect(html).toContain(`name="description" content="${title}"`);
    expect(html).toContain(`rel="canonical" href="${SITE}${path}"`);
    for (const [to, address] of [
      ["tr", "/"],
      ["en", "/en/"],
      ["x-default", "/"],
    ] as const) {
      expect(html).toMatch(new RegExp(`rel="alternate" hrefLang="${to}" href="${SITE}${address}"`, "i"));
    }
  }
  await page.goto("/en/");
  await expect(page.locator("#hak h2")).toHaveText(data.texts.portfolio.about.title.en);
  await expect(async () => {
    await page.locator("#lang").click();
    await expect(page).toHaveURL(/:\d+\/$/, { timeout: 1000 });
  }).toPass();
  await expect(page.locator("html")).toHaveAttribute("lang", "tr");
  await page.locator("#lang").click();
  await expect(page).toHaveURL(/\/en\/$/);
  // What the head says follows the address.
  const head = () =>
    page.evaluate(() => [
      document.title,
      document.querySelector('link[rel="canonical"]')?.getAttribute("href"),
      document.querySelector('meta[property="og:url"]')?.getAttribute("content"),
      document.querySelector('meta[name="description"]')?.getAttribute("content"),
    ]);
  const { title, description } = data.site.home;
  await expect.poll(head).toEqual([title.en, `${SITE}/en/`, `${SITE}/en/`, description.en]);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("#hak h2")).toHaveText(data.texts.portfolio.about.title.en);
  // The address decides, even if Turkish was chosen before.
  await page.evaluate(() => {
    localStorage.setItem("dil", "tr");
  });
  await page.goto("/en/");
  await expect(page.locator("#hak h2")).toHaveText(data.texts.portfolio.about.title.en);
});

test("the sitemap names every page that exists", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const addresses = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, address]) => address ?? "");
  const visible = data.projects.filter((project) => project.visible);
  expect(addresses).toHaveLength(2 + visible.length * 2);
  for (const address of addresses) {
    expect(address.startsWith(SITE)).toBe(true);
    const answer = await request.get(address.slice(SITE.length));
    expect(answer.status(), address).toBe(200);
    expect(await answer.text()).toContain(`rel="canonical" href="${address}"`);
  }
});

test.describe("with other content", () => {
  test.describe.configure({ mode: "serial" });
  test.setTimeout(180_000);
  let server: ViteDevServer;
  let address: string;

  const open = async (page: Page, path: string) => {
    await page.route("**/media/*", async (route) => {
      const name = new URL(route.request().url()).pathname.slice("/media/".length);
      await route.fulfill({ body: await readFile(resolve(MEDIA, name)), contentType: "image/webp" });
    });
    await page.goto(address + path);
    await page.waitForLoadState("networkidle");
  };
  const serve = async (content: Content) => {
    const file = test.info().outputPath("content.json");
    await writeFile(file, JSON.stringify(content));
    process.env.OTHER_CONTENT = file;
    server = await createServer({
      configFile: resolve("tests/fixtures/other-content.config.ts"),
      logLevel: "error",
      cacheDir: `node_modules/.vite-places-${String(process.pid)}`,
      server: { host: "127.0.0.1", port: 0, hmr: false },
    });
    await server.listen();
    address = `http://127.0.0.1:${String((server.httpServer?.address() as AddressInfo).port)}`;
  };
  test.afterEach(async () => {
    await server.close();
  });

  test("places without content leave nothing behind", async ({ page }) => {
    await serve(emptied());
    await open(page, "/");
    await expect(page.locator("#hak dl")).toHaveCount(1);
    await expect(page.locator("#hak :is(img, h3, a)")).toHaveCount(0);
    await expect(page.locator("#deneyim time")).toHaveCount(0);
    expect(await page.content()).not.toContain("Kapalıyken görünmez");
    await open(page, "/projeler/kutu/");
    await expect(page.locator("main h1")).toBeVisible();
    await expect(page.locator("main :is(dl, video, dialog)")).toHaveCount(0);
  });

  test("every filled place is shown in both languages", async ({ page }) => {
    expect(check(filled(), MEDIA)).toEqual({ errors: [], gaps: [] });
    await serve(filled());
    await open(page, "/");
    const about = page.locator("#hak");
    await expect(about.getByRole("img", { name: "Örnek fotoğraf" })).toBeVisible();
    await expect(about.getByRole("link", { name: extras.cv.tr })).toHaveAttribute("href", "/media/cv-tr.pdf");
    await expect(about.getByRole("link", { name: extras.linkedin.tr })).toBeVisible();
    for (const words of ["Örnek arayış", "Örnekçe", "B2", "Örnek belge", "Örnek kurum"]) {
      await expect(about).toContainText(words);
    }
    await expect(page.locator("#deneyim")).toContainText(`Eyl 2022 – ${extras.present.tr}`);
    await open(page, "/en/");
    await expect(about).toContainText("Example search");
    await expect(about.getByRole("link", { name: extras.cv.en })).toHaveCount(0); // there is none in English
    await expect(page.locator("#deneyim")).toContainText(`Sep 2022 – ${extras.present.en}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test("screenshots open larger and go on by keyboard, button and finger", async ({ page }) => {
    await serve(filled());
    await open(page, "/projeler/kutu/");
    const main = page.locator("main");
    for (const words of ["Örnek rol", "Örnek ekip", "2024 – Şub 2025"]) await expect(main).toContainText(words);
    await expect(main.locator("video")).toHaveAttribute("aria-label", "Örnek film");
    const thumb = main.getByRole("button", { name: "Birinci ekran" });
    const dialog = page.locator("dialog");
    await expect(async () => {
      await thumb.click();
      await expect(dialog).toBeVisible({ timeout: 1000 });
    }).toPass();
    await expect(dialog.getByRole("img", { name: "Birinci ekran" })).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await expect(dialog.getByRole("img", { name: "İkinci ekran" })).toBeVisible();
    await dialog.getByRole("button", { name: extras.previous.tr }).click();
    const picture = dialog.getByRole("img", { name: "Birinci ekran" });
    await expect(picture).toBeVisible();
    // One finger to the left.
    await picture.evaluate((image) => {
      const { left, top, width, height } = image.getBoundingClientRect();
      const y = top + height / 2;
      const send = (type: string, x: number) =>
        image.dispatchEvent(
          new PointerEvent(type, { bubbles: true, pointerId: 5, pointerType: "touch", isPrimary: true, clientX: x, clientY: y }),
        );
      send("pointerdown", left + width * 0.8);
      send("pointermove", left + width * 0.5);
      send("pointerup", left + width * 0.2);
    });
    await expect(dialog.getByRole("img", { name: "İkinci ekran" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(thumb).toBeFocused();
  });

  test("the page works without its projects and with another order of sections", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const other = structuredClone(data);
    const { sections } = other.site;
    for (const section of sections) if (section.id === "projeler") section.visible = false;
    sections.unshift(...sections.splice(2, 1)); // the skills first
    await serve(other);
    await open(page, "/");
    await expect(page.locator("#gl")).toHaveClass(/ready/, SLOW);
    await expect(page.locator("#projeler")).toHaveCount(0);
    await expect(page.locator("#son > *").first()).toHaveAttribute("id", "yetenek");
    await expect(page.locator("header a[href='#projeler']")).toHaveCount(0);
    await page.locator("#inis").click();
    await expect.poll(() => page.evaluate(() => Math.abs(document.getElementById("yetenek")?.getBoundingClientRect().top ?? 999))).toBeLessThan(80);
    await page.locator("#hak").scrollIntoViewIfNeeded();
    await page.evaluate(() => {
      document.getElementById("hak")?.scrollIntoView({ behavior: "instant" });
    });
    await expect(page.locator("header a[href='#hak']")).toHaveAttribute("aria-current", /.+/);
    expect(errors).toEqual([]);
  });
});
