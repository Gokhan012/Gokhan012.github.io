import { Matrix4, Quaternion, Vector3 } from "three";

import { CABLE_RING_INDICES, CABLE_RINGS } from "./geometry";
import { clamp } from "./math";
import { put, type Piece } from "./pieces";

const start = new Vector3();
const point = new Vector3();
const startWay = new Vector3();
const way = new Vector3();
const turn = new Quaternion();
const move = new Matrix4();
const back = new Matrix4();

function pullCable(piece: Piece, pull: number) {
  piece.mesh.geometry.setDrawRange(Math.floor(pull * CABLE_RINGS) * CABLE_RING_INDICES, 1e6);
  piece.mesh.visible = pull < 1;
  piece.mesh.matrix.copy(piece.home);
}

function pullPlug(piece: Piece, pull: number) {
  if (!piece.path) return;
  const at = Math.min(pull, 0.999);
  piece.path.getTangentAt(0, startWay);
  piece.path.getTangentAt(at, way);
  piece.path.getPointAt(0, start);
  piece.path.getPointAt(at, point);
  move
    .makeRotationFromQuaternion(turn.setFromUnitVectors(startWay, way))
    .setPosition(point)
    .multiply(back.makeTranslation(-start.x, -start.y, -start.z));
  put(piece, move, pull < 0.97);
}

/** Pulls the cables of the board out along their own way: 0 plugged in, 1 gone. */
export function pullCables(board: readonly Piece[], share: number) {
  const pull = Math.pow(clamp(share), 1.6);
  for (const piece of board) {
    if (piece.fixture === "cable") pullCable(piece, pull);
    else if (piece.fixture === "plug") pullPlug(piece, pull);
  }
}
