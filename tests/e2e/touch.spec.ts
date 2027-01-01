import { expect, test, type Locator } from "@playwright/test";

import { messages, projects, slugs } from "../../src/content/published";
import type { ProjectTag } from "../../src/content/types";

const { tr, en } = messages;
const visibleIds = new Set(projects.map((p) => p.id));

function findTouchFilterCase(): { tag: ProjectTag; visibleId: string; hiddenId: string } {
  const allTags: readonly ProjectTag[] = ["donanim", "mobil", "masa", "web", "ai"];
  const kutu = projects.find((p) => p.id === "kutu");
  if (kutu) {
    for (const tag of kutu.tags) {
      const hidden = projects.find((p) => !p.tags.includes(tag));
      if (hidden) return { tag, visibleId: kutu.id, hiddenId: hidden.id };
    }
  }
  for (const tag of allTags) {
    const shown = projects.find((p) => p.tags.includes(tag));
    const hidden = projects.find((p) => !p.tags.includes(tag));
    if (shown && hidden) return { tag, visibleId: shown.id, hiddenId: hidden.id };
  }
  throw new Error("No tag partitions visible projects");
}

// Real taps instead of mouse clicks. Runs in the projects with a touch screen, in Chromium and in WebKit.
/** The scene answers only when it stands still: tap until `result` is there. */
async function tapUntil(button: Locator, result: Locator) {
  await expect(async () => {
    if (!(await result.isVisible())) await button.tap({ timeout: 15_000 });
    await expect(result).toBeVisible({ timeout: 5000 });
  }).toPass({ timeout: 120_000 });
}

test("a finger changes stops, language and night mode, opens an app and the quick view", async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.locator("#gl")).toHaveClass(/ready/, { timeout: 60_000 });
  await page.locator("#play").tap();
  await expect(page.locator("#play")).toHaveAttribute("aria-label", tr.shell.stage.startAutoplay);

  const stops = page.locator("#duraklar a");
  for (const [i, id] of ["kart", "telefon", "robot", "pc"].entries()) {
    await stops.nth(i).tap();
    await expect(page.locator(`#${id}`)).toBeVisible();
    await expect(stops.nth(i)).toHaveAttribute("aria-current", "true", { timeout: 30_000 });
  }

  await stops.nth(1).tap();
  await tapUntil(page.locator("#app-crewup"), page.locator("#appx"));
  await page.locator("#appx").tap();
  await expect(page.locator("#appx")).toBeHidden();

  await page.locator("#gece").tap();
  await expect(page.locator("html")).toHaveClass(/night/);
  await page.locator("#lang").tap();
  await expect(page.locator("#telefon h2")).toHaveText(en.shell.phone.title);

  await stops.nth(0).tap();
  await page.locator("#kart .ozetac").tap();
  await expect(page.locator("#ozet")).toHaveAttribute("open", "");
  await page.locator("#ozx").tap();
  await expect(page.locator("#ozet")).not.toHaveAttribute("open", "");
  await expect(page.locator("#kart .ozetac")).toBeFocused();
  expect(errors).toEqual([]);
});

test("a finger uses the filter and a demo and opens a project page", async ({ page }) => {
  const { tag, visibleId, hiddenId } = findTouchFilterCase();
  const targetSlug = slugs[visibleId]?.tr ?? visibleId;

  await page.goto("/", { waitUntil: "networkidle" });
  await page.locator(`#suz button[data-f="${tag}"]`).tap();
  await expect(page.locator(`#p-${hiddenId}`)).toBeHidden();
  // The demo loads when it comes near.
  await page.locator(`#p-${visibleId}`).scrollIntoViewIfNeeded();
  if (visibleId === "kutu") {
    await page.locator("#kilitle").tap();
    await expect(page.locator("#kilitle")).toHaveText(tr.portfolio.demos.kutu.unlock);
  }
  await page.locator(`#p-${visibleId} [data-page-link]`).tap();
  await expect(page).toHaveURL(new RegExp(`/projeler/${targetSlug}/$`));
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("a second finger does not take the crop frame from the first", async ({ page }) => {
  const smartSlug = visibleIds.has("smart") ? slugs.smart?.tr : undefined;
  if (!smartSlug) {
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator("#p-smart")).toHaveCount(0);
    return;
  }
  await page.goto(`/projeler/${smartSlug}/`, { waitUntil: "networkidle" });
  const frame = page.locator("#sec");
  await frame.scrollIntoViewIfNeeded();
  // Playwright has one finger only, so the events are made here; the browser does not know these fingers.
  const places = await frame.evaluate(async (element: HTMLElement) => {
    element.setPointerCapture = () => undefined;
    const { left, top } = element.getBoundingClientRect();
    const seen: number[] = [parseFloat(element.style.left)];
    const send = async (type: string, pointerId: number, x: number) => {
      const place = { clientX: left + x, clientY: top + 20, pointerId, pointerType: "touch" };
      element.dispatchEvent(new PointerEvent(type, { ...place, bubbles: true, cancelable: true }));
      await new Promise((done) => setTimeout(done, 100)); // React draws moves when it has time
      seen.push(parseFloat(element.style.left));
    };
    await send("pointerdown", 1, 15);
    await send("pointerdown", 2, 75);
    await send("pointermove", 1, 20);
    await send("pointerup", 2, 75);
    await send("pointermove", 1, 25);
    await send("pointerup", 1, 25);
    await send("pointermove", 1, 60);
    return seen;
  });
  const [start = 0, , , moved = 0, , further = 0, , end = 0] = places;
  expect(moved).toBeGreaterThan(start);
  expect(further).toBeGreaterThan(moved);
  expect(end).toBe(further);
});

test("a page that comes back from the browser's memory takes over the saved settings", async ({ page }) => {
  // No test browser keeps pages in memory, so the event is sent by hand.
  const comeBack = (night: string, language: string) =>
    page.evaluate(
      ([gece = "", dil = ""]) => {
        localStorage.setItem("gece", gece);
        localStorage.setItem("dil", dil);
        dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
      },
      [night, language],
    );
  const firstVisible = projects[0];
  const firstSlug = (firstVisible && slugs[firstVisible.id]?.tr) ?? "kutu";
  const html = page.locator("html");
  await page.goto(`/projeler/${firstSlug}/`, { waitUntil: "networkidle" });
  await comeBack("1", "en");
  await expect(html).toHaveClass(/night/);
  await expect(html).toHaveAttribute("lang", "tr"); // this address is always Turkish
  await comeBack("", "tr");
  await expect(html).not.toHaveClass(/night/);

  await page.goto("/", { waitUntil: "networkidle" });
  await comeBack("1", "en");
  await expect(html).toHaveClass(/night/);
  await expect(html).toHaveAttribute("lang", "en");
  await comeBack("", "tr");
  await expect(html).toHaveAttribute("lang", "tr");
  await expect(html).not.toHaveClass(/night/);
});
