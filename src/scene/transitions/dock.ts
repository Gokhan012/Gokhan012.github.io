import { Color, Matrix4, Quaternion, Vector3 } from "three";

import { clamp, mix, PI, span } from "../math";
import { GLASS_LIFT } from "../models/phone";
import type { Surface } from "../materials";
import type { PlateSize } from "../parts";
import { cover } from "../plates";
import type { World } from "../world";
import { robotOnWay } from "./robot-way";

const ONE = new Vector3(1, 1, 1);
const place = new Matrix4();
const change = new Matrix4();
const glassPlace = new Matrix4();
const position = new Vector3();
const hover = new Vector3();
const lift = new Vector3();
const turn = new Quaternion();
const inverse = new Quaternion();
const size: PlateSize = [1, 1, 1, 0, 0];
const surface: Surface = { color: new Color(), metalness: 0, roughness: 0, clearcoat: 0 };

function mixSize(a: PlateSize, b: PlateSize, share: number) {
  for (let i = 0; i < 5; i++) size[i] = mix(a[i] ?? 0, b[i] ?? 0, share);
  return size;
}

/**
 * Phone to robot: the robot drives in, the phone leaves its stand, docks in the robot's face and wakes up.
 * `q` is 0 at the phone and 1 at the robot.
 */
export function dock(world: World, q: number) {
  const { models, body, glass, decals } = world;
  const phone = models[1];
  const robot = models[2];
  const flown = span(q, 0.05, 0.6);
  const docked = span(q, 0.72, 0.86);
  const stand = span(q, 0.08, 0.28);
  world.hideAll();
  robotOnWay(world, 2300 * Math.pow(1 - clamp((q - 0.05) / 0.69), 2.2), 0);

  hover.set(46, 26, 84).applyQuaternion(robot.frame.rotation).add(robot.frame.position);
  position.copy(phone.frame.position).lerp(hover, flown);
  position.y += Math.sin(PI * flown) * 46;
  position.lerp(robot.frame.position, docked);
  turn.copy(phone.frame.rotation).slerp(robot.frame.rotation, flown);
  place.compose(position, turn, ONE);

  const from = phone.frame.surface;
  const to = robot.frame.surface;
  surface.color.copy(from.color).lerp(to.color, docked);
  surface.metalness = mix(from.metalness, to.metalness, docked);
  surface.roughness = mix(from.roughness, to.roughness, docked);
  surface.clearcoat = mix(from.clearcoat, to.clearcoat, docked);
  body.set(place, mixSize(phone.frame.size, robot.frame.size, docked), 0, surface);

  // The glass keeps its place on the phone, which is a little different in the robot.
  lift
    .copy(robot.glass.position)
    .sub(robot.frame.position)
    .applyQuaternion(inverse.copy(robot.frame.rotation).invert());
  hover.set(0, 0, GLASS_LIFT).lerp(lift, docked);
  glassPlace.copy(place).multiply(change.makeTranslation(hover.x, hover.y, hover.z));
  glass.set(glassPlace, mixSize(phone.glass.size, robot.glass.size, docked), 0, phone.glass.surface);

  for (const piece of world.pieces[1]) {
    if (piece.assembly) continue;
    const { mesh } = piece;
    if (piece.fixture) {
      mesh.visible = stand < 1;
      change.makeScale(1 - 0.6 * stand, Math.max(0.001, 1 - stand), 1 - 0.6 * stand);
      mesh.matrix.multiplyMatrices(change, piece.home);
    } else {
      mesh.visible = docked < 0.98;
      if (mesh.visible) mesh.matrix.multiplyMatrices(place, piece.fromBody);
    }
  }
  cover(decals.phoneBack, body, docked < 0.98 ? 1 : 0, 0.96, 1.08);
  if (q < 0.5) decals.showScreen("phone", 1 - span(q, 0.3, 0.42), glass);
  else decals.showScreen("robot", span(q, 0.86, 0.97), glass);
}
