import { expect, test } from "@playwright/test";

type Kind = "Texture" | "Renderbuffer" | "Framebuffer" | "VertexArray";
type LeaveWindow = Window & { __alive: Record<Kind, number> };

/**
 * Safari's engine does not give back the graphics memory of a page that was left. Before the scene cleaned up after
 * itself, every reload cost some 300 MB, and after a few of them the page crashed.
 */
test("a page that is left gives its graphics memory back", async ({ page }) => {
  await page.addInitScript(() => {
    const alive = { Texture: 0, Renderbuffer: 0, Framebuffer: 0, VertexArray: 0 };
    (window as unknown as LeaveWindow).__alive = alive;
    const gl = WebGL2RenderingContext.prototype as unknown as Record<string, (...given: unknown[]) => unknown>;
    for (const kind of Object.keys(alive) as Kind[]) {
      const known = new WeakSet();
      const create = gl[`create${kind}`];
      const remove = gl[`delete${kind}`];
      if (!create || !remove) throw new Error(`No ${kind}`);
      gl[`create${kind}`] = function (...given) {
        const made = create.apply(this, given);
        known.add(made as object);
        alive[kind]++;
        return made;
      };
      gl[`delete${kind}`] = function (...given) {
        if (given[0] && known.delete(given[0])) alive[kind]--;
        return remove.apply(this, given);
      };
    }
  });
  const alive = () => page.evaluate(() => ({ ...(window as unknown as LeaveWindow).__alive }));
  // Counted in the same step: a page that is really left draws no further frame, this one would.
  const leave = (persisted: boolean) =>
    page.evaluate((kept) => {
      dispatchEvent(new PageTransitionEvent("pagehide", { persisted: kept }));
      return { ...(window as unknown as LeaveWindow).__alive };
    }, persisted);

  await page.goto("/");
  await expect(page.locator("#gl")).toHaveClass(/ready/, { timeout: 60_000 });
  expect((await alive()).Texture).toBeGreaterThan(20);

  // Kept for the way back: the scene must still be there.
  expect((await leave(true)).Texture).toBeGreaterThan(20);

  // Three keeps its own empty textures of one pixel each: two, and a third if something was drawn before its picture
  // had arrived.
  const { Texture, ...others } = await leave(false);
  expect(others).toEqual({ Renderbuffer: 0, Framebuffer: 0, VertexArray: 0 });
  expect(Texture).toBeLessThanOrEqual(3);
});
