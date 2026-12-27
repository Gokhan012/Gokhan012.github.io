import { Matrix4, Quaternion, Vector3 } from "three";

import { span } from "../math";
import { put } from "../pieces";
import { ASIDE, type World } from "../world";
import { robotOnWay } from "./robot-way";

const place = new Matrix4();
const move = new Matrix4();
const scale = new Vector3();
const position = new Vector3();
const turn = new Quaternion();

/** Robot to laptop: the robot backs out, the laptop slides onto the table and opens. */
export function driveOff(world: World, q: number) {
  const { decals, drive, models } = world;
  const away = span(q, 0.02, 0.6);
  const aside = 760 * span(q, 0.02, 0.42);
  world.hideAll();
  place.copy(robotOnWay(world, 2300 * away * (0.35 + 0.65 * away), 1 - span(q, 0, 0.25)));
  move.makeTranslation(ASIDE.x * aside, 0, ASIDE.z * aside);
  for (const piece of world.pieces[2]) {
    const { group } = piece;
    if (piece.stowaway) put(piece, place);
    else if ((group === "can" || group === "elma" || group === "bardak") && drive.items[group].state === "floor") {
      put(piece, move, aside < 750);
    }
  }

  // The two live plates already belong to the laptop, so the phone leaves as solid parts with its own screen.
  const { glass } = models[2];
  const { leavingFace } = decals;
  leavingFace.visible = true;
  turn.copy(glass.rotation);
  position.set(0, 0, 0.55).applyQuaternion(turn).add(glass.position);
  scale.set(glass.size[0] * 0.989, glass.size[1] * 0.989, 1);
  leavingFace.matrix.compose(position, turn, scale).premultiply(place);
  leavingFace.material.color.setScalar(1 - span(q, 0.3, 0.5));

  world.layLaptop({
    forward: 1250 * (1 - span(q, 0.1, 0.58)),
    open: span(q, 0.54, 0.82),
    aside: 760 * (1 - span(q, 0.36, 0.78)),
    lit: span(q, 0.66, 0.86),
  });
  decals.showScreen("laptop", span(q, 0.8, 0.95), world.glass);
}
