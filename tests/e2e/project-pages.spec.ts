import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "@playwright/test";

import { messages, projects, slugs } from "../../src/content/published.ts";

const visibleProjects = projects.flatMap((p) => {
  const slug = slugs[p.id];
  return slug ? [{ id: p.id, tr: slug.tr, en: slug.en }] : [];
});

const pages = visibleProjects.flatMap(({ tr, en }) => [
  { path: `/projeler/${tr}/`, lang: "tr" as const, other: `/en/projects/${en}/` },
  { path: `/en/projects/${en}/`, lang: "en" as const, other: `/projeler/${tr}/` },
]);

test("every visible project page is ready without JavaScript and has its own title and description", () => {
  expect(visibleProjects.length).toBeGreaterThan(0);
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  for (const { path, lang, other } of pages) {
    const html = readFileSync(join("build/client", path, "index.html"), "utf8");
    expect(html).toContain(`<html lang="${lang}"`);
    expect(html).toContain(`rel="canonical" href="https://gokhan012.github.io${path}"`);
    expect(html).toContain(`href="https://gokhan012.github.io${other}"`);
    titles.add((/<title>(.*?)<\/title>/.exec(html)?.[1] ?? "") + lang);
    descriptions.add(/name="description" content="(.*?)"/.exec(html)?.[1] ?? "");
    const picture = /property="og:image" content="https:\/\/gokhan012\.github\.io(.*?)"/.exec(html)?.[1] ?? "missing";
    expect(readFileSync(join("build/client", picture)).length).toBeGreaterThan(1000);
  }
  expect(titles.size).toBe(pages.length);
  expect(descriptions.size).toBe(pages.length);
});

test("project pages load without errors and fit the window", async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  for (const { path, lang } of pages) {
    // Until everything is there: a page that is left earlier reports its cancelled downloads as errors.
    await page.goto(path, { waitUntil: "networkidle" });
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
  expect(errors).toEqual([]);
});

test("a project opens from the home page, changes language and leads back", async ({ page }) => {
  const chosen = visibleProjects.find((p) => p.id === "kutu") ?? visibleProjects[0];
  expect(chosen).toBeDefined();
  if (!chosen) return;

  await page.goto("/");
  await page.locator(`#p-${chosen.id} h3 a`).click();
  await expect(page).toHaveURL(new RegExp(`/projeler/${chosen.tr}/$`));
  if (chosen.id === "kutu") {
    await page.locator("#kilitle").click();
    await expect(page.locator("#kilitle")).toHaveText(messages.tr.portfolio.demos.kutu.unlock);
  }
  await page.getByRole("link", { name: messages.tr.shell.header.changeLanguage }).click();
  await expect(page).toHaveURL(new RegExp(`/en/projects/${chosen.en}/$`));
  if (chosen.id === "kutu") {
    await expect(page.locator("#kilitle")).toHaveText(messages.en.portfolio.demos.kutu.lock);
  }
  await page.getByRole("link", { name: messages.en.shell.header.sections.projeler, exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("#projeler h2")).toBeInViewport();
});

test("every visible project card has a clear link to its page in both languages", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const links = page.locator("#projeler [data-page-link]");
  for (const language of ["tr", "en"] as const) {
    if (language === "en") await page.locator("#lang").click();
    await expect(links).toHaveText(visibleProjects.map(() => messages[language].portfolio.projects.page));
    const targets = await links.evaluateAll((all) => all.map((link) => link.getAttribute("href")));
    expect(targets.toSorted()).toEqual(
      pages.flatMap(({ path, lang }) => (lang === language ? [path] : [])).toSorted(),
    );
  }
  await links.first().click();
  await expect(page).toHaveURL(/\/en\/projects\/[\w-]+\/$/);
});

test("night mode is kept between the home page and a project page", async ({ page }) => {
  const chosen = visibleProjects[0];
  expect(chosen).toBeDefined();
  if (!chosen) return;

  await page.goto(`/projeler/${chosen.tr}/`);
  await page.getByRole("button", { name: messages.tr.shell.header.night }).click();
  await expect(page.locator("html")).toHaveClass(/night/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/night/);
  await page.getByRole("link", { name: messages.tr.shell.title }).click();
  await expect(page.locator("html")).toHaveClass(/night/);
});
