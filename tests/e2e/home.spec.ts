import { expect, test } from "@playwright/test";

import { messages } from "../../src/content/site.ts";

test("home page loads and hydrates without errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/", { waitUntil: "networkidle" });

  await expect(page).toHaveTitle(messages.tr.shell.title);
  await expect(page.locator("html")).toHaveAttribute("lang", "tr");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(messages.tr.shell.title);
  expect(errors).toEqual([]);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the prerendered text is readable", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(messages.tr.shell.intro)).toBeVisible();
  });
});
