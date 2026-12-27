import type { PhoneAppId } from "../contract";
import { box, dot, gradient, type Draw } from "../drawing";

/** Draws an app icon into the square from 0 to `s`. CrewUp has its real icon, the others were drawn for this site. */
export function drawIcon(c: Draw, app: PhoneAppId, s: number, crewUpLogo: HTMLImageElement) {
  if (app === "crewup") {
    if (crewUpLogo.complete && crewUpLogo.naturalWidth) c.drawImage(crewUpLogo, 0, 0, s, s);
    else {
      c.fillStyle = "#00a8f0";
      c.fillRect(0, 0, s, s);
    }
  } else if (app === "kutu") drawBox(c, s);
  else drawRobot(c, s);
}

function drawBox(c: Draw, s: number) {
  c.fillStyle = gradient(c, 0, 0, s, s, "#0f6b5e", "#06423c");
  c.fillRect(0, 0, s, s);
  box(c, s * 0.2, s * 0.36, s * 0.6, s * 0.42, s * 0.06, "#f0c26a");
  box(c, s * 0.17, s * 0.25, s * 0.66, s * 0.16, s * 0.05, "#d9a648");
  box(c, s * 0.42, s * 0.5, s * 0.16, s * 0.15, s * 0.03, "#4a3410");
  c.strokeStyle = "#4a3410";
  c.lineWidth = s * 0.035;
  c.beginPath();
  c.arc(s / 2, s * 0.5, s * 0.052, Math.PI, 0);
  c.stroke();
}

function drawRobot(c: Draw, s: number) {
  c.fillStyle = gradient(c, 0, 0, s, s, "#2c62c9", "#173f8f");
  c.fillRect(0, 0, s, s);
  box(c, s * 0.12, s * 0.27, s * 0.76, s * 0.46, s * 0.13, "#e85f0c");
  box(c, s * 0.18, s * 0.33, s * 0.64, s * 0.34, s * 0.08, "#fbeccf");
  for (const side of [-1, 1]) {
    c.fillStyle = "#1d2f66";
    c.beginPath();
    c.ellipse(s / 2 + side * s * 0.14, s * 0.48, s * 0.055, s * 0.085, 0, 0, 7);
    c.fill();
    dot(c, s / 2 + side * s * 0.14 + s * 0.015, s * 0.45, s * 0.02, "#fff");
  }
  c.strokeStyle = "#1d2f66";
  c.lineWidth = s * 0.018;
  c.lineCap = "round";
  c.beginPath();
  c.arc(s / 2, s * 0.565, s * 0.045, 0.3, 2.84);
  c.stroke();
}
