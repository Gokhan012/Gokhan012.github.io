import { expect, test, type Page } from "@playwright/test";

import { messages, projects } from "../../../src/content/published";
import type { ProjectTag } from "../../../src/content/types";

function findFilterThatHidesOne(): { tag: ProjectTag; hiddenId: string } {
  for (const tag of ["web", "mobil", "masa", "donanim", "ai"] as const) {
    const shown = projects.find((p) => p.tags.includes(tag));
    const hidden = projects.find((p) => !p.tags.includes(tag));
    if (shown && hidden) return { tag, hiddenId: hidden.id };
  }
  throw new Error("No tag hides a visible project");
}

interface FocusedInfo {
  domPath: string;
  tag: string;
  id: string;
  text: string;
  hidden: boolean;
  hiddenReason: string;
  top: number;
  left: number;
  hasVisibleOutline: boolean;
  outline: string;
  inDialog: boolean;
  inFilteredProject: boolean;
  inInactiveStop: boolean;
}

interface ExpectedControl {
  domPath: string;
  label: string;
}

async function inspectActiveElement(page: Page): Promise<FocusedInfo> {
  return page.evaluate(() => {
    const domPathOf = (el: Element): string => {
      const parts: string[] = [];
      let cur: Element | null = el;
      while (cur && cur !== document.body) {
        if (cur.id) {
          parts.unshift(`${cur.tagName.toLowerCase()}#${cur.id}`);
          break;
        }
        const parent: Element | null = cur.parentElement;
        const idx = parent ? [...parent.children].indexOf(cur) : 0;
        parts.unshift(`${cur.tagName.toLowerCase()}:${idx}`);
        cur = parent;
      }
      return parts.join(">");
    };

    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body || el === document.documentElement) {
      return {
        domPath: "",
        tag: el?.tagName ?? "NONE",
        id: "",
        text: "",
        hidden: false,
        hiddenReason: "",
        top: 0,
        left: 0,
        hasVisibleOutline: true,
        outline: "",
        inDialog: false,
        inFilteredProject: false,
        inInactiveStop: false,
      };
    }

    const style = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    let hiddenReason = "";
    if (style.display === "none") hiddenReason = "display:none";
    else if (style.visibility === "hidden") hiddenReason = "visibility:hidden";
    else if (Number(style.opacity) === 0) hiddenReason = "opacity:0";
    else if (rect.width === 0 && rect.height === 0) hiddenReason = "zero-rect";
    else if (el.closest("[hidden], [aria-hidden='true'], [inert]")) hiddenReason = "hidden-ancestor";

    const outlineWidth = parseFloat(style.outlineWidth || "0");
    const hasOutline = style.outlineStyle !== "none" && outlineWidth > 0;
    const hasShadow = style.boxShadow !== "none" && style.boxShadow !== "";

    const stopSection = el.closest("#ust > section");
    const inInactiveStop =
      !!stopSection &&
      (getComputedStyle(stopSection).visibility === "hidden" ||
        Number(getComputedStyle(stopSection).opacity) === 0 ||
        stopSection.getAttribute("aria-hidden") === "true");

    const projectArticle = el.closest("article[id^='p-']");
    const inFilteredProject =
      !!projectArticle &&
      (projectArticle.hasAttribute("hidden") || getComputedStyle(projectArticle).display === "none");

    return {
      domPath: domPathOf(el),
      tag: el.tagName,
      id: el.id || "",
      text: (el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 40),
      hidden: hiddenReason !== "",
      hiddenReason,
      top: Math.round(rect.top + window.scrollY),
      left: Math.round(rect.left + window.scrollX),
      hasVisibleOutline: hasOutline || hasShadow,
      outline: `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor}`,
      inDialog: !!el.closest("#ozet"),
      inFilteredProject,
      inInactiveStop,
    };
  });
}

async function collectVisibleControls(page: Page): Promise<ExpectedControl[]> {
  return page.evaluate(() => {
    const domPathOf = (el: Element): string => {
      const parts: string[] = [];
      let cur: Element | null = el;
      while (cur && cur !== document.body) {
        if (cur.id) {
          parts.unshift(`${cur.tagName.toLowerCase()}#${cur.id}`);
          break;
        }
        const parent: Element | null = cur.parentElement;
        const idx = parent ? [...parent.children].indexOf(cur) : 0;
        parts.unshift(`${cur.tagName.toLowerCase()}:${idx}`);
        cur = parent;
      }
      return parts.join(">");
    };

    const selector =
      'a[href], button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), summary, [tabindex="0"]';
    const out: ExpectedControl[] = [];

    for (const el of document.querySelectorAll(selector)) {
      if (el.getAttribute("tabindex") === "-1") continue;
      if (el.closest("[hidden], [aria-hidden='true'], [inert]")) continue;
      const dialog = el.closest("dialog");
      if (dialog && !dialog.hasAttribute("open")) continue;
      // Controls inside a closed <details> (other than its own <summary>) are hidden.
      const details = el.closest("details");
      if (details && !details.open && el.tagName !== "SUMMARY") continue;

      let invisible = false;
      let cur: Element | null = el;
      while (cur && cur !== document.documentElement) {
        const st = getComputedStyle(cur);
        if (st.display === "none" || st.visibility === "hidden" || Number(st.opacity) === 0) {
          invisible = true;
          break;
        }
        cur = cur.parentElement;
      }
      if (invisible) continue;

      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;

      const text = (el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 40);
      out.push({
        domPath: domPathOf(el),
        label: `<${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}> "${text}"`,
      });
    }
    return out;
  });
}

test.describe("keyboard navigation", () => {
  test("Tab visits every visible control once in reading order with visible focus outlines and skips hidden controls", async ({
    page,
    browserName,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("#hak h2")).toBeVisible();

    // Stop autoplay on the first screen so the active stop does not change mid-walk.
    const playBtn = page.locator("#play");
    if (
      (await playBtn.isVisible()) &&
      (await playBtn.getAttribute("aria-label")) === messages.tr.shell.stage.stopAutoplay
    ) {
      await playBtn.click();
      await expect(playBtn).toHaveAttribute("aria-label", messages.tr.shell.stage.startAutoplay);
    }

    // Filter projects so hidden/filtered projects exist on the page to verify Tab skips them.
    const { tag, hiddenId } = findFilterThatHidesOne();
    const filterBtn = page.locator(`#suz button[data-f="${tag}"]`);
    await filterBtn.click();
    await expect(page.locator(`#p-${hiddenId}`)).toBeHidden();

    // Reset sequential focus navigation starting point to the very top of the document
    // (blur() alone leaves Chromium's Tab starting point at the clicked filter button).
    await page.evaluate(() => {
      window.scrollTo(0, 0);
      document.body.setAttribute("tabindex", "-1");
      document.body.focus();
      document.body.removeAttribute("tabindex");
    });

    // Back at the top the pause button returns; without waiting for it the walk could start before that.
    await expect(playBtn).toBeVisible();
    const expectedControls = await collectVisibleControls(page);
    expect(expectedControls.length).toBeGreaterThan(10);

    const visited: FocusedInfo[] = [];
    const seenPaths = new Set<string>();
    const duplicates: string[] = [];
    const missingOutline: string[] = [];
    const hiddenFocused: string[] = [];
    const maxTabs = expectedControls.length + 30;
    let completedCycle = false;

    for (let i = 0; i < maxTabs; i++) {
      await page.keyboard.press("Tab");
      const info = await inspectActiveElement(page);
      if (info.tag === "BODY" || info.tag === "HTML" || info.tag === "NONE") {
        if (visited.length > 0) {
          completedCycle = true;
          break;
        }
        continue;
      }

      if (seenPaths.has(info.domPath)) {
        duplicates.push(`${info.domPath} "${info.text}"`);
        break;
      }
      seenPaths.add(info.domPath);
      visited.push(info);

      if (info.hidden || info.inFilteredProject || info.inInactiveStop) {
        hiddenFocused.push(
          `${info.domPath} "${info.text}" (${info.hiddenReason || (info.inFilteredProject ? "filtered" : "inactive-stop")})`,
        );
      }
      if (!info.hasVisibleOutline) {
        missingOutline.push(`${info.domPath} "${info.text}" (outline: ${info.outline})`);
      }
    }

    expect(completedCycle, `Tab did not complete the page within ${maxTabs} presses`).toBe(true);
    expect(hiddenFocused, "Tab must never land on a hidden control").toEqual([]);
    expect(duplicates, "Tab must not visit the same control twice before leaving the document").toEqual([]);
    expect(missingOutline, "Every focused control must show a visible focus outline").toEqual([]);

    // Safari's Tab key leaves out links until its setting for them is changed (on a Mac also with Option+Tab).
    // No key does that in Playwright's WebKit, so there each link takes the focus directly.
    if (browserName === "webkit") {
      // The stops in the header are only there at the top of the page.
      await page.evaluate(() => {
        window.scrollTo(0, 0);
      });
      await expect(playBtn).toBeVisible();
      for (const link of expectedControls.filter((ctrl) => ctrl.label.startsWith("<a") && !seenPaths.has(ctrl.domPath))) {
        await page.evaluate((path) => {
          const element = path
            .split(">")
            .reduce<Element | null | undefined>((parent, step) => {
              const [tag = "", index] = step.split(":");
              if (tag.includes("#")) return document.getElementById(tag.slice(tag.indexOf("#") + 1));
              return (parent ?? document.body).children[Number(index)];
            }, null);
          if (element instanceof HTMLElement) element.focus();
        }, link.domPath);
        const info = await inspectActiveElement(page);
        expect(info.domPath, `${link.label} must take the focus`).toBe(link.domPath);
        expect(info.hidden, `${link.label} must be visible`).toBe(false);
        expect(info.hasVisibleOutline, `${link.label} must show a focus outline`).toBe(true);
        seenPaths.add(info.domPath);
      }
    }

    const missed = expectedControls
      .filter((ctrl) => !seenPaths.has(ctrl.domPath))
      .map((ctrl) => `${ctrl.label} (${ctrl.domPath})`);
    expect(missed, "Tab must reach every visible enabled control").toEqual([]);

    // Verify rough reading order for controls inside main flow (excluding fixed header).
    // Allow moving from bottom of left column to top of right column in multi-column grids.
    const flowControls = visited.filter((item) => item.top > 90);
    const outOfOrder: string[] = [];
    for (let i = 1; i < flowControls.length; i++) {
      const prev = flowControls[i - 1];
      const curr = flowControls[i];
      if (!prev || !curr) continue;
      if (curr.top + 60 < prev.top && curr.left <= prev.left + 80) {
        outOfOrder.push(`${prev.text}(y=${prev.top},x=${prev.left}) -> ${curr.text}(y=${curr.top},x=${curr.left})`);
      }
    }
    expect(outOfOrder, "Tab order should follow visual reading order").toEqual([]);
  });

  test("quick view dialog traps Tab and Shift+Tab inside and restores focus on close", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("#iletisim .ozetac")).toBeVisible();

    const opener = page.locator("#iletisim .ozetac");
    await opener.focus();
    await page.keyboard.press("Enter");

    const dialog = page.locator("#ozet");
    await expect(dialog).toHaveAttribute("open", "");

    const dialogFocusableCount = await dialog.evaluate(
      (el) =>
        el.querySelectorAll("a[href], button:not([disabled]), input, textarea, [tabindex]:not([tabindex='-1'])").length,
    );
    expect(dialogFocusableCount).toBeGreaterThan(1);

    // Native <dialog>.showModal() makes the page inert; pressing Tab past the last item
    // briefly yields to browser chrome (document.activeElement === document.body) before
    // wrapping back into #ozet. Focus must never land on any page element outside #ozet.
    const escapedForward: string[] = [];
    let dialogStopsForward = 0;
    for (let i = 0; i < dialogFocusableCount + 3; i++) {
      await page.keyboard.press("Tab");
      const info = await inspectActiveElement(page);
      if (info.inDialog) {
        dialogStopsForward++;
      } else if (info.tag !== "BODY" && info.tag !== "HTML") {
        escapedForward.push(`${info.tag}#${info.id}:${info.text}`);
      }
    }
    expect(escapedForward, "Tab must never escape #ozet to page elements behind it").toEqual([]);
    expect(dialogStopsForward).toBeGreaterThanOrEqual(dialogFocusableCount);

    // Shift+Tab must also stay trapped inside #ozet.
    const escapedBackward: string[] = [];
    let dialogStopsBackward = 0;
    for (let i = 0; i < dialogFocusableCount + 3; i++) {
      await page.keyboard.press("Shift+Tab");
      const info = await inspectActiveElement(page);
      if (info.inDialog) {
        dialogStopsBackward++;
      } else if (info.tag !== "BODY" && info.tag !== "HTML") {
        escapedBackward.push(`${info.tag}#${info.id}:${info.text}`);
      }
    }
    expect(escapedBackward, "Shift+Tab must never escape #ozet to page elements behind it").toEqual([]);
    expect(dialogStopsBackward).toBeGreaterThanOrEqual(dialogFocusableCount);

    await page.keyboard.press("Escape");
    await expect(dialog).not.toHaveAttribute("open", "");
    await expect(opener).toBeFocused();
  });
});
