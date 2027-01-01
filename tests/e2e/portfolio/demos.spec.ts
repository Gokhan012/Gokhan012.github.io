import { expect, test } from "@playwright/test";

import { messages, projects } from "../../../src/content/published";

const visibleIds = new Set(projects.map((p) => p.id));
const trDemos = messages.tr.portfolio.demos;

/** At most two decimals, with the Turkish comma. */
const money = (amount: number) => String(Math.round(amount * 100) / 100).replace(".", ",");

/** Independent test-side arithmetic for CrewUp debts (does not call the site's calculateDebts). */
function computeExpectedDebts(
  people: readonly string[],
  expenses: readonly { amount: number; payer: number }[],
): { share: number; transfers: { from: string; to: string; amount: number }[] } {
  const total = expenses.reduce((acc, e) => acc + e.amount, 0);
  const share = total / people.length;
  const paid = people.map((_, idx) => expenses.filter((e) => e.payer === idx).reduce((acc, e) => acc + e.amount, 0));
  const net = paid.map((p) => p - share);

  const transfers: { from: string; to: string; amount: number }[] = [];
  for (;;) {
    let debtor = 0;
    let creditor = 0;
    for (let i = 1; i < net.length; i++) {
      if ((net[i] ?? 0) < (net[debtor] ?? 0)) debtor = i;
      if ((net[i] ?? 0) > (net[creditor] ?? 0)) creditor = i;
    }
    const owe = -(net[debtor] ?? 0);
    const owed = net[creditor] ?? 0;
    const transfer = Math.min(owe, owed);
    if (transfer < 1) break;
    net[debtor] = (net[debtor] ?? 0) + transfer;
    net[creditor] = (net[creditor] ?? 0) - transfer;
    transfers.push({ from: people[debtor] ?? "", to: people[creditor] ?? "", amount: transfer });
  }
  return { share, transfers };
}

test.describe("portfolio demos", () => {
  test("TanıKode steps, robot face demo, and speaker photo render according to published projects", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "networkidle" });

    if (visibleIds.has("tanikode")) {
      const tanikode = page.locator("#p-tanikode");
      await tanikode.scrollIntoViewIfNeeded();
      await expect(tanikode.locator("ol li")).toHaveCount(trDemos.tanikode.steps.length);
    } else {
      await expect(page.locator("#p-tanikode")).toHaveCount(0);
    }

    if (visibleIds.has("robot")) {
      const robot = page.locator("#p-robot");
      await robot.scrollIntoViewIfNeeded();
      await expect(page.locator("#face")).toBeVisible();
      for (const id of ["#b-kutu", "#b-elma", "#b-bardak", "#b-dans"]) {
        await expect(page.locator(id)).toBeEnabled();
      }
      await page.locator("#b-elma").click();
      await expect(page.locator("#b-elma")).toHaveAttribute("aria-pressed", "true");
      await page.locator("#b-dans").click();
      await expect(page.locator("#b-elma")).toHaveAttribute("aria-pressed", "false");
    } else {
      await expect(page.locator("#p-robot")).toHaveCount(0);
    }

    if (visibleIds.has("hoparlor")) {
      const speakerImg = page.locator("#p-hoparlor img");
      await speakerImg.scrollIntoViewIfNeeded();
      await expect(speakerImg).toHaveAttribute("src", "/images/hoparlor.jpg");
    } else {
      await expect(page.locator("#p-hoparlor")).toHaveCount(0);
    }
  });

  test("CrewUp expenses recalculate exact transfers via keyboard", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    if (!visibleIds.has("crewup")) {
      await expect(page.locator("#p-crewup")).toHaveCount(0);
      return;
    }

    await page.locator("#p-crewup").scrollIntoViewIfNeeded();
    const copy = trDemos.crewup;
    const stateExpenses = copy.expenses.map((e) => ({ amount: e.amount, payer: e.payer }));
    const debts = page.locator("#borc");
    const transfers = debts.locator("[aria-label]");

    const verifyDebts = async () => {
      const expected = computeExpectedDebts(copy.people, stateExpenses);
      await expect(debts).toContainText(`${copy.perPerson} ${money(expected.share)} ${copy.currency}`);
      if (expected.transfers.length === 0) {
        await expect(transfers).toHaveCount(0);
        await expect(debts).toContainText(copy.settled);
      } else {
        await expect(transfers).toHaveCount(expected.transfers.length);
        for (const [idx, t] of expected.transfers.entries()) {
          await expect(transfers.nth(idx)).toHaveAttribute("aria-label", `${t.from}, ${t.to}: ${money(t.amount)} ${copy.currency}`);
        }
      }
    };

    await verifyDebts();

    // Change row 1 payer using keyboard to a different person
    const nextPayer1 = ((stateExpenses[1]?.payer ?? 0) + 1) % copy.people.length;
    const row1Btn = page.locator("#masraf > div").nth(1).getByRole("button", { name: copy.people[nextPayer1] });
    await row1Btn.focus();
    await page.keyboard.press("Enter");
    await expect(row1Btn).toHaveAttribute("aria-pressed", "true");
    if (stateExpenses[1]) stateExpenses[1].payer = nextPayer1;
    await verifyDebts();

    // Change row 2 payer using click to a different person
    const nextPayer2 = ((stateExpenses[2]?.payer ?? 0) + 1) % copy.people.length;
    const row2Btn = page.locator("#masraf > div").nth(2).getByRole("button", { name: copy.people[nextPayer2] });
    await row2Btn.click();
    await expect(row2Btn).toHaveAttribute("aria-pressed", "true");
    if (stateExpenses[2]) stateExpenses[2].payer = nextPayer2;
    await verifyDebts();
  });

  test("Fiksera votes reorder ideas via keyboard (or hides cleanly when project is hidden)", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    if (!visibleIds.has("fiksera")) {
      await expect(page.locator("#p-fiksera")).toHaveCount(0);
      return;
    }

    await page.locator("#p-fiksera").scrollIntoViewIfNeeded();
    const ideas = trDemos.fiksera.ideas;
    const list = page.locator("#fikir li");
    await expect(list).toHaveCount(ideas.length);
    await expect(list.first()).toContainText(ideas[0]?.title ?? "");

    // Vote on the second idea (+3 votes) and compute expected sorted order independently.
    const target = ideas[1];
    expect(target).toBeDefined();
    if (!target) return;

    const secondBtn = list.nth(1).locator("button");
    await secondBtn.focus();
    await page.keyboard.press("Space");

    const after = ideas
      .map((idea) => ({ ...idea, votes: idea.id === target.id ? idea.votes + 3 : idea.votes }))
      .sort((a, b) => b.votes - a.votes);
    const votedIdx = after.findIndex((i) => i.id === target.id);

    await expect(list.first()).toContainText(after[0]?.title ?? "");
    await expect(list.nth(votedIdx).locator("button")).toHaveAttribute("aria-pressed", "true");
    await expect(list.nth(votedIdx).locator("b")).toHaveText(String(after[votedIdx]?.votes ?? 0));
  });

  test("Kutu lock and LCD message work", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    if (!visibleIds.has("kutu")) {
      await expect(page.locator("#p-kutu")).toHaveCount(0);
      return;
    }

    const kutu = trDemos.kutu;
    await page.locator("#p-kutu").scrollIntoViewIfNeeded();

    await expect(page.locator("#lcd1")).toHaveText(kutu.unlockedLine);
    await expect(page.locator("#lcd2")).toHaveText(kutu.defaultMessage);

    await page.locator("#lcdin").fill("Selam kutu");
    await expect(page.locator("#lcd2")).toHaveText("Selam kutu");

    await page.locator("#kilitle").click();
    await expect(page.locator("#lcd1")).toHaveText(kutu.lockedLine);
    await expect(page.locator("#kilitle")).toHaveText(kutu.unlock);
  });

  test("SmartCapture selection moves and resizes with keyboard and captures", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    if (!visibleIds.has("smart")) {
      await expect(page.locator("#p-smart")).toHaveCount(0);
      return;
    }

    await page.locator("#p-smart").scrollIntoViewIfNeeded();

    const frame = page.locator("#sec");
    await expect(frame).toBeVisible();
    const initialLeft = await frame.evaluate((el) => el.style.left);
    const initialWidth = await frame.evaluate((el) => el.style.width);

    await frame.focus();
    await page.keyboard.press("ArrowLeft");
    const movedLeft = await frame.evaluate((el) => el.style.left);
    expect(movedLeft).not.toBe(initialLeft);

    await page.keyboard.press("Shift+ArrowRight");
    const resizedWidth = await frame.evaluate((el) => el.style.width);
    expect(resizedWidth).not.toBe(initialWidth);

    // Wait for image to load before capturing
    await page.locator("#ekran img").evaluate((img: HTMLImageElement) => {
      if (img.complete && img.naturalWidth > 0) return;
      return new Promise<void>((resolve) => {
        img.addEventListener("load", () => resolve(), { once: true });
      });
    });

    await page.locator("#yakala").click();
    await expect(page.locator("#kesit")).toBeVisible();
    await expect(page.locator("#kbilgi")).toContainText(trDemos.smartCapture.capturedUnit);
  });

  test("Turnike blink transitions from watching to result with normal motion", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    if (!visibleIds.has("turnike")) {
      await expect(page.locator("#p-turnike")).toHaveCount(0);
      return;
    }

    const turnike = trDemos.turnike;
    await page.locator("#p-turnike").scrollIntoViewIfNeeded();

    await page.locator("#tcanli").click();
    await expect(page.locator("#tdur")).toHaveText(turnike.watching);
    await expect(page.locator("#tdur")).toHaveText(turnike.liveOk, {
      timeout: 5000,
    });
    await expect(page.locator("#turnike")).toHaveAttribute("data-s", "ok");
  });

  test("Turnike blink and photo checks work with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "networkidle" });
    if (!visibleIds.has("turnike")) {
      await expect(page.locator("#p-turnike")).toHaveCount(0);
      return;
    }

    const turnike = trDemos.turnike;
    await page.locator("#p-turnike").scrollIntoViewIfNeeded();

    await page.locator("#tcanli").click();
    await expect(page.locator("#tdur")).toHaveText(turnike.liveOk);
    await expect(page.locator("#turnike")).toHaveAttribute("data-s", "ok");

    await page.locator("#tfoto").click();
    await expect(page.locator("#tdur")).toHaveText(turnike.photoNo);
    await expect(page.locator("#turnike")).toHaveAttribute("data-s", "no");
  });
});
