import { expect, test } from "@playwright/test";

// Words of both languages have to fit into their place at the sizes between the phone and the wide screen too.
test("the names of the items fit into their buttons on narrow phones", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator("#gl")).toHaveClass(/ready/, { timeout: 60_000 });
  await page.locator("#duraklar a").nth(2).click();
  await page.locator("#todrive").click();
  await expect(page.locator("#drive")).toBeVisible({ timeout: 30_000 });
  for (const width of [390, 360, 320]) {
    await page.setViewportSize({ width, height: 844 });
    const tooWide = await page.locator("#drive").evaluate((panel) =>
      [...panel.querySelectorAll("button")]
        .filter((button) => {
          const text = document.createRange();
          text.selectNodeContents(button);
          const inside = button.getBoundingClientRect();
          const words = text.getBoundingClientRect();
          return words.left < inside.left + 2 || words.right > inside.right - 2 || inside.right > innerWidth;
        })
        .map((button) => button.textContent),
    );
    expect(tooWide, `at ${String(width)} px`).toEqual([]);
  }
});

test("the links of the header stay on one line", async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 700 });
  await page.goto("/");
  for (const language of ["tr", "en"]) {
    await expect(page.locator("html")).toHaveAttribute("lang", language);
    for (const width of [960, 1024, 1100, 1280]) {
      await page.setViewportSize({ width, height: 700 });
      const places = await page.locator("header a").evaluateAll((links) =>
        links.map((link) => {
          const words = document.createRange();
          words.selectNodeContents(link);
          const { left, right } = link.getBoundingClientRect();
          return { text: link.textContent, left, right, lines: words.getClientRects().length };
        }),
      );
      for (const [i, place] of places.entries()) {
        expect(place.lines, `${place.text} at ${String(width)} px`).toBe(1);
        expect(place.right, `${place.text} at ${String(width)} px`).toBeLessThanOrEqual(width);
        const next = places[i + 1];
        if (next) expect(next.left, `${next.text} at ${String(width)} px`).toBeGreaterThanOrEqual(place.right);
      }
    }
    if (language === "tr") {
      await expect(async () => {
        await page.locator("#lang").click();
        await expect(page.locator("html")).toHaveAttribute("lang", "en", { timeout: 1000 });
      }).toPass();
    }
  }
});
