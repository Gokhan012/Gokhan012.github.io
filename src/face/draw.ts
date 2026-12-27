import { drawItem } from "./items";
import {
  clamp,
  drawHeart,
  drawStar,
  fillEllipse,
  fillPath,
  fillRoundedRect,
  rgba,
  strokePath,
  TAU,
} from "./math";
import { EYE_GRADIENT, eyebrowLimit, OUTLINE } from "./poses";
import { drawCounterEye, drawEnvironment, drawForegroundProps, drawHeadphones } from "./props";
import type { DrawContextState } from "./types";

export function drawFrame(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: DrawContextState,
): void {
  const { p, zemin, murekkep, t, kirp, parca, esya, S, gozTur, ad, sal, zip, vakit, sarsinti } =
    state;
  const u = h / 100;
  const Z = rgba(zemin);
  const M = rgba(murekkep);

  c.fillStyle = Z;
  c.fillRect(0, 0, w, h);
  c.save();
  c.translate(w / 2, h / 2);
  c.scale(u, u);
  if (sarsinti) c.translate(sarsinti[0], sarsinti[1]);
  c.lineCap = c.lineJoin = "round";

  const halfW = w / u / 2;
  drawEnvironment(c, ad, vakit, t, halfW, p, S);

  if (ad === "searching") {
    const a = Math.sin(t * 0.9) * 0.8;
    c.fillStyle = "rgba(255,255,255,.13)";
    c.beginPath();
    c.moveTo(0, 70);
    c.lineTo(Math.sin(a - 0.24) * 190, 70 - Math.cos(a - 0.24) * 190);
    c.lineTo(Math.sin(a + 0.24) * 190, 70 - Math.cos(a + 0.24) * 190);
    c.fill();
  }

  if (ad === "sleeping") {
    fillEllipse(c, "#f6e6c8", -84, -32, 8);
    fillEllipse(c, Z, -80, -34, 7.4);
    for (let i = 0; i < 16; i++) {
      const x = ((i * 67.3) % 210) - 105;
      const y = ((i * 29.7) % 34) - 47;
      const q = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.8 + i * 1.7));
      c.fillStyle = `rgba(246,230,200,${q * 0.8})`;
      drawStar(c, x, y, 1.1 + (i % 3) * 0.6, i);
    }
  }

  c.save();
  c.translate(p.bx * 14, p.by * 8 + Math.sin(t * 1.7) * 0.7);
  c.rotate(p.egim);
  c.translate(0, 40);
  c.scale(p.boyut * (2 - p.esne), p.boyut * p.esne);
  c.translate(0, -40);

  const ox = p.gx * 11;
  const oy = p.gy * 8;
  const browMax = eyebrowLimit(p, 33);
  const gd = clamp(p.gozD, 0, 1.15);

  for (const s of [-1, 1] as const) {
    const don = clamp(p.gx * 0.55 + p.bx * 0.35, -1.2, 1.2);
    const k = 1 + s * p.gx * 0.03;
    const uz = 1 - 0.17 * Math.max(0, s * don);
    const kr = kirp[s < 0 ? 0 : 1];
    const sas = -s * p.sasi * 7;
    const me = s > 0 ? 1 + 0.16 * p.mercek : 1;
    const nk = Math.max(0.001, 1 - clamp(gd, 0, 1));
    const cx = s * 33 * (1 - 0.05 * Math.abs(don)) + ox;
    const cy = -7 + oy;
    const rx = 16.5 * uz * p.en * k * (1 + kr * 0.12) * me * nk;
    const ry = Math.max(1.6 * nk, 22 * p.boy * k * (1 - kr) * me * nk);

    c.fillStyle = M;
    c.beginPath();
    c.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    c.fill();

    const light =
      clamp(1 - Math.max(p.mutlu, p.uyku) * 1.6, 0, 1) *
      clamp(1 - kr * 2.2, 0, 1) *
      clamp(p.boy * 2 - 0.6, 0, 1);
    const b = clamp(p.parilti, 0.3, 1.6);

    if (light > 0.02) {
      c.save();
      c.clip();
      c.globalAlpha = light;
      const ix = cx + p.gx * 3 + sas;
      const g = c.createRadialGradient(ix, cy + ry * 0.55, 1, ix, cy + ry * 0.45, ry * 0.95);
      g.addColorStop(0, EYE_GRADIENT[0]);
      g.addColorStop(0.55, EYE_GRADIENT[1]);
      g.addColorStop(1, `${EYE_GRADIENT[1]}00`);
      c.fillStyle = g;
      c.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);

      if (p.yansi > 0.02) drawItem(c, esya, cx + p.gx * 2 + 1, cy + ry * 0.2, 0.84 * p.yansi);

      c.fillStyle = vakit === "evening" ? "#ffe9cf" : vakit === "night" ? "#e8edff" : "#fff";
      c.beginPath();
      c.ellipse(
        cx - rx * 0.34 - p.gx * 2.4 + sas,
        cy - ry * 0.42 - p.gy * 2,
        rx * 0.29 * b,
        ry * 0.25 * b,
        -0.3,
        0,
        TAU,
      );
      c.fill();
      c.globalAlpha = light * 0.8;
      c.beginPath();
      c.arc(cx + rx * 0.38 - p.gx * 2 + sas, cy + ry * 0.5 - p.gy * 2, rx * 0.12 * b * b, 0, TAU);
      c.fill();
      if (b > 1.12) drawStar(c, cx + rx * 0.42 + sas, cy - ry * 0.3, rx * (b - 1.02) * 0.95, t * 0.6);
      c.restore();
    }

    c.save();
    c.beginPath();
    c.ellipse(cx, cy, rx + 1.1, ry + 1.1, 0, 0, TAU);
    c.clip();
    c.fillStyle = Z;
    const ry0 = 22 * p.boy * k * me;
    if (p.mutlu > 0.01) {
      const top = cy + ry0 * 1.08 - p.mutlu * (ry0 * 2.08 - 6.5);
      c.beginPath();
      c.ellipse(cx, top + ry0 * 1.15, rx * 1.4, ry0 * 1.15, 0, 0, TAU);
      c.fill();
    }
    if (p.uyku > 0.01) {
      const bot = cy - ry0 * 1.08 + p.uyku * (ry0 * 2.08 - 5);
      c.beginPath();
      c.ellipse(cx, bot - ry0 * 1.15, rx * 1.4, ry0 * 1.15, 0, 0, TAU);
      c.fill();
    }
    const kap = p.kapak + (s > 0 ? p.kapakR : 0);
    if (kap > 0.01) {
      const y = cy - ry0 + kap * 2 * ry0;
      const d = rx * 1.25;
      const e = -s * p.aci * d;
      c.beginPath();
      c.moveTo(cx - d, cy - ry0 * 1.3);
      c.lineTo(cx + d, cy - ry0 * 1.3);
      c.lineTo(cx + d, y + e);
      c.quadraticCurveTo(cx, y - 1.5, cx - d, y - e);
      c.closePath();
      c.fill();
    }
    c.restore();

    if (kap > 0.92) {
      c.save();
      c.globalAlpha = clamp((kap - 0.92) * 8, 0, 1);
      strokePath(c, M, 3.6, `M${cx - 13} ${cy + 3}Q${cx} ${cy - 9} ${cx + 13} ${cy + 3}`);
      c.restore();
    }
    if (gd > 0.02 && gozTur === "sayac") {
      c.save();
      c.translate(cx, cy);
      c.scale(gd, gd);
      drawCounterEye(c, s, S, M);
      c.restore();
    }
    if (s > 0 && p.mercek > 0.02) {
      c.save();
      c.globalAlpha = clamp(p.mercek, 0, 1);
      const R = 27;
      strokePath(c, M, 9, `M${cx + 19} ${cy + 20}L${cx + 34} ${cy + 37}`);
      strokePath(c, "#f47b2a", 5.4, `M${cx + 22} ${cy + 24}L${cx + 34} ${cy + 37}`);
      c.strokeStyle = M;
      c.lineWidth = 6;
      c.beginPath();
      c.arc(cx, cy, R, 0, TAU);
      c.stroke();
      c.strokeStyle = "#ffd9a0";
      c.lineWidth = 2.6;
      c.stroke();
      c.fillStyle = "rgba(255,255,255,.16)";
      c.fill();
      strokePath(c, "rgba(255,255,255,.75)", 2.6, `M${cx - 20} ${cy - 9}Q${cx - 16} ${cy - 18} ${cx - 7} ${cy - 21}`);
      c.restore();
    }
    if (p.kasG > 0.02) {
      const by = cy - Math.max(ry0, 12) - 5.5 - Math.min(p.kasY + (s > 0 ? p.kasFark : 0), browMax) + kap * 9;
      const a = s * p.kasA;
      c.save();
      c.globalAlpha = p.kasG;
      c.translate(cx + s * 1.5, by);
      c.rotate(-a);
      c.strokeStyle = M;
      c.lineWidth = 3.4;
      c.beginPath();
      c.moveTo(-8, 1.1);
      c.quadraticCurveTo(0, -2.4, 8, 1.1);
      c.stroke();
      c.restore();
    }
    if (p.yanak > 0.02) {
      const f = 1 + Math.max(0, p.yanak - 1) * 0.3;
      c.fillStyle = `rgba(255,92,92,${Math.min(0.62, 0.42 * p.yanak)})`;
      c.beginPath();
      c.ellipse(
        s * (55 - Math.max(0, s * don) * 4) + ox * 0.7,
        17 + oy * 0.8 + zip * 3,
        8 * f * (1 + Math.abs(zip) * 0.06) * (1 - 0.3 * Math.max(0, s * don)),
        4.8 * f,
        0,
        0,
        TAU,
      );
      c.fill();
    }
  }

  const ax = ox * 1.02;
  const ay = 25 + oy * 0.8;
  if (p.agizG > 0.02) {
    c.save();
    c.globalAlpha = clamp(p.agizG, 0, 1);
    c.translate(ax, ay);
    c.strokeStyle = c.fillStyle = M;
    c.lineWidth = 3;
    const e = Math.max(1, p.agizEn);
    const k = p.agizK;
    const a = Math.max(0, p.agizA);
    c.beginPath();
    c.moveTo(-e, 0);
    c.quadraticCurveTo(0, k * 2 - a * 0.35, e, 0);
    if (p.buk > 0.3 && a < 1) {
      const b = p.buk * 1.5;
      c.beginPath();
      for (let i = 0; i <= 24; i++) {
        const q = i / 12 - 1;
        c.lineTo(q * (e + 2), k * (1 - q * q) * 0.7 + Math.sin(q * 7 + t * 8) * b);
      }
      c.stroke();
    } else if (a > 0.4) {
      c.bezierCurveTo(e, k + a * 1.1, -e, k + a * 1.1, -e, 0);
      c.closePath();
      c.fill();
      c.stroke();
      c.clip();
      c.fillStyle = "#ff7a70";
      c.beginPath();
      c.ellipse(0, k * 0.8 + a * 1.05, e * 0.62, a * 0.55, 0, 0, TAU);
      c.fill();
      if (p.dis > 0.05 && a > 2.4) {
        c.fillStyle = "#fff";
        c.globalAlpha *= clamp(p.dis, 0, 1);
        c.beginPath();
        c.moveTo(-e, -2);
        c.lineTo(e, -2);
        c.lineTo(e, 1.6);
        c.quadraticCurveTo(0, k * 2 - a * 0.35 + a * 0.75, -e, 1.6);
        c.fill();
      }
    } else {
      c.stroke();
    }
    c.restore();
  }

  if (p.dil > 0.04) {
    const L = 8 * p.dil;
    const y = ay + p.agizK * 0.9 + Math.max(0, p.agizA) * 0.45;
    c.fillStyle = M;
    c.beginPath();
    c.roundRect(ax - 5.6, y - 1, 11.2, L + 3.2, [0, 0, 5.6, 5.6]);
    c.fill();
    c.fillStyle = "#ff7a70";
    c.beginPath();
    c.roundRect(ax - 4, y - 1, 8, L + 1.6, [0, 0, 4, 4]);
    c.fill();
    strokePath(c, "#d9534b", 1.1, `M${ax} ${y}V${y + L * 0.55}`);
  }
  if ((S.sakiz ?? 0) > 0.3) {
    const R = S.sakiz ?? 0;
    fillEllipse(c, OUTLINE, ax, ay + R * 0.5, R + 1.5);
    fillEllipse(c, "#ff8fb5", ax, ay + R * 0.5, R);
    fillEllipse(c, "rgba(255,255,255,.75)", ax - R * 0.38, ay + R * 0.1, R * 0.2, R * 0.28);
  }
  if ((S.yapis ?? 0) > 0.02) {
    c.globalAlpha = S.yapis ?? 0;
    const d = `M${ax - 19} ${ay - 3}q5-9 12-5q6-8 13-1q10-4 12 5q7 6-1 11q0 9-10 6q-6 7-13 0q-9 3-10-6q-7-4-3-10z`;
    strokePath(c, OUTLINE, 3, d);
    fillPath(c, "#ff8fb5", d);
    fillEllipse(c, "rgba(255,255,255,.7)", ax - 8, ay, 2.4, 1.6);
    c.globalAlpha = 1;
  }
  if (S.balonB) {
    c.fillStyle = "rgba(190,230,247,.75)";
    c.beginPath();
    c.arc(ax + 5 + S.balonB * 0.8, ay - 9, S.balonB, 0, TAU);
    c.fill();
    fillEllipse(c, "rgba(255,255,255,.9)", ax + 4 + S.balonB * 0.5, ay - 10 - S.balonB * 0.3, S.balonB * 0.18);
  }
  if (p.durbun > 0.02) {
    c.save();
    c.translate(ox * 0.6, -7 + (1 - p.durbun) * 70);
    fillRoundedRect(c, OUTLINE, -14, -7, 28, 14, 4);
    for (const s of [-1, 1]) {
      fillEllipse(c, OUTLINE, s * 33, 0, 26);
      fillEllipse(c, "#4a4560", s * 33, 0, 22.5);
      fillEllipse(c, "#8fd0f0", s * 33, 0, 18.5);
      fillEllipse(c, "#5aa6d6", s * 33 + p.gx * 5, p.gy * 5 + 3, 12);
      fillEllipse(c, OUTLINE, s * 33 + p.gx * 7, p.gy * 6 + 1, 7);
      fillEllipse(c, "rgba(255,255,255,.8)", s * 33 - 7, -8, 4.4, 3.2);
    }
    c.restore();
  }
  if (S.numara) {
    c.save();
    c.globalAlpha = S.numara;
    c.translate(0, (1 - S.numara) * -26);
    for (const s of [-1, 1]) {
      c.strokeStyle = OUTLINE;
      c.lineWidth = 2.6;
      c.beginPath();
      c.arc(s * 33 + ox, -5 + oy, 23, 0, TAU);
      c.stroke();
    }
    strokePath(c, OUTLINE, 2.6, `M${-10 + ox} ${-7 + oy}Q${ox} ${-11 + oy} ${10 + ox} ${-7 + oy}`);
    c.restore();
  }

  c.save();
  c.translate(ox * 0.4, oy * 0.2);
  if ((S.kulaklik ?? 0) > 0.02) {
    c.save();
    c.translate(0, zip * 2.4);
    c.rotate(-sal * 0.05);
    drawHeadphones(c, S.kulaklik ?? 0);
    c.restore();
  }
  c.restore();

  if (p.ter > 0.02) {
    const q = (t * 0.55) % 1;
    const y = -26 + q * 15;
    c.fillStyle = `rgba(255,255,255,${p.ter * 0.95 * (1 - q * q)})`;
    c.beginPath();
    c.moveTo(59, y - 7);
    c.bezierCurveTo(65, y + 1, 63, y + 5, 59, y + 5);
    c.bezierCurveTo(55, y + 5, 53, y + 1, 59, y - 7);
    c.fill();
  }
  c.restore();

  drawForegroundProps(c, state);

  for (const q of parca) {
    const a = clamp(q.o / 0.35, 0, 1);
    if (q.tur === "heart") {
      c.fillStyle = `rgba(232,48,82,${a})`;
      drawHeart(c, q.x, q.y, q.r);
    } else if (q.tur === "z") {
      c.fillStyle = rgba(murekkep, a);
      c.font = `800 ${q.r * 2.4}px "Baloo 2",sans-serif`;
      c.fillText("z", q.x, q.y);
    } else if (q.tur === "confetti") {
      c.save();
      c.globalAlpha = a;
      c.translate(q.x, q.y);
      c.rotate(q.d * 2);
      c.scale(1, Math.cos(q.d * 5));
      c.fillStyle = q.renk || "#fff";
      c.fillRect(-1.7, -1.2, 3.4, 2.4);
      c.restore();
    } else if (q.tur === "gum") {
      fillEllipse(c, `rgba(255,143,181,${a})`, q.x, q.y, q.r);
    } else if (q.tur === "puff") {
      c.fillStyle = `rgba(255,255,255,${a * 0.8})`;
      c.beginPath();
      c.arc(q.x, q.y, q.r * (2 - a), 0, TAU);
      c.arc(q.x - q.r, q.y + 1.5, q.r * 0.8 * (2 - a), 0, TAU);
      c.fill();
    } else if (q.tur === "note") {
      c.save();
      c.globalAlpha = a;
      c.translate(q.x, q.y);
      c.rotate(Math.sin(q.d * 2) * 0.2);
      fillEllipse(c, M, 0, 0, 2.6, 2);
      strokePath(c, M, 1.3, "M2-.4V-8.6q3 .6 3.4 3.6");
      c.restore();
    } else {
      c.fillStyle = `rgba(255,255,255,${a})`;
      drawStar(c, q.x, q.y, q.r, q.d);
    }
  }

  if (p.gece > 0.01) {
    c.fillStyle = `rgba(8,8,24,${0.62 * clamp(p.gece, 0, 1)})`;
    c.fillRect(-halfW, -50, halfW * 2, 100);
  }
  c.restore();
}
