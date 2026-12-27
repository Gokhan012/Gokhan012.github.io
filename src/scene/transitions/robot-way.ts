import { Matrix4 } from "three";

import { clamp, ease } from "../math";
import { put } from "../pieces";
import type { World } from "../world";

const STEP = 40;
const TURN = -1.25;

const place = new Matrix4();
const move = new Matrix4();

const headingAt = (way: number) => TURN * ease(clamp(way / 1500));

/** Places the robot `way` millimetres before its place, on a curve from behind on the right; its wheels roll. */
export function robotOnWay(world: World, way: number, driven: number): Matrix4 {
  const { drive } = world;
  let x = 0;
  let z = 0;
  const steps = Math.ceil(way / STEP);
  const step = steps ? way / steps : 0;
  for (let i = 0; i < steps; i++) {
    const heading = headingAt((i + 0.5) * step);
    x -= Math.sin(heading) * step;
    z -= Math.cos(heading) * step;
  }
  drive.leaving(place, driven, x, z, headingAt(way));
  for (const piece of world.pieces[2]) {
    if (piece.stowaway) continue;
    const { group } = piece;
    if (group === "can" || group === "elma" || group === "bardak") {
      put(piece, drive.carried(move, group, place));
      continue;
    }
    if (group?.startsWith("w")) drive.wheel(move, Number(group[1]), -way).premultiply(place);
    else if (group) move.multiplyMatrices(place, drive.joints[group]);
    else move.copy(place);
    put(piece, move);
  }
  return place;
}
