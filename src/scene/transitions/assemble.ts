import { Matrix4, Quaternion, Vector3 } from "three";

import { linear } from "../materials";
import { mix, PI, span } from "../math";
import { GLASS_LIFT, PHONE } from "../models/phone";
import type { PlateSize } from "../parts";
import type { Piece } from "../pieces";
import { cover, emptyFace } from "../plates";
import type { World } from "../world";

/** The open case, before the glass closes it. */
const TRAY = { color: linear("#33383d"), metalness: 0.55, roughness: 0.5, clearcoat: 0 };
/** In the case the board sits this far from the middle. */
const BOARD_X = 34;

const ONE = new Vector3(1, 1, 1);
const chipFace = emptyFace([35.6, 7.4, 3.4, 0.5, 0.45]);
const boardFace = emptyFace([84, 60, 1.6, 3.4, 0.25]);
const caseFace = emptyFace(PHONE);
const place = new Matrix4();
const glassPlace = new Matrix4();
const boardPlace = new Matrix4();
const change = new Matrix4();
const position = new Vector3();
const target = new Vector3();
const scale = new Vector3();
const turn = new Quaternion();

/**
 * Board to phone: the cables are pulled, the board stands up, the case opens behind it, battery and glass slide in
 * and the screen lights up. `q` is 0 at the board and 1 at the phone.
 */
export function assemble(world: World, q: number, wide: boolean) {
  const { models, body, glass, decals } = world;
  const board = models[0].frame;
  const phone = models[1].frame;
  const standing = span(q, 0.1, 0.45);
  const opened = span(q, 0.32, 0.54);
  const down = span(q, 0.86, 1);
  const closed = q > 0.88;
  world.hideAll();

  // The board rises and turns into the pose of the phone.
  turn.copy(board.rotation).slerp(phone.rotation, standing);
  target.set(14, 0, 0).applyQuaternion(phone.rotation).add(phone.position);
  position.copy(board.position).lerp(target, standing);
  position.y += Math.sin(PI * standing) * 7;
  position.lerp(phone.position, down);
  place.compose(position, turn, ONE);

  const length = mix(board.size[0], PHONE[0], opened);
  const width = mix(board.size[1], PHONE[1], opened);
  body.mesh.visible = opened > 0;
  if (closed) body.set(place, phone.size, 0, phone.surface);
  else if (opened > 0) {
    const tray: PlateSize = [length - 0.6, width - 0.6, 2.8, mix(3.4, 10.2, opened), 0.8];
    body.set(place, tray, -2.75, TRAY);
  }

  // The glass slides in from the side, lies flat and is pressed down.
  const far = wide ? 185 : 122;
  const slid = span(q, 0.62, 0.82);
  const pressed = span(q, 0.78, 0.88);
  glass.mesh.visible = slid > 0;
  if (slid > 0) {
    change.makeRotationX(-0.55 * (1 - slid)).setPosition(0, -far * (1 - slid), GLASS_LIFT + 20 * (1 - pressed));
    glass.set(glassPlace.multiplyMatrices(place, change), models[1].glass.size, 0, models[1].glass.surface);
  }

  // The board moves to the upper half and its high parts sink until they fit under the glass.
  const low = mix(1, 0.3, span(q, 0.42, 0.64));
  boardPlace
    .makeScale(1, 1, low)
    .setPosition(BOARD_X * opened, 0, -0.6 * opened)
    .premultiply(place);
  const feet = span(q, 0.08, 0.3);
  for (const piece of world.pieces[0]) placeBoardPiece(piece, !closed, opened > 0, feet);
  world.pullCables(q / 0.2);

  const battery = span(q, 0.46, 0.66);
  const batteryIn = span(q, 0.62, 0.72);
  const base = span(q, 0.1, 0.36);
  const stand = span(q, 0.34, 0.6);
  for (const piece of world.pieces[1]) {
    const { mesh } = piece;
    if (piece.fixture) {
      if (piece === world.standBase) {
        mesh.visible = base > 0;
        change.makeScale(mix(0.45, 1, base), 1, mix(0.45, 1, base));
      } else {
        mesh.visible = stand > 0;
        change.makeScale(1, Math.max(0.001, stand), 1);
      }
      mesh.matrix.multiplyMatrices(change, piece.home);
      continue;
    }
    if (piece.assembly === "battery") {
      mesh.visible = battery > 0 && !closed;
      change.makeTranslation(0, -far * (1 - battery), 15 * (1 - batteryIn));
    } else {
      const inside = piece.assembly === "ring" ? opened > 0 && !closed : opened > 0;
      mesh.visible = piece.closed || piece.depth < -4.4 ? closed : inside;
      change.makeScale(length / PHONE[0], width / PHONE[1], 1);
    }
    mesh.matrix.multiplyMatrices(place, change).multiply(piece.fromBody);
  }

  // Prints
  decals.battery.visible = battery > 0 && !closed;
  change.makeTranslation(-49, -far * (1 - battery), 2.68 + 15 * (1 - batteryIn)).scale(scale.set(58, 56, 1));
  decals.battery.matrix.multiplyMatrices(place, change);
  boardFace.quaternion.setFromRotationMatrix(place);
  boardFace.position.set(BOARD_X * opened, 0, -0.6 * opened).applyMatrix4(place);
  caseFace.quaternion.copy(boardFace.quaternion);
  caseFace.position.setFromMatrixPosition(place);
  cover(decals.boardFront, boardFace, closed ? 0 : 1, 1);
  cover(decals.chip, chipFace, closed ? 0 : 1, 0.97);
  cover(decals.boardBack, boardFace, opened > 0 ? 0 : 1, 1, 1.04);
  cover(decals.phoneBack, caseFace, closed ? 1 : 0, 0.96, 1.08);
  decals.showScreen("phone", span(q, 0.88, 0.985), glass, slid > 0);
}

function placeBoardPiece(piece: Piece, visible: boolean, covered: boolean, feet: number) {
  const { mesh, fixture } = piece;
  if (fixture === "cable" || fixture === "plug") return;
  if (fixture === "foot") {
    mesh.visible = feet < 1;
    change.makeScale(1, 1 - 0.75 * feet, 1).setPosition(-piece.part.position.x * 0.6 * feet, 0, 0);
    mesh.matrix.multiplyMatrices(change, piece.home);
    return;
  }
  // The case hides what is under the board.
  mesh.visible = visible && !(piece.depth < -1 && covered);
  if (mesh.visible) mesh.matrix.multiplyMatrices(boardPlace, piece.fromBody);
  if (piece.assembly === "chip") mesh.matrix.decompose(chipFace.position, chipFace.quaternion, scale);
}
