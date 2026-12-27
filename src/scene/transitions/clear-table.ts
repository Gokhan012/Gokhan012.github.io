import { Matrix4 } from "three";

import { clamp, span } from "../math";
import { put } from "../pieces";
import { cover } from "../plates";
import type { World } from "../world";

const place = new Matrix4();

/** Laptop to board: the lid closes, the laptop leaves, the board slides in and gets its cables. */
export function clearTable(world: World, q: number) {
  const { decals, body, glass } = world;
  world.hideAll();
  const laptopGone = q >= 0.35;
  if (!laptopGone) {
    const open = 1 - span(q, 0.01, 0.17);
    world.layLaptop({
      forward: 1250 * span(q, 0.06, 0.34),
      open,
      aside: 760 * span(q, 0.03, 0.34),
      lit: open * open,
    });
    decals.showScreen("laptop", 1 - span(q, 0.02, 0.12), glass);
  }
  const off = 400 * (1 - span(q, 0.24, 0.68));
  place.makeTranslation(0.94 * off, 0, 0.34 * off);
  for (const piece of world.pieces[0]) {
    if (piece.fixture === "cable" || piece.fixture === "plug") continue;
    // As long as the live plates are the laptop, solid parts stand in for the board and its chip.
    put(piece, place, q > 0.3 && !(laptopGone && piece.assembly));
  }
  world.pullCables(1 - clamp((q - 0.68) / 0.28));
  if (!laptopGone) return;
  world.setPlates(0, place);
  cover(decals.boardFront, body, 1, 1);
  cover(decals.chip, glass, 1, 0.97);
  cover(decals.boardBack, body, 1, 1, 1.04);
}
