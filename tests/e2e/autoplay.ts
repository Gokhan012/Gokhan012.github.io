import { expect, type Page } from "@playwright/test";

import { messages } from "../../src/content/site";

/** Stops the scene from going on to the next stop by itself. */
export async function pauseAutoplay(page: Page) {
  const play = page.locator("#play");
  const running = [messages.tr.shell.stage.stopAutoplay, messages.en.shell.stage.stopAutoplay];
  // A press before React has taken over the button is lost. So press when the button says that the scene runs by itself,
  // which it does only after the page has started. A click by Playwright would also wait for a calm picture first;
  // without a graphics card that takes so long that the scene goes on in the meantime.
  await page.waitForFunction(
    (labels) => {
      const button = document.querySelector<HTMLButtonElement>("#play");
      const pressed = window as unknown as { pausedByTest?: boolean };
      if (!button || !labels.includes(button.getAttribute("aria-label") ?? "")) return pressed.pausedByTest === true;
      button.click();
      pressed.pausedByTest = true;
      return false; // look again: it has to say so
    },
    running,
    { timeout: 60_000, polling: 50 },
  );
  await expect(play).toHaveAttribute(
    "aria-label",
    new RegExp(`^(${messages.tr.shell.stage.startAutoplay}|${messages.en.shell.stage.startAutoplay})$`),
  );
}
