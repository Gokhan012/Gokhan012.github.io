import { fillEllipse, fillPath, fillRoundedRect, strokePath, TAU } from "./math";
import type { DrawItemId } from "./types";

const ITEM_DRAWERS: Record<DrawItemId, (c: CanvasRenderingContext2D) => void> = {
  can(c) {
    fillRoundedRect(c, "#d9382e", -6, -10, 12, 20, 2.2);
    fillRoundedRect(c, "#a92620", 2.6, -10, 3.4, 20, [0, 2.2, 2.2, 0]);
    fillEllipse(c, "#ffd9a8", -1.2, 0, 3.1);
    fillRoundedRect(c, "#dfe3e8", -5.2, -11.6, 10.4, 2.4, 1);
    fillRoundedRect(c, "#dfe3e8", -5.2, 9.2, 10.4, 2.2, 1);
  },
  cup(c) {
    strokePath(c, "#d99a55", 2.4, "M5-3.5h2.2q3 0 3 3.4t-3 3.4H5");
    fillPath(c, "#fff3dc", "M-8-7H6V5q0 4-4 4h-6q-4 0-4-4z");
    fillPath(c, "#ffd9a8", "M2.4-7H6V5q0 4-4 4H.4q2-1 2-4z");
    fillEllipse(c, "#7a4527", -1, -7, 7, 1.9);
  },
  ball(c) {
    fillEllipse(c, "#ff8a3c", 0, 0, 9.6);
    c.save();
    c.beginPath();
    c.arc(0, 0, 9.6, 0, TAU);
    c.clip();
    fillEllipse(c, "#d9621b", 7, 6, 8);
    fillEllipse(c, "#ff8a3c", -1.4, -1.4, 9);
    strokePath(c, "#7a2f10", 1.3, "M-10 0Q0-3 10 0M0-10Q-3 0 0 10M-8-8Q0 0-8 8M8-8Q1 0 8 8");
    c.restore();
  },
  book(c) {
    fillRoundedRect(c, "#8a5bd6", -7.6, -10, 15.2, 20, 1.8);
    fillRoundedRect(c, "#fff3dc", -6, 6.4, 13.6, 2.6, 0.8);
    fillRoundedRect(c, "#6a3fb3", -7.6, -10, 3.2, 20, [1.8, 0, 0, 1.8]);
    fillRoundedRect(c, "#ffd033", -2.2, -6.4, 7.4, 2.2, 1);
    fillRoundedRect(c, "#ffd033", -2.2, -2.6, 5, 2, 1);
  },
  banana(c) {
    fillPath(c, "#ffd033", "M6.4-10.4C8 2-1 9.6-9.6 7.6c-1.6-.5-1.4-2.6.2-2.8C-2 3.6 2.6-2 3.4-10z");
    fillPath(c, "#e0a818", "M6.4-10.4C8 2-1 9.6-9.6 7.6C0 7.4 5.4-1 5-10.2z");
    fillPath(c, "#6b4a1c", "M3.2-9.4l.4-2.6 2.6-.2.4 2.6z");
    fillEllipse(c, "#6b4a1c", -9.6, 6.2, 1.1, 1.5);
  },
  apple(c) {
    strokePath(c, "#6b4a1c", 1.7, "M0-5.4Q.2-9 2-10.6");
    fillPath(c, "#7bbf4b", "M1.6-7.6Q4-12 9-10.4 7-6 1.6-7.6z");
    fillPath(
      c,
      "#e23b3b",
      "M0-5C-4-8-9.4-5.4-9.2.6-9 7-4.6 11 0 9 4.6 11 9 7 9.2.6 9.4-5.4 4-8 0-5z",
    );
    fillPath(
      c,
      "#b32430",
      "M5.6-6.2C8-5 9.3-2.6 9.2.6 9 7 4.6 11 0 9 6 8 8.4 0 5.6-6.2z",
    );
  },
  orange(c) {
    fillEllipse(c, "#e57a12", 0, 1, 9);
    fillEllipse(c, "#ff9d2e", -1, 0, 7.9);
    fillPath(c, "#4f9a3d", "M0-7.4Q3-12.4 8.4-10.6 6-6 0-7.4z");
    for (const [x, y] of [
      [-3, 2],
      [1, 4],
      [-5, -2],
    ] as const) {
      fillEllipse(c, "#e57a12", x, y, 0.6);
    }
  },
  teddy(c) {
    for (const s of [-1, 1]) {
      fillEllipse(c, "#a8683a", s * 6.4, -6.4, 3.5);
      fillEllipse(c, "#f1c08e", s * 6.4, -6.4, 1.7);
    }
    fillEllipse(c, "#c07d49", 0, 0, 9.4, 8.8);
    fillEllipse(c, "#f7ddb8", 0, 3.4, 4.6, 3.6);
    fillEllipse(c, "#1d1926", -3.6, -1.4, 1.2);
    fillEllipse(c, "#1d1926", 3.6, -1.4, 1.2);
    fillEllipse(c, "#1d1926", 0, 2, 1.6, 1.1);
  },
};

export const GRIP_SIZE: Record<DrawItemId, readonly [number, number]> = {
  can: [6, 3],
  cup: [9.4, 3],
  apple: [8, 5],
  orange: [8, 5],
  book: [7.6, 0],
  teddy: [9, 2],
  banana: [6, 4],
  ball: [7, 3],
};

export function drawItem(
  c: CanvasRenderingContext2D,
  id: DrawItemId,
  x: number,
  y: number,
  scale: number,
): void {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  ITEM_DRAWERS[id](c);
  c.restore();
}
