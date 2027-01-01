import { expect, test } from "@playwright/test";

import { messages, projects, sections, skills } from "../../../src/content/published";
import type { ProjectTag } from "../../../src/content/types";

const visibleIds = new Set(projects.map((p) => p.id));

/** Picks a tag that matches at least one visible project and hides at least one other visible project. */
function findPartitioningTag(): { tag: ProjectTag; matchingId: string; hiddenId: string } {
  const allTags: readonly ProjectTag[] = ["mobil", "masa", "web", "donanim", "ai"];
  for (const tag of allTags) {
    const match = projects.find((p) => p.tags.includes(tag));
    const other = projects.find((p) => !p.tags.includes(tag));
    if (match && other) return { tag, matchingId: match.id, hiddenId: other.id };
  }
  throw new Error("No tag partitions visible projects");
}

/** Picks a skill with a visible project and a tag that hides that project. */
function findSkillAndHidingTag(): { skillName: string; projectId: string; hidingTag: ProjectTag } {
  const allTags: readonly ProjectTag[] = ["mobil", "masa", "web", "donanim", "ai"];
  for (const skill of skills) {
    for (const pid of skill.projects) {
      const proj = projects.find((p) => p.id === pid);
      if (!proj) continue;
      const hidingTag = allTags.find((tag) => !proj.tags.includes(tag) && projects.some((p) => p.tags.includes(tag)));
      if (hidingTag) return { skillName: skill.name.tr, projectId: pid, hidingTag };
    }
  }
  throw new Error("No skill/tag combination available in published content");
}

const DEMO_CONTAINERS: Readonly<Record<string, string>> = {
  crewup: "#crew",
  robot: "#face",
  fiksera: "#fikir",
  kutu: "#kutu",
  turnike: "#turnike",
  smart: "#scap",
};

test.describe("portfolio sections and interactions", () => {
  test("filters projects by tag and resets with All", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const { tag, matchingId, hiddenId } = findPartitioningTag();

    const tagButton = page.locator(`#suz button[data-f="${tag}"]`);
    const allButton = page.locator('#suz button[data-f=""]');

    await tagButton.focus();
    await page.keyboard.press("Enter");

    await expect(tagButton).toHaveAttribute("aria-pressed", "true");
    await expect(allButton).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator(`#p-${matchingId}`)).toBeVisible();
    await expect(page.locator(`#p-${hiddenId}`)).toBeHidden();

    await allButton.focus();
    await page.keyboard.press("Space");
    await expect(allButton).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(`#p-${hiddenId}`)).toBeVisible();
  });

  test("highlights skill projects and resets filter on skill link click", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const { skillName, projectId, hidingTag } = findSkillAndHidingTag();

    await page.locator(`#suz button[data-f="${hidingTag}"]`).click();
    await expect(page.locator(`#p-${projectId}`)).toBeHidden();

    const skillBtn = page.locator("#arac button", { hasText: skillName }).first();
    await skillBtn.click();
    await expect(skillBtn).toHaveAttribute("aria-pressed", "true");

    await page.locator(`#hangi a[data-p="${projectId}"]`).click();
    await expect(page.locator('#suz button[data-f=""]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(`#p-${projectId}`)).toBeVisible();
  });

  test("updates contact mailto link and copies email address", async ({ page, context, browserName }) => {
    // WebKit has no such permission: there a click is enough to write, as in Safari.
    if (browserName === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/", { waitUntil: "networkidle" });

    const contact = messages.tr.portfolio.contact;
    const stajBtn = page.locator('#konu button[data-k="staj"]');
    await stajBtn.click();
    await expect(stajBtn).toHaveAttribute("aria-pressed", "true");

    const note = "Merhaba, test mesajı yazıyorum.";
    await page.locator("#notum").fill(note);
    await expect(page.locator("#gonder")).toHaveAttribute(
      "href",
      `mailto:${contact.email}?subject=${encodeURIComponent(contact.subjects.staj)}&body=${encodeURIComponent(note)}`,
    );

    const copyBtn = page.locator("#kop");
    await copyBtn.click();
    await expect(copyBtn).toHaveText(contact.copied);
  });

  test("opens quick view via keyboard, closes with Escape and close button, and restores focus", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "networkidle" });

    const opener = page.locator("#iletisim .ozetac");
    await opener.focus();
    await page.keyboard.press("Enter");

    const dialog = page.locator("#ozet");
    await expect(dialog).toHaveAttribute("open", "");
    await expect(dialog.locator("#ozb")).toHaveText(messages.tr.shell.title);

    await page.keyboard.press("Escape");
    await expect(dialog).not.toHaveAttribute("open", "");
    await expect(opener).toBeFocused();

    await opener.click();
    await expect(dialog).toHaveAttribute("open", "");
    await page.locator("#ozx").click();
    await expect(dialog).not.toHaveAttribute("open", "");
    await expect(opener).toBeFocused();
  });

  test("opens quick view automatically when URL has #ozet", async ({ page }) => {
    await page.goto("/#ozet", { waitUntil: "networkidle" });
    await expect(page.locator("#ozet")).toHaveAttribute("open", "");
  });

  test("applies saved English and night mode settings and preserves them across reload", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem("dil", "en");
      localStorage.setItem("gece", "1");
    });

    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveClass(/night/);
    await expect(page.locator("#hak h2")).toHaveText(messages.en.portfolio.about.title);
    await expect(page.locator("#projeler h2")).toHaveText(messages.en.portfolio.projects.title);
    await expect(page.locator("#iletisim h2")).toHaveText(messages.en.portfolio.contact.title);

    await page.evaluate(() => window.scrollTo(0, 1200));
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveClass(/night/);
    await expect(page.locator("#hak h2")).toHaveText(messages.en.portfolio.about.title);
  });

  test("loads all visible demos even when IntersectionObserver is unavailable", async ({ page }) => {
    await page.addInitScript(() => {
      // @ts-expect-error simulating environment without IntersectionObserver
      delete window.IntersectionObserver;
    });
    await page.goto("/", { waitUntil: "networkidle" });
    for (const id of ["kutu", "fiksera", "smart"] as const) {
      const sel = DEMO_CONTAINERS[id];
      if (!sel) continue;
      if (visibleIds.has(id)) {
        await expect(page.locator(sel)).toBeVisible();
      } else {
        await expect(page.locator(sel)).toHaveCount(0);
      }
    }
  });

  test("keeps the page and contact form working when demo chunks fail to load", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await page.route("**/assets/*Demo*.js", (route) => route.abort());
    await page.goto("/", { waitUntil: "networkidle" });

    for (const id of sections) {
      await page.locator(`#${id}`).scrollIntoViewIfNeeded();
      await expect(page.locator(`#${id}`)).toBeVisible();
    }

    if (visibleIds.has("tanikode")) {
      await expect(page.locator("#p-tanikode ol li")).toHaveCount(messages.tr.portfolio.demos.tanikode.steps.length);
    }

    const contact = messages.tr.portfolio.contact;
    await page.locator("#notum").fill("Test notu");
    await expect(page.locator("#gonder")).toHaveAttribute(
      "href",
      `mailto:${contact.email}?subject=${encodeURIComponent(contact.subjects.proje)}&body=${encodeURIComponent("Test notu")}`,
    );
    expect(pageErrors).toEqual([]);
  });

  test("reserved demo heights stay close to final heights before and after loading", async ({
    page,
  }) => {
    const ids = (["tanikode", "crewup", "robot", "fiksera", "kutu", "turnike", "smart"] as const).filter((id) =>
      visibleIds.has(id),
    );
    expect(ids.length).toBeGreaterThan(0);

    const width = page.viewportSize()?.width ?? 430;
    const cases: readonly { w: number; lang: "tr" | "en"; limit: number }[] =
      width < 960
        ? [
            { w: 390, lang: "tr", limit: 10 },
            { w: 430, lang: "tr", limit: 10 },
            { w: 430, lang: "en", limit: 30 },
          ]
        : [
            { w: 1280, lang: "tr", limit: 10 },
            { w: 1280, lang: "en", limit: 30 },
          ];

    for (const { w, lang, limit } of cases) {
      await page.setViewportSize({ width: w, height: width < 960 ? 860 : 810 });
      let released = false;
      let release!: () => void;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });

      const handler = async (route: import("@playwright/test").Route) => {
        if (!released) await gate;
        await route.continue();
      };
      await page.route("**/assets/*Demo*.js", handler);
      await page.addInitScript((l: string) => {
        if (l === "en") localStorage.setItem("dil", "en");
        else localStorage.removeItem("dil");
      }, lang);

      await page.goto("/", { waitUntil: "domcontentloaded" });
      await page.waitForSelector(`#p-${ids[0]}`);
      // The saved language and the fonts both change where the lines break.
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.locator("#hak h2")).toHaveText(messages[lang].portfolio.about.title);
      await page.evaluate(() => Promise.all([...document.fonts].map((font) => font.load())).then(() => undefined));

      const measure = () =>
        page.evaluate((projectIds) => {
          const out: Record<string, number> = {};
          for (const id of projectIds) {
            const el = document.getElementById(`p-${id}`);
            out[id] = el ? Math.round(el.getBoundingClientRect().height) : 0;
          }
          return out;
        }, ids);

      const before = await measure();
      released = true;
      release();

      for (const id of ids) {
        await page.locator(`#p-${id}`).scrollIntoViewIfNeeded();
      }
      for (const id of ids) {
        const container = DEMO_CONTAINERS[id];
        if (container) await expect(page.locator(container)).toBeVisible();
      }

      const after = await measure();
      const diffs = Object.fromEntries(ids.map((id) => [id, (after[id] ?? 0) - (before[id] ?? 0)]));
      console.log(`height diffs (${w}px ${lang}):`, diffs);

      for (const id of ids) {
        expect(
          Math.abs((after[id] ?? 0) - (before[id] ?? 0)),
          `article #p-${id} at ${w}px ${lang}`,
        ).toBeLessThanOrEqual(limit);
      }
      await page.unroute("**/assets/*Demo*.js", handler);
    }
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("prerendered HTML contains all visible sections and project texts in published order", async ({ page }) => {
    await page.goto("/");

    const sectionHeadings: Record<string, string> = {
      hak: messages.tr.portfolio.about.title,
      projeler: messages.tr.portfolio.projects.title,
      yetenek: messages.tr.portfolio.skills.title,
      deneyim: messages.tr.portfolio.experience.title,
      iletisim: messages.tr.portfolio.contact.title,
    };
    for (const id of sections) {
      const expectedHeading = sectionHeadings[id];
      if (expectedHeading) await expect(page.locator(`#${id} h2`)).toHaveText(expectedHeading);
    }

    const renderedProjectIds = await page
      .locator('#projeler article[id^="p-"]')
      .evaluateAll((els) => els.map((el) => el.id.replace(/^p-/, "")));
    expect(renderedProjectIds).toEqual(projects.map((p) => p.id));

    for (const project of projects) {
      await expect(page.locator(`#p-${project.id} h3`)).toHaveText(project.name.tr);
    }
    if (visibleIds.has("tanikode")) {
      await expect(page.locator("#p-tanikode ol li")).toHaveCount(messages.tr.portfolio.demos.tanikode.steps.length);
    }
  });
});
