import { expect, test } from "@playwright/test";

import { projects, sections, slugs } from "../../../src/content/published";
import { pagesToCheck } from "../project-choice";

const projectPages = pagesToCheck.flatMap((p) => {
  const slug = slugs[p.id];
  return slug ? [`/projeler/${slug.tr}/`, `/en/projects/${slug.en}/`] : [];
});

test.describe("small screens, touch targets and resilient storage", () => {
  test("no horizontal overflow at 320px and 390px on home and project pages in both languages", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    for (const id of sections.slice(0, 1)) await expect(page.locator(`#${id} h2`)).toBeVisible();
    for (const id of [...sections.map((s) => `#${s}`), ...projects.slice(0, 2).map((p) => `#p-${p.id}`)]) {
      await page.locator(id).scrollIntoViewIfNeeded();
    }

    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 800 });
      for (const lang of ["tr", "en"] as const) {
        const currentLang = await page.locator("html").getAttribute("lang");
        if (currentLang !== lang) {
          await page.locator("#lang").click();
          await expect(page.locator("html")).toHaveAttribute("lang", lang);
        }
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, `Horizontal overflow on / at ${width}px (${lang})`).toBeLessThanOrEqual(0);
      }
    }

    // Check 2 project pages in both languages at 320px.
    await page.setViewportSize({ width: 320, height: 800 });
    for (const path of projectPages) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `Horizontal overflow on ${path} at 320px`).toBeLessThanOrEqual(0);
    }
  });

  test("controls outside running text meet WCAG 2.2 target size (44px high or >= 24px with spacing)", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    for (const id of sections.slice(0, 1)) await expect(page.locator(`#${id} h2`)).toBeVisible();
    for (const id of [...sections.map((s) => `#${s}`), ...projects.slice(0, 2).map((p) => `#p-${p.id}`)]) {
      await page.locator(id).scrollIntoViewIfNeeded();
    }
    if (projects.some((p) => p.id === "kutu")) {
      await page.locator("#p-kutu").scrollIntoViewIfNeeded();
      await expect(page.locator("#kutu")).toBeVisible();
    }

    const smallTargets = await page.evaluate(() => {
      const controls = [...document.querySelectorAll("button, a[href], input, select")].filter((el) => {
        if (el.closest("[hidden], [aria-hidden='true']")) return false;
        const dialog = el.closest("dialog");
        if (dialog && !dialog.hasAttribute("open")) return false;
        const style = getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) {
          return false;
        }
        // Inline links inside running prose paragraphs are exempt per WCAG 2.2 SC 2.5.8.
        if (el.tagName === "A" && el.closest("p") && style.display === "inline") return false;
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      });

      const rects = controls.map((el) => ({
        el,
        rect: el.getBoundingClientRect(),
      }));

      const issues: string[] = [];
      for (let i = 0; i < rects.length; i++) {
        const entry = rects[i];
        if (!entry) continue;
        const { el, rect } = entry;
        if (rect.height >= 44 && rect.width >= 44) continue;
        if (rect.height >= 44) continue;

        // WCAG 2.2 Target Size Minimum (24x24) or spacing exception (24px diameter circle around centre doesn't intersect another target).
        const meetsMinBox = rect.width >= 24 && rect.height >= 24;
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        let hasSpacing = true;
        for (let j = 0; j < rects.length; j++) {
          if (i === j) continue;
          const otherEntry = rects[j];
          if (!otherEntry) continue;
          const other = otherEntry.rect;
          const ox = other.left + other.width / 2;
          const oy = other.top + other.height / 2;
          const dx = Math.max(0, Math.abs(cx - ox) - (rect.width + other.width) / 2);
          const dy = Math.max(0, Math.abs(cy - oy) - (rect.height + other.height) / 2);
          const neededX = Math.max(0, 24 - rect.width) / 2;
          const neededY = Math.max(0, 24 - rect.height) / 2;
          if (dx < neededX && dy < neededY) {
            hasSpacing = false;
            break;
          }
        }

        if (!meetsMinBox || !hasSpacing) {
          const label = (el.getAttribute("aria-label") || el.textContent || "")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 30);
          issues.push(
            `<${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}> "${label}" ${Math.round(rect.width)}x${Math.round(rect.height)}px (min24=${meetsMinBox}, spacing=${hasSpacing})`,
          );
        }
      }
      return issues;
    });

    expect(smallTargets, "Controls outside running text must meet target size").toEqual([]);
  });

  test("broken localStorage values do not break the page", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.addInitScript(() => {
      localStorage.setItem("dil", "zz-INVALID");
      localStorage.setItem("gece", "{broken");
      localStorage.setItem("ses", "NaN");
    });

    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("lang", "tr");
    await expect(page.locator("#hak h2")).toBeVisible();
    // Any saved text means night. The class comes from React, so the buttons work from now on.
    await expect(page.locator("html")).toHaveClass(/night/);
    await page.locator("#lang").click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    expect(errors).toEqual([]);
  });

  test("a throwing localStorage does not break the page", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.addInitScript(() => {
      const fail = () => {
        throw new DOMException("Storage disabled", "SecurityError");
      };
      Object.defineProperty(window, "localStorage", {
        configurable: true,
        get: () => ({
          getItem: fail,
          setItem: fail,
          removeItem: fail,
          clear: fail,
          key: fail,
          length: 0,
        }),
      });
    });

    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("#hak h2")).toBeVisible();
    await page.locator("#lang").click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    expect(errors).toEqual([]);
  });
});
