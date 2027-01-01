import { expect, test, type Page } from "@playwright/test";

import { codeQuestions } from "../../../src/content/code-questions";
import { slides } from "../../../src/content/laptop-slides";
import { phoneApps, phoneTexts } from "../../../src/content/phone-apps";
import { messages, projects, sections, skills, slugs } from "../../../src/content/published";
import { pauseAutoplay } from "../autoplay";
import { pagesToCheck } from "../project-choice";
import { collectExclusiveStrings } from "../../unit/a11y/texts";

const { trOnly, enOnly } = collectExclusiveStrings(messages.tr, messages.en, [
  projects,
  skills,
  phoneApps,
  phoneTexts,
  codeQuestions,
  slides,
]);

interface StructureAudit {
  lang: string;
  h1Count: number;
  skippedHeadings: string[];
  duplicateIds: string[];
  brokenRefs: string[];
  unnamedControls: string[];
}

async function auditStructure(page: Page, rootSelector = "body"): Promise<StructureAudit> {
  return page.evaluate((selector) => {
    const rootNode = document.querySelector(selector) ?? document.body;
    const isVisible = (el: Element): boolean => {
      if (el.closest("[hidden], [aria-hidden='true']")) return false;
      const dialog = el.closest("dialog");
      if (dialog && !dialog.hasAttribute("open")) return false;
      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) {
        return false;
      }
      const rect = el.getBoundingClientRect();
      return rect.width > 0 || rect.height > 0;
    };

    const accessibleName = (el: Element): string => {
      const ariaLabel = el.getAttribute("aria-label")?.trim();
      if (ariaLabel) return ariaLabel;
      const labelledBy = el.getAttribute("aria-labelledby")?.trim();
      if (labelledBy) {
        const parts = labelledBy
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent?.trim() ?? "")
          .filter(Boolean);
        if (parts.length) return parts.join(" ");
      }
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) {
        if (el.id) {
          const label = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
          if (label?.textContent?.trim()) return label.textContent.trim();
        }
        const wrapping = el.closest("label");
        if (wrapping?.textContent?.trim()) return wrapping.textContent.trim();
        const titleAttr = el.getAttribute("title")?.trim();
        if (titleAttr) return titleAttr;
        return "";
      }
      const text = (el.textContent ?? "").replace(/\s+/g, " ").trim();
      if (text) return text;
      const imgAlt = el.querySelector("img[alt]")?.getAttribute("alt")?.trim();
      if (imgAlt) return imgAlt;
      const title = el.getAttribute("title")?.trim();
      if (title) return title;
      return "";
    };

    // Unique IDs across the whole DOM.
    const idCounts = new Map<string, number>();
    for (const el of document.querySelectorAll("[id]")) {
      const id = el.id;
      if (!id) continue;
      idCounts.set(id, (idCounts.get(id) ?? 0) + 1);
    }
    const duplicateIds = [...idCounts.entries()]
      .filter(([, count]) => count > 1)
      .map(([id, count]) => `#${id} (${count}x)`);

    // Every aria-controls and label[for] must point to an existing id.
    const brokenRefs: string[] = [];
    for (const el of rootNode.querySelectorAll("[aria-controls]")) {
      const ids = (el.getAttribute("aria-controls") ?? "").trim().split(/\s+/).filter(Boolean);
      for (const id of ids) {
        if (!document.getElementById(id)) {
          brokenRefs.push(`aria-controls="${id}" on <${el.tagName.toLowerCase()}#${el.id}>`);
        }
      }
    }
    for (const label of rootNode.querySelectorAll("label[for]")) {
      const target = label.getAttribute("for")?.trim();
      if (target && !document.getElementById(target)) {
        brokenRefs.push(`label[for="${target}"]`);
      }
    }

    // Visible headings: one h1 (on full document), no skipped levels.
    const headings = [...rootNode.querySelectorAll("h1, h2, h3, h4, h5, h6")].filter(isVisible);
    const h1Count = headings.filter((h) => h.tagName === "H1").length;
    const skippedHeadings: string[] = [];
    let prevLevel = 0;
    for (const h of headings) {
      const level = Number(h.tagName.slice(1));
      if (prevLevel > 0 && level > prevLevel + 1) {
        skippedHeadings.push(`h${prevLevel} -> h${level} ("${(h.textContent ?? "").trim().slice(0, 30)}")`);
      }
      prevLevel = level;
    }

    // Accessible names on visible buttons, links, inputs, textareas, selects, and canvases with a role.
    const unnamedControls: string[] = [];
    const controls = rootNode.querySelectorAll("button, a[href], input, textarea, select, canvas[role]");
    for (const el of controls) {
      if (!isVisible(el)) continue;
      const name = accessibleName(el);
      if (!name) {
        unnamedControls.push(
          `<${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}${el.getAttribute("role") ? `[role=${el.getAttribute("role")}]` : ""}>`,
        );
      }
    }

    return {
      lang: document.documentElement.lang,
      h1Count,
      skippedHeadings,
      duplicateIds,
      brokenRefs,
      unnamedControls,
    };
  }, rootSelector);
}

/** Collects visible text nodes plus visible aria-label, alt and placeholder attributes. */
async function getVisiblePageText(page: Page, rootSelector = "body"): Promise<string> {
  return page.evaluate((selector) => {
    const rootNode = document.querySelector(selector) ?? document.body;
    const isVisibleEl = (el: Element): boolean => {
      if (el.closest("[hidden], [aria-hidden='true']")) return false;
      const dialog = el.closest("dialog");
      if (dialog && !dialog.hasAttribute("open")) return false;
      const style = getComputedStyle(el);
      return style.display !== "none" && style.visibility !== "hidden" && Number(style.opacity) !== 0;
    };

    const chunks: string[] = [];
    const walker = document.createTreeWalker(rootNode, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const el = node.parentElement;
      if (!el || !isVisibleEl(el)) continue;
      const txt = (node.textContent ?? "").replace(/\s+/g, " ").trim();
      if (txt) chunks.push(txt);
    }

    for (const el of rootNode.querySelectorAll("[aria-label], [alt], [placeholder]")) {
      if (!isVisibleEl(el)) continue;
      for (const attr of ["aria-label", "alt", "placeholder"] as const) {
        const val = el.getAttribute(attr)?.replace(/\s+/g, " ").trim();
        if (val) chunks.push(val);
      }
    }

    return chunks.join("\n");
  }, rootSelector);
}

function findLeakedStrings(visibleText: string, forbidden: readonly string[]): string[] {
  const leaks: string[] = [];
  for (const phrase of forbidden) {
    // Match whole phrase (bounded by start/end/whitespace/punctuation) so substrings inside words don't false-positive.
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(^|[\\s.,;:!?()\\[\\]"'“”‘’/\\-])${escaped}($|[\\s.,;:!?()\\[\\]"'“”‘’/\\-])`);
    if (re.test(visibleText)) leaks.push(phrase);
  }
  return leaks;
}

const projectAuditPages = pagesToCheck.flatMap((p) => {
  const slug = slugs[p.id];
  return slug
    ? [
        { path: `/projeler/${slug.tr}/`, lang: "tr" as const },
        { path: `/en/projects/${slug.en}/`, lang: "en" as const },
      ]
    : [];
});

test.describe("names, structure and language purity", () => {
  test("home page and quick view have valid headings, unique ids, accessible names and no mixed-language text", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    for (const id of sections.slice(0, 1)) await expect(page.locator(`#${id} h2`)).toBeVisible();
    // The h1 belongs to the first stop: the scene must not go on to the next one while the page is looked at.
    await pauseAutoplay(page);
    await expect.poll(async () => (await auditStructure(page)).h1Count).toBe(1);
    for (const id of [...sections.map((s) => `#${s}`), ...projects.map((p) => `#p-${p.id}`)]) {
      await page.locator(id).scrollIntoViewIfNeeded();
    }
    if (projects.some((p) => p.id === "kutu")) {
      await expect(page.locator("#kutu")).toBeVisible();
    }

    for (const lang of ["tr", "en"] as const) {
      if (lang === "en") await page.locator("#lang").click();
      await expect(page.locator("html")).toHaveAttribute("lang", lang);

      const audit = await auditStructure(page);
      expect(audit.lang).toBe(lang);
      expect(audit.h1Count, `Expected exactly one visible h1 on / (${lang})`).toBe(1);
      expect(audit.skippedHeadings, `Skipped heading levels on / (${lang})`).toEqual([]);
      expect(audit.duplicateIds, `Duplicate IDs on / (${lang})`).toEqual([]);
      expect(audit.brokenRefs, `Broken aria-controls/for on / (${lang})`).toEqual([]);
      expect(audit.unnamedControls, `Unnamed controls on / (${lang})`).toEqual([]);

      const visibleText = await getVisiblePageText(page);
      const leaks = findLeakedStrings(visibleText, lang === "en" ? trOnly : enOnly);
      expect(leaks, `Wrong-language strings visible on / (${lang})`).toEqual([]);

      // Also audit open Quick View (#ozet) structure and language purity in both languages.
      await page.locator("#iletisim .ozetac").click();
      await expect(page.locator("#ozet")).toHaveAttribute("open", "");
      const dialogAudit = await auditStructure(page, "#ozet");
      expect(dialogAudit.skippedHeadings, `Skipped heading levels in #ozet (${lang})`).toEqual([]);
      expect(dialogAudit.brokenRefs, `Broken aria-controls/for in #ozet (${lang})`).toEqual([]);
      expect(dialogAudit.unnamedControls, `Unnamed controls in #ozet (${lang})`).toEqual([]);

      const dialogText = await getVisiblePageText(page, "#ozet");
      const dialogLeaks = findLeakedStrings(dialogText, lang === "en" ? trOnly : enOnly);
      expect(dialogLeaks, `Wrong-language strings visible in #ozet (${lang})`).toEqual([]);
      await page.locator("#ozx").click();
      await expect(page.locator("#ozet")).not.toHaveAttribute("open", "");
    }
  });

  test("project pages have valid structure, accessible names and no mixed-language text", async ({ page }) => {
    for (const { path, lang } of projectAuditPages) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

      const audit = await auditStructure(page);
      expect(audit.lang).toBe(lang);
      expect(audit.h1Count, `Expected exactly one visible h1 on ${path}`).toBe(1);
      expect(audit.skippedHeadings, `Skipped heading levels on ${path}`).toEqual([]);
      expect(audit.duplicateIds, `Duplicate IDs on ${path}`).toEqual([]);
      expect(audit.brokenRefs, `Broken aria-controls/for on ${path}`).toEqual([]);
      expect(audit.unnamedControls, `Unnamed controls on ${path}`).toEqual([]);

      const visibleText = await getVisiblePageText(page);
      const leaks = findLeakedStrings(visibleText, lang === "en" ? trOnly : enOnly);
      expect(leaks, `Wrong-language strings visible on ${path}`).toEqual([]);
    }
  });
});
