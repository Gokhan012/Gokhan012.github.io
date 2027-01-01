import { expect, type Page } from "@playwright/test";

import { messages } from "../../src/content/site";

/** Stops the scene from going on to the next stop by itself. */
export async function pauseAutoplay(page: Page) {
  const play = page.locator("#play");
  const running = [messages.tr.shell.stage.stopAutoplay, messages.en.shell.stage.stopAutoplay];
  // A press before React has taken over the button is lost, and a second one could start the scene again. So wait for
  // React, whose properties are on the element from then on, and press once.
  await expect
    .poll(() => play.evaluate((button) => Object.keys(button).some((key) => key.startsWith("__reactProps"))), {
      timeout: 60_000,
    })
    .toBe(true);
  if (running.includes((await play.getAttribute("aria-label")) ?? "")) await play.click();
  await expect(play).toHaveAttribute(
    "aria-label",
    new RegExp(`^(${messages.tr.shell.stage.startAutoplay}|${messages.en.shell.stage.startAutoplay})$`),
  );
}
