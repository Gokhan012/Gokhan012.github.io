import { expect, test, type Page } from "@playwright/test";

import { projects, sections, slugs } from "../../../src/content/published";
import { pagesToCheck } from "../project-choice";
import { compositeStack, contrastRatio, parseCssColor, requiredContrast, type Rgba } from "../../unit/a11y/contrast";

interface TextSample {
  text: string;
  selector: string;
  color: string;
  opacity: number;
  bgChain: string[];
  rootBg: string;
  fontSize: number;
  fontWeight: number;
}

/**
 * Collects visible text elements for WCAG AA contrast checking.
 *
 * Explicitly skipped:
 * - Text lying on top of the 3D WebGL canvas (`#ust`, the stage overlay `:has(> #turn)`
 *   holding `#hint`, `#play`, `.tag` labels and spoken/toast overlays, `#inis` and `#acilis`),
 *   because its real background is rendered in WebGL rather than CSS.
 * - Visually hidden (`.sr-only`), hidden (`[hidden]`, `[aria-hidden='true']`), or closed `<dialog>` text.
 * - Disabled controls (`:disabled`, `[aria-disabled='true']`), which are exempt under WCAG 2.1 SC 1.4.3.
 */
async function collectTextSamples(page: Page, rootSelector = "body"): Promise<TextSample[]> {
  return page.evaluate((selector) => {
    const rootNode = document.querySelector(selector) ?? document.body;
    const samples: TextSample[] = [];
    const rootBg = getComputedStyle(document.documentElement).backgroundColor;
    const walker = document.createTreeWalker(rootNode, NodeFilter.SHOW_TEXT);

    const seenElements = new Set<Element>();
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const text = (node.textContent ?? "").replace(/\s+/g, " ").trim();
      if (!text) continue;
      const el = node.parentElement;
      if (!el || seenElements.has(el)) continue;
      seenElements.add(el);

      // Skip text lying on the 3D canvas (#ust, stage overlay :has(> #turn), #acilis),
      // visually hidden text, and WCAG-exempt disabled controls.
      if (
        el.closest(
          "#ust, :has(> #turn), #inis, #acilis, .sr-only, [hidden], [aria-hidden='true'], :disabled, [aria-disabled='true']",
        )
      ) {
        continue;
      }

      // Skip closed dialog contents.
      const dialog = el.closest("dialog");
      if (dialog && !dialog.hasAttribute("open")) continue;

      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") continue;

      const rect = el.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) continue;

      // Multiply opacity of the element and all its ancestors into the effective text opacity.
      let effectiveOpacity = 1;
      const bgChain: string[] = [];
      let cur: Element | null = el;
      while (cur && cur !== document.documentElement) {
        const curStyle = getComputedStyle(cur);
        effectiveOpacity *= parseFloat(curStyle.opacity || "1");
        const bg = curStyle.backgroundColor;
        if (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") {
          bgChain.push(bg);
        }
        cur = cur.parentElement;
      }
      if (effectiveOpacity <= 0) continue;

      const tag = el.tagName.toLowerCase();
      const id = el.id ? `#${el.id}` : "";
      const cls =
        typeof el.className === "string" && el.className.trim()
          ? `.${el.className.trim().split(/\s+/).slice(0, 2).join(".")}`
          : "";

      samples.push({
        text: text.slice(0, 40),
        selector: `${tag}${id}${cls}`,
        color: style.color,
        opacity: effectiveOpacity,
        bgChain,
        rootBg,
        fontSize: parseFloat(style.fontSize || "16"),
        fontWeight: parseInt(style.fontWeight || "400", 10) || 400,
      });
    }
    return samples;
  }, rootSelector);
}

function findContrastFailures(samples: TextSample[]): string[] {
  const failures: string[] = [];
  for (const sample of samples) {
    const parsedFg = parseCssColor(sample.color);
    if (!parsedFg) {
      failures.push(`${sample.selector} "${sample.text}" unreadable foreground colour: ${sample.color}`);
      continue;
    }
    const root = parseCssColor(sample.rootBg);
    if (!root) {
      failures.push(`${sample.selector} "${sample.text}" unreadable root background colour: ${sample.rootBg}`);
      continue;
    }

    const layers: Rgba[] = [];
    let unreadableBg = false;
    for (const rawBg of sample.bgChain) {
      const parsed = parseCssColor(rawBg);
      if (!parsed) {
        failures.push(`${sample.selector} "${sample.text}" unreadable background colour: ${rawBg}`);
        unreadableBg = true;
        break;
      }
      layers.push(parsed);
    }
    if (unreadableBg) continue;

    const fg: Rgba = { ...parsedFg, a: parsedFg.a * sample.opacity };
    const bg = compositeStack(layers, root);
    const ratio = contrastRatio(fg, bg);
    const min = requiredContrast(sample.fontSize, sample.fontWeight);
    if (ratio + 0.01 < min) {
      failures.push(
        `${sample.selector} "${sample.text}" ratio=${ratio.toFixed(2)} < ${min} (fg=${sample.color}, opacity=${sample.opacity.toFixed(2)}, bg=rgb(${Math.round(bg.r)},${Math.round(bg.g)},${Math.round(bg.b)}), size=${sample.fontSize}px, weight=${sample.fontWeight})`,
      );
    }
  }
  return failures;
}

const projectCases = pagesToCheck.flatMap((p) => {
  const slug = slugs[p.id];
  return slug ? [`/projeler/${slug.tr}/`, `/en/projects/${slug.en}/`] : [];
});

test.describe("WCAG AA colour contrast", () => {
  test("home page sections and quick view meet WCAG AA contrast by day and night in both languages", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    for (const id of sections.slice(0, 1)) await expect(page.locator(`#${id} h2`)).toBeVisible();
    // Scroll through visible sections and project cards once so all lazy demos mount.
    for (const id of [...sections.map((s) => `#${s}`), ...projects.map((p) => `#p-${p.id}`)]) {
      await page.locator(id).scrollIntoViewIfNeeded();
    }
    if (projects.some((p) => p.id === "kutu")) {
      await expect(page.locator("#kutu")).toBeVisible();
    }
    // Scroll #projeler to the top so the header is cleanly over light/dark section surfaces.
    await page.evaluate(() => {
      const target = document.getElementById("projeler");
      if (target) window.scrollTo(0, target.offsetTop);
    });

    const modes = [
      { lang: "tr", night: false, toggle: null },
      { lang: "tr", night: true, toggle: "#gece" },
      { lang: "en", night: true, toggle: "#lang" },
      { lang: "en", night: false, toggle: "#gece" },
    ] as const;

    for (const { lang, night, toggle } of modes) {
      if (toggle) await page.locator(toggle).click();
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.locator("html")).toHaveClass(night ? /night/ : /^(?!.*\bnight\b).*$/);
      // Let any header background transition settle before reading computed colors.
      await page.evaluate(() =>
        Promise.all(
          (document.querySelector("header")?.getAnimations() ?? []).map((anim) => anim.finished.catch(() => undefined)),
        ),
      );

      const samples = await collectTextSamples(page);
      expect(samples.length).toBeGreaterThan(20);
      const failures = findContrastFailures(samples);
      expect(failures, `Contrast failures on / (${lang}, ${night ? "night" : "day"})`).toEqual([]);

      // Audit the open Quick View dialog (#ozet) in every language and day/night combination.
      await page.locator("#iletisim .ozetac").click();
      await expect(page.locator("#ozet")).toHaveAttribute("open", "");
      const dialogSamples = await collectTextSamples(page, "#ozet");
      expect(dialogSamples.length).toBeGreaterThan(10);
      expect(
        findContrastFailures(dialogSamples),
        `Contrast failures in #ozet (${lang}, ${night ? "night" : "day"})`,
      ).toEqual([]);
      await page.locator("#ozx").click();
      await expect(page.locator("#ozet")).not.toHaveAttribute("open", "");
      // Return to #projeler so header stays over section surfaces for the next mode.
      await page.evaluate(() => {
        const target = document.getElementById("projeler");
        if (target) window.scrollTo(0, target.offsetTop);
      });
    }
  });

  test("project pages meet WCAG AA contrast by day and night in both languages", async ({ page }) => {
    for (const path of projectCases) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

      for (const night of [false, true]) {
        if (night) await page.locator("header button[aria-pressed]").click();
        await expect(page.locator("html")).toHaveClass(night ? /night/ : /^(?!.*\bnight\b).*$/);
        const samples = await collectTextSamples(page);
        expect(samples.length).toBeGreaterThan(10);
        const failures = findContrastFailures(samples);
        expect(failures, `Contrast failures on ${path} (${night ? "night" : "day"})`).toEqual([]);
      }
      // Reset night mode before next page.
      await page.locator("header button[aria-pressed]").click();
    }
  });
});
