import { Vector3, type Group, type PerspectiveCamera } from "three";

import type { SceneElements, Stop } from "./contract";
import type { Say } from "./drawing";
import { clamp } from "./math";
import type { DetailLabel } from "./parts";
import type { CameraRig } from "./rig";

/** A label only shows when its side of the model faces the camera this much. */
const FACING = 0.45;
/** Labels that already show stay a little longer, so two never flicker. */
const STAY = 0.14;

interface Box {
  element: HTMLElement;
  title: HTMLElement;
  text: HTMLElement;
  line: SVGPathElement;
  dot: SVGCircleElement;
  label: DetailLabel | undefined;
  width: number;
  height: number;
}

interface Candidate {
  label: DetailLabel;
  facing: number;
  x: number;
  y: number;
}

const svg = <K extends keyof SVGElementTagNameMap>(name: K) =>
  document.createElementNS("http://www.w3.org/2000/svg", name);

/** Up to two names next to the model, each with a line to its detail. */
export class Labels {
  private readonly boxes: Box[];
  private readonly hint: HTMLElement;
  private readonly labels: readonly (readonly DetailLabel[])[];
  private readonly say: Say;
  private shown: DetailLabel[] = [];
  private readonly point = new Vector3();
  private readonly normal = new Vector3();
  private readonly toCamera = new Vector3();

  constructor(elements: SceneElements, labels: readonly (readonly DetailLabel[])[], say: Say) {
    this.labels = labels;
    this.say = say;
    this.hint = elements.hint;
    this.boxes = elements.labels.map((element) => {
      const title = element.querySelector("b");
      const text = element.querySelector("span");
      if (!title || !text) throw new Error("A label needs a title and a text");
      const line = svg("path");
      const dot = svg("circle");
      dot.setAttribute("r", "4.5");
      line.style.display = dot.style.display = "none";
      elements.lines.append(line, dot);
      return { element, title, text, line, dot, label: undefined, width: 0, height: 0 };
    });
  }

  /** Writes the texts again, for example in another language. */
  forget() {
    for (const box of this.boxes) box.label = undefined;
  }

  dispose() {
    for (const { line, dot } of this.boxes) {
      line.remove();
      dot.remove();
    }
  }

  private find(stop: Stop, model: Group, camera: PerspectiveCamera, rig: CameraRig, turned: boolean) {
    const found: Candidate[] = [];
    for (const label of this.labels[stop] ?? []) {
      if (!turned && !label.first) continue;
      const point = this.point.copy(label.position).applyMatrix4(model.matrixWorld);
      this.normal.copy(label.normal).transformDirection(model.matrixWorld);
      const facing = this.normal.dot(this.toCamera.copy(camera.position).sub(point).normalize());
      if (facing < FACING) continue;
      point.project(camera);
      found.push({
        label,
        facing: facing + (this.shown.includes(label) ? STAY : 0),
        x: ((point.x + 1) / 2) * rig.width,
        y: ((1 - point.y) / 2) * rig.height,
      });
    }
    found.sort((a, b) => b.facing - a.facing);
    return found.slice(0, 2).sort((a, b) => a.y - b.y);
  }

  /** `resting`: the model stands still at `stop` and no close view is open. */
  update(stop: Stop, model: Group, rig: CameraRig, resting: boolean, turned: boolean) {
    this.hint.classList.toggle("on", resting && !turned && stop === 0);
    const found = resting && (turned || stop > 0) ? this.find(stop, model, rig.camera, rig, turned) : [];
    this.shown = found.map(({ label }) => label);
    const [first, second] = found;
    // A single label goes to the side of the model where its detail is.
    const upper = first && !second && first.y >= rig.height * (rig.wide ? 0.49 : 0.34) ? undefined : first;
    const lower = second ?? (upper ? undefined : first);
    for (const [i, box] of this.boxes.entries()) this.place(box, i === 0 ? upper : lower, i === 1, rig);
  }

  private place(box: Box, found: Candidate | undefined, below: boolean, { width, height, wide }: CameraRig) {
    box.element.classList.toggle("on", found !== undefined);
    box.line.style.display = box.dot.style.display = found ? "" : "none";
    if (!found) return;
    if (box.label !== found.label) {
      box.label = found.label;
      box.title.textContent = this.say(found.label.title);
      box.text.textContent = this.say(found.label.text);
      box.width = box.element.offsetWidth;
      box.height = box.element.offsetHeight;
    }
    const left = wide ? width * 0.5 + 10 : 16;
    const right = width - (wide ? 40 : 16);
    const x = clamp(found.x - box.width / 2, left, right - box.width);
    const y = below ? (wide ? height * 0.93 : height * 0.6 + 14) - box.height : wide ? height * 0.1 : 64;
    box.element.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    const fromX = clamp(found.x, x + 8, x + box.width - 8).toFixed(1);
    const fromY = (below ? y - 3 : y + box.height + 3).toFixed(1);
    const toX = found.x.toFixed(1);
    const toY = found.y.toFixed(1);
    box.line.setAttribute("d", `M${fromX} ${fromY}L${toX} ${toY}`);
    box.dot.setAttribute("cx", toX);
    box.dot.setAttribute("cy", toY);
  }
}
