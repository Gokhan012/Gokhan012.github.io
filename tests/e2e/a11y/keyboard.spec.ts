import { expect, test, type Page } from "@playwright/test";

interface FocusedInfo {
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

async function inspectActiveElement(page: Page): Promise<FocusedInfo> {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body || el === document.documentElement) {
      return {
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

test.describe("keyboard navigation", () => {
  test("Tab visits visible controls once in reading order with visible focus outlines and skips hidden controls", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("#hak h2")).toBeVisible();

    // Filter projects to "web" so hidden/filtered projects exist on the page to verify Tab skips them.
    const webFilter = page.locator('#suz button[data-f="web"]');
    await webFilter.click();
    await expect(page.locator("#p-kutu")).toBeHidden();

    // Return focus to the top of the document.
    await page.evaluate(() => {
      window.scrollTo(0, 0);
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });

    const visited: FocusedInfo[] = [];
    const seenKeys = new Set<string>();
    const duplicates: string[] = [];
    const missingOutline: string[] = [];
    const hiddenFocused: string[] = [];
    const maxTabs = 140;

    for (let i = 0; i < maxTabs; i++) {
      await page.keyboard.press("Tab");
      const info = await inspectActiveElement(page);
      if (info.tag === "BODY" || info.tag === "HTML" || info.tag === "NONE") {
        if (visited.length > 0) break;
        continue;
      }

      const key = `${info.tag}#${info.id}@${info.top},${info.left}:${info.text}`;
      if (seenKeys.has(key)) {
        duplicates.push(key);
        break;
      }
      seenKeys.add(key);
      visited.push(info);

      if (info.hidden || info.inFilteredProject || info.inInactiveStop) {
        hiddenFocused.push(`${key} (${info.hiddenReason || (info.inFilteredProject ? "filtered" : "inactive-stop")})`);
      }
      if (!info.hasVisibleOutline) {
        missingOutline.push(`${key} (outline: ${info.outline})`);
      }
    }

    expect(visited.length).toBeGreaterThan(10);
    expect(hiddenFocused, "Tab must never land on a hidden control").toEqual([]);
    expect(duplicates, "Tab must not visit the same control twice before leaving the document").toEqual([]);
    expect(missingOutline, "Every focused control must show a visible focus outline").toEqual([]);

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

  test("quick view dialog traps Tab and Shift+Tab inside and restores focus on close", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("#iletisim .ozetac")).toBeVisible();

    const opener = page.locator("#iletisim .ozetac");
    await opener.focus();
    await page.keyboard.press("Enter");

    const dialog = page.locator("#ozet");
    await expect(dialog).toHaveAttribute("open", "");

    const dialogFocusableCount = await dialog.evaluate(
      (el) => el.querySelectorAll("a[href], button:not([disabled]), input, textarea, [tabindex]:not([tabindex='-1'])").length,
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
