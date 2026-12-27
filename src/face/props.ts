import type { FaceState } from "./contract";
import { drawGripHand, drawHand } from "./hands";
import { drawItem, GRIP_SIZE } from "./items";
import {
  clamp,
  drawHeart,
  drawStar,
  fillEllipse,
  fillPath,
  fillRoundedRect,
  lerp,
  rgba,
  strokePath,
  TAU,
  type TimeOfDay,
} from "./math";
import { DARK_INK, OUTLINE } from "./poses";
import type { CatSpec, DrawContextState, DrawItemId, Overlay, Pose } from "./types";

export const FIREWORKS: readonly (readonly [number, number, number, string])[] = [
  [0.05, -78, -20, "#ffd033"],
  [0.55, 80, -26, "#ff7a9a"],
  [1.1, -44, -36, "#7be0ff"],
  [1.6, 56, -34, "#a6ff8f"],
  [2.2, -88, -4, "#ff9d5c"],
  [2.7, 90, -8, "#ffd033"],
  [3.3, 0, -40, "#ff7a9a"],
  [3.8, -70, -30, "#a6ff8f"],
  [4.3, 72, -24, "#7be0ff"],
];

export function dropPosition(i: number, s: number): { x: number; y: number } {
  const speeds = [13, 9, 15, 8, 12, 10, 14];
  const offsets = [0, 14, 4, 30, 10, 22, 18];
  const xs = [-92, -60, -30, 8, 38, 70, 97];
  const q = (s * (speeds[i] ?? 10) + (offsets[i] ?? 0) + Math.max(0, Math.sin(s * 2.1 + i * 2)) * 7) % 112;
  return { x: (xs[i] ?? 0) + Math.sin(q * 0.13 + i) * 3, y: q - 56 };
}

export function drawHeadphones(c: CanvasRenderingContext2D, q: number): void {
  c.save();
  c.globalAlpha = clamp(q * 1.5, 0, 1);
  const y = (1 - q) * -30;
  for (const [color, width] of [
    [OUTLINE, 8],
    ["#f47b2a", 4.6],
  ] as const) {
    strokePath(c, color, width, `M-60 ${-6 + y}C-60 ${-60 + y} 60 ${-60 + y} 60 ${-6 + y}`);
  }
  for (const s of [-1, 1]) {
    fillRoundedRect(c, OUTLINE, s * 62 - 8, -18 + y, 16, 30, 7);
    fillRoundedRect(c, "#fff6e6", s * 62 - 6, -16 + y, 12, 26, 5.4);
    fillRoundedRect(c, "#f47b2a", s * 62 - 2.6, -12 + y, 5.2, 18, 2.6);
  }
  c.restore();
}

export function drawCounterEye(
  c: CanvasRenderingContext2D,
  s: number,
  S: Overlay,
  ink: string,
): void {
  if (S.year) {
    c.fillStyle = ink;
    c.beginPath();
    c.ellipse(0, 0, 19, 23, 0, 0, TAU);
    c.fill();
    c.fillStyle = "#ffd033";
    c.font = '800 27px "Baloo 2",sans-serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(String(S.year).slice(s < 0 ? 0 : 2, s < 0 ? 2 : 4), 0, 2.5);
    return;
  }
  const n = S.countdown || 0;
  const long = n > 99;
  const val = long ? (s < 0 ? Math.floor(n / 60) : n % 60) : s < 0 ? Math.floor(n / 10) : n % 10;
  const text = long && s > 0 ? String(val).padStart(2, "0") : String(val);
  c.fillStyle = ink;
  c.beginPath();
  c.ellipse(0, 0, 19, 23, 0, 0, TAU);
  c.fill();
  c.fillStyle = n <= 3 ? "#ff8a6b" : "#ffe9b8";
  c.font = `800 ${text.length > 1 ? 25 : 36}px "Baloo 2",sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text, 0, 2.5);
}

function drawCat(c: CanvasRenderingContext2D, { x, y, stopped, s }: CatSpec): void {
  c.save();
  c.translate(x, y);
  const a = stopped ? 0 : Math.sin(s * 10);
  const k = "#3a3346";
  strokePath(c, k, 3.4, `M-15-7Q-24-10-22-${18 + Math.sin(s * 4) * 4}`);
  for (const [px, f] of [
    [-11, 1],
    [-6, -1],
    [7, -1],
    [12, 1],
  ] as const) {
    strokePath(c, k, 3.6, `M${px}-3L${px + a * f * 4} 8`);
  }
  c.fillStyle = k;
  c.beginPath();
  c.ellipse(0, -6, 16, 7.5, 0, 0, TAU);
  c.fill();
  const headY = stopped ? -17 - Math.sin(s * 3) : -14;
  fillEllipse(c, k, 15, headY, 8, 7.4);
  fillPath(c, k, `M8 ${headY - 3}L9 ${headY - 13}L15 ${headY - 6}zM15 ${headY - 6}L21 ${headY - 13}L22 ${headY - 3}z`);
  if (stopped && s > 3.3) {
    strokePath(c, "#ffd033", 1.3, `M10 ${headY - 1}q2-2 4 0M17 ${headY - 1}q2-2 4 0`);
  } else {
    fillEllipse(c, "#ffd033", 12.5, headY - 1, 1.7, 2);
    fillEllipse(c, "#ffd033", 19, headY - 1, 1.7, 2);
    fillEllipse(c, "#1d1926", 13, headY - 1, 0.7, 1.6);
    fillEllipse(c, "#1d1926", 19.5, headY - 1, 0.7, 1.6);
  }
  fillEllipse(c, "#ff9aa8", 15.8, headY + 2, 1.1, 0.8);
  c.restore();
}

export function drawEnvironment(
  c: CanvasRenderingContext2D,
  state: FaceState,
  dayPeriod: TimeOfDay,
  t: number,
  halfW: number,
  p: Pose,
  S: Overlay,
): void {
  if (S.fireworks !== undefined) {
    for (const [T, x, y, color] of FIREWORKS) {
      const q = S.fireworks - T;
      if (q < -0.25 || q > 1.5) continue;
      if (q < 0) {
        strokePath(c, color, 1.6, `M${x} ${y + -q * 220}V${y + -q * 220 + 9}`);
        continue;
      }
      const R = 30 * (1 - Math.exp(-q * 4));
      c.globalAlpha = clamp(1.5 - q, 0, 1);
      for (let i = 0; i < 14; i++) {
        const a = (i * TAU) / 14;
        const X = x + Math.cos(a) * R;
        const V = y + Math.sin(a) * R + q * q * 9;
        strokePath(
          c,
          color,
          2.2,
          `M${X} ${V}L${x + Math.cos(a) * R * 0.72} ${y + Math.sin(a) * R * 0.72 + q * q * 7}`,
        );
        if (i % 2) fillEllipse(c, "#fff", X, V, 1.2);
      }
      c.globalAlpha = 1;
    }
    return;
  }

  if (state === "waiting") {
    if ((S.disco ?? 0) > 0.02) {
      const q = S.disco ?? 0;
      const y = -50 + 12 * q;
      for (let i = 0; i < 9; i++) {
        const a = t * 0.7 + (i * TAU) / 9;
        const X = Math.cos(a) * halfW * 0.95;
        const V = 20 + Math.sin(a * 1.7 + i) * 26;
        if (Math.abs(X) > 58) fillEllipse(c, `rgba(255,255,255,${0.3 * q})`, X, V, 6, 3.6);
      }
      strokePath(c, "rgba(29,25,38,.6)", 1, `M${-halfW + 20}-60V${y - 9}`);
      fillEllipse(c, OUTLINE, -halfW + 20, y, 11.5);
      fillEllipse(c, "#cfd6e6", -halfW + 20, y, 10);
      for (let i = -2; i < 3; i++) {
        for (let j = -2; j < 3; j++) {
          if (i * i + j * j < 6) {
            c.fillStyle = (i + j + Math.floor(t * 5)) % 3 ? "#aab4cc" : "#fff";
            c.fillRect(-halfW + 20 + i * 3.8 - 1.6, y + j * 3.8 - 1.6, 3.2, 3.2);
          }
        }
      }
    }
    if (S.ground) return;
    if (dayPeriod === "morning") {
      const x = -halfW + 8;
      const y = -46;
      for (let i = 0; i < 9; i++) {
        const a = t * 0.05 + (i * TAU) / 18 - 0.2;
        c.fillStyle = "rgba(255,255,255,.2)";
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.cos(a - 0.07) * 74, y + Math.sin(a - 0.07) * 74);
        c.lineTo(x + Math.cos(a + 0.07) * 74, y + Math.sin(a + 0.07) * 74);
        c.fill();
      }
      fillEllipse(c, "rgba(255,208,51,.35)", x, y, 33);
      fillEllipse(c, "#ffd45c", x, y, 24);
    } else if (dayPeriod === "day") {
      const k = Math.sin(t * 0.06) * 4;
      c.fillStyle = "rgba(255,255,255,.3)";
      for (const [x, w] of [
        [-halfW + 4, 15],
        [-halfW + 23, 15],
      ] as const) {
        c.beginPath();
        c.moveTo(x + k, -50);
        c.lineTo(x + w + k, -50);
        c.lineTo(x + w - 34 + k, 50);
        c.lineTo(x - 34 + k, 50);
        c.fill();
      }
    } else if (dayPeriod === "evening") {
      const g = c.createLinearGradient(0, 8, 0, 50);
      g.addColorStop(0, "rgba(240,110,60,0)");
      g.addColorStop(1, "rgba(240,110,60,.32)");
      c.fillStyle = g;
      c.fillRect(-halfW, 8, halfW * 2, 42);
      fillEllipse(c, "rgba(255,140,70,.3)", halfW - 14, 44, 30);
      fillEllipse(c, "#ff9a4d", halfW - 14, 44, 20);
    } else {
      const x = -halfW + 21;
      fillRoundedRect(c, "#6b6fa6", x - 16, -46, 32, 38, 4);
      fillRoundedRect(c, "#262b52", x - 13, -43, 26, 32, 2);
      fillEllipse(c, "#f6e6c8", x + 4, -33, 5.4);
      fillEllipse(c, "#262b52", x + 6.4, -34.4, 4.6);
      for (const [a, b] of [
        [-8, -37],
        [-4, -20],
        [8, -18],
        [-9, -26],
      ] as const) {
        c.fillStyle = `rgba(246,230,200,${0.5 + 0.5 * Math.sin(t * 1.4 + a)})`;
        drawStar(c, x + a, b, 1.8, 0);
      }
      strokePath(c, "#6b6fa6", 2.4, `M${x}-43V-11M${x - 13}-27H${x + 13}`);
      const g = c.createRadialGradient(halfW - 10, 46, 4, halfW - 10, 46, 52);
      g.addColorStop(0, "rgba(255,214,130,.5)");
      g.addColorStop(1, "rgba(255,214,130,0)");
      c.fillStyle = g;
      c.fillRect(halfW - 62, -6, 62, 56);
    }
  }

  if (state === "searching" || state === "found") {
    const k = -p.headX * 7;
    c.fillStyle = "rgba(29,25,38,.13)";
    c.beginPath();
    c.roundRect(-halfW - 8 + k, 20, 36, 34, 8);
    c.roundRect(-halfW + 18 + k, 26, 12, 28, 5);
    c.roundRect(halfW - 30 + k, -26, 34, 4, 2);
    c.roundRect(halfW - 30 + k, -4, 34, 4, 2);
    c.fill();
    for (const [x, w, h] of [
      [-27, 5, 12],
      [-21, 4, 14],
      [-16, 6, 10],
      [-26, 8, 7],
      [-14, 5, 13],
    ] as const) {
      c.beginPath();
      c.roundRect(halfW + x + k, (x > -24 && x !== -26 ? -26 : -4) - h, w, h, 1);
      c.fill();
    }
  }
}

export function drawForegroundProps(c: CanvasRenderingContext2D, state: DrawContextState): void {
  const { pose, t, item, overlay } = state;

  if (pose.puff > 0.02) {
    c.save();
    c.translate(72, -17);
    c.scale(pose.puff, pose.puff);
    c.fillStyle = "#fff";
    const q = overlay.thoughtItemVis || 0;
    c.beginPath();
    for (const [x, y, r] of [
      [-9, 2, 12],
      [9, 3, 12.5],
      [0, -7, 13],
      [1, 8, 12],
    ] as const) {
      c.moveTo(x + r, y);
      c.arc(x, y, r, 0, TAU);
    }
    c.fill();
    fillEllipse(c, "#fff", -21, 20, 3.6);
    fillEllipse(c, "#fff", -28, 27, 2.1);
    if (q < 1) {
      for (let i = 0; i < 3; i++) {
        fillEllipse(c, rgba(DARK_INK, 1 - q), -8 + i * 8, 1 - Math.max(0, Math.sin(t * 4 - i * 0.8)) * 4, 2.4);
      }
    }
    if (q > 0) drawItem(c, overlay.thoughtItem || item, 0, 0, 1.05 * q);
    c.restore();
  }

  if ((overlay.stars ?? 0) > 0) {
    for (let i = 0; i < 5; i++) {
      const a = t * 3.4 + (i * TAU) / 5;
      c.fillStyle = `rgba(255,208,51,${overlay.stars})`;
      drawStar(c, pose.headX * 14 + Math.cos(a) * 50, -39 + Math.sin(a) * 6, 4.6 + Math.sin(a) * 1.4, t * 2 + i);
    }
  }

  if (overlay.sceneItem) {
    const e = overlay.sceneItem;
    const drawProp = () => {
      c.save();
      c.translate(e.x, e.y);
      c.rotate(e.rot);
      drawItem(c, e.item, 0, 0, e.scale);
      c.restore();
    };
    if (e.grip) {
      const [wide, bottom] = GRIP_SIZE[e.item];
      const grip = { x: e.x, y: e.y, rot: e.rot, scale: e.scale, wide, bottom };
      drawGripHand(c, grip, false);
      drawProp();
      drawGripHand(c, grip, true);
    } else {
      drawProp();
    }
  }

  if (overlay.duster) {
    c.save();
    c.translate(overlay.duster.x, overlay.duster.y);
    c.rotate(overlay.duster.rot);
    strokePath(c, OUTLINE, 7, "M0 8V70");
    strokePath(c, "#a8683a", 4, "M0 8V70");
    const puffs: readonly (readonly [number, number, number])[] = [
      [-8, 2, 8],
      [8, 2, 8],
      [-6, -9, 8],
      [6, -9, 8],
      [0, -15, 7],
      [0, -3, 10],
    ];
    for (const [x, y, q] of puffs) fillEllipse(c, OUTLINE, x, y, q + 1.6);
    for (const [x, y, q] of puffs) fillEllipse(c, "#ffb0c4", x, y, q);
    c.restore();
  }

  if ((overlay.juggle ?? 0) > 0.02) {
    const juggleItems: readonly DrawItemId[] = ["apple", "orange", "ball"];
    const juggleT = overlay.juggleT ?? 0;
    const juggleScale = overlay.juggle ?? 0;
    juggleItems.forEach((itemId, i) => {
      const u = (juggleT / 1.5 + i / 3) % 1;
      const k = u < 0.5 ? u * 2 : u * 2 - 1;
      const x = (u < 0.5 ? -1 : 1) * (-42 + 84 * k);
      c.save();
      c.translate(x, 28 - 4 * 66 * k * (1 - k));
      c.rotate(juggleT * 5 + i);
      drawItem(c, itemId, 0, 0, 0.95 * juggleScale);
      c.restore();
    });
  }

  if (overlay.openBook && overlay.openBook.q > 0) {
    const { q, flip } = overlay.openBook;
    c.save();
    c.translate(0, lerp(95, 44, q));
    const d = "M0-13C-10-19-28-18-36-14V14C-28 10-10 9 0 15C10 9 28 10 36 14V-14C28-18 10-19 0-13z";
    strokePath(c, OUTLINE, 7, d);
    strokePath(c, "#8a5bd6", 4, d);
    fillPath(c, "#fff6e2", d);
    strokePath(c, "#d8ccb2", 1.4, "M0-13V15");
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        strokePath(
          c,
          "#b9b0c9",
          1.5,
          `M${s * 7} ${-7 + i * 5}Q${s * 18} ${-11 + i * 5} ${s * (i === 3 ? 20 : 29)} ${-9 + i * 5}`,
        );
      }
    }
    if (flip > 0) {
      const x = 36 * Math.cos(flip * Math.PI);
      const e = `M0-13Q${x * 0.5} ${-20 - 10 * Math.sin(flip * Math.PI)} ${x} ${-14 - 9 * Math.sin(flip * Math.PI)}V${14 - 9 * Math.sin(flip * Math.PI)}Q${x * 0.5} ${8 - 6 * Math.sin(flip * Math.PI)} 0 15z`;
      strokePath(c, OUTLINE, 1.6, e);
      fillPath(c, "#fffdf5", e);
    }
    c.restore();
  }

  if (overlay.snowflake) {
    c.save();
    c.translate(overlay.snowflake.x, overlay.snowflake.y);
    c.rotate(overlay.snowflake.rot);
    for (let i = 0; i < 3; i++) {
      c.rotate(Math.PI / 3);
      strokePath(c, "#8fc4e8", 4, "M0-8V8");
      strokePath(c, "#fff", 2.2, "M0-8V8M-2.6-7L0-4.6L2.6-7M-2.6 7L0 4.6L2.6 7");
    }
    c.restore();
  }

  if ((overlay.rain ?? 0) > 0.02) {
    const rain = overlay.rain ?? 0;
    const rainT = overlay.rainT ?? 0;
    for (let i = 0; i < 7; i++) {
      const { x, y } = dropPosition(i, rainT);
      strokePath(c, `rgba(120,185,230,${0.3 * rain})`, 3.4, `M${x} ${Math.max(-54, y - 34)}Q${x + 1.6} ${y - 14} ${x} ${y}`);
      fillEllipse(c, `rgba(95,165,220,${0.8 * rain})`, x, y, 3.6, 4.8);
      fillEllipse(c, `rgba(255,255,255,${0.9 * rain})`, x - 1.1, y - 1.6, 1.1, 1.5);
    }
  }

  for (const K of [overlay.butterfly2, overlay.butterfly]) {
    if (!K) continue;
    const { x, y, landed } = K;
    const f = landed ? 0.55 + 0.45 * Math.sin(t * 3.4) : Math.abs(Math.sin(t * 15)) * 0.85 + 0.15;
    c.save();
    c.translate(x, y);
    c.rotate(landed ? 0 : 0.25 * Math.sin(t * 2));
    for (const s of [-1, 1]) {
      c.save();
      c.scale(s * f, 1);
      for (const [r, k] of [
        [OUTLINE, 1.6],
        [K.color || "#8a5bd6", 0],
      ] as const) {
        fillEllipse(c, r, 8, -5, 7.4 + k, 6.4 + k);
        fillEllipse(c, r, 6.4, 5, 5.2 + k, 4.6 + k);
      }
      fillEllipse(c, "#ffd033", 9, -5, 2.8);
      fillEllipse(c, "#ff9ac0", 7, 5, 1.9);
      c.restore();
    }
    strokePath(c, OUTLINE, 2.8, "M0-6V7");
    strokePath(c, OUTLINE, 1.1, "M0-6Q-2-10-4.4-11M0-6Q2-10 4.4-11");
    c.restore();
  }

  if (overlay.cat) {
    for (let i = overlay.cat.kitten || 0; i > 0; i--) {
      c.save();
      c.translate(overlay.cat.x - 16 - i * 17, overlay.cat.y + 4);
      c.scale(0.5, 0.5);
      drawCat(c, { ...overlay.cat, x: 0, y: 0, s: overlay.cat.s + i * 0.4 });
      c.restore();
    }
    drawCat(c, overlay.cat);
  }

  for (const hand of overlay.hands || []) drawHand(c, hand);

  if (overlay.handkerchief && overlay.handkerchief.q > 0.05) {
    const { x, y, w } = overlay.handkerchief;
    const a = Math.sin(w * 7.85);
    const b = Math.sin(w * 7.85 - 1);
    const d = `M${x - 2} ${y}Q${x + 10 + a * 6} ${y - 14} ${x + 22 + a * 9} ${y - 10 + b * 7}L${x + 26 + b * 8} ${y + 8 + b * 8}Q${x + 14 + a * 4} ${y + 3} ${x + 7} ${y + 14 + a * 4}z`;
    strokePath(c, OUTLINE, 4, d);
    fillPath(c, "#e23b3b", d);
    strokePath(c, "#fff", 1.4, `M${x + 9 + a * 3} ${y - 3}L${x + 20 + b * 6} ${y - 2 + b * 5}`);
  }

  if ((overlay.heartVis ?? 0) > 0.02) {
    const b = (overlay.heartVis ?? 0) * (1 + 0.09 * Math.sin(t * 7));
    c.fillStyle = "#e83052";
    drawHeart(c, overlay.heartX || 0, (overlay.heartY || 0) + 1, 9.5 * b);
    fillEllipse(c, "rgba(255,255,255,.7)", (overlay.heartX || 0) - 4 * b, (overlay.heartY || 0) - 4 * b, 1.8 * b, 1.4 * b);
  }

  if (overlay.fly) {
    const { landed } = overlay.fly;
    const f = landed ? 0.5 : Math.sin(t * 90) * 0.6;
    c.save();
    c.translate(overlay.fly.x, overlay.fly.y);
    c.scale(overlay.fly.fancy ? 2 : 1.6, overlay.fly.fancy ? 2 : 1.6);
    c.fillStyle = "#cfe6f5";
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(s * 2.6, -2.4, 3.4, 1.9, s * (-0.5 + f), 0, TAU);
      c.fill();
    }
    fillEllipse(c, "#1d1926", 0, 0, 2.2, 2.7);
    fillEllipse(c, "#e23b3b", -1, -1.9, 0.8);
    fillEllipse(c, "#e23b3b", 1, -1.9, 0.8);
    if (overlay.fly.fancy) {
      fillPath(c, OUTLINE, "M-2.6-2.6L.4-9.4L3-2.6z");
      fillPath(c, "#ffd033", "M-1.7-3.1L.4-7.8L2.1-3.1z");
      fillEllipse(c, "#e23b3b", 0.4, -8.8, 1);
    }
    c.restore();
  }
}
