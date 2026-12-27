import { Box3, Matrix4, Raycaster, Vector2, Vector3, type Group } from "three";

import type { BoardAction } from "./contract";
import { rotation } from "./geometry";
import { DECK, SPEAKER } from "./models/laptop";
import type { Model } from "./parts";
import { poseOf } from "./pieces";
import type { LivePlate } from "./plates";
import type { CameraRig } from "./rig";

export interface ScreenPoint {
  /** 0-1 from the left and from the top. */
  x: number;
  y: number;
}

const SPEAKER_BOX = new Box3(new Vector3(-100, 6, -42), new Vector3(100, 84, 42));

/** Finds what lies under the finger. */
export class Aim {
  private readonly ray = new Raycaster();
  private readonly spot = new Vector2();
  private readonly inverse = new Matrix4();
  private readonly hit = new Vector3();
  private readonly identity = new Matrix4();
  private readonly speaker = new Matrix4().compose(SPEAKER.position, rotation(0, SPEAKER.turn), new Vector3(1, 1, 1));
  private readonly board: Matrix4;
  private readonly rig: CameraRig;
  private readonly group: Group;

  constructor(rig: CameraRig, group: Group, board: Model) {
    this.rig = rig;
    this.group = group;
    this.board = poseOf(board.frame);
  }

  /** The line from the camera through the finger, seen from an object that stands at `place` in the model. */
  private rayIn({ clientX, clientY }: MouseEvent, place: Matrix4) {
    const { width, height, camera } = this.rig;
    this.spot.set((clientX / width) * 2 - 1, 1 - ((clientY + scrollY) / height) * 2);
    this.ray.setFromCamera(this.spot, camera);
    return this.ray.ray.applyMatrix4(this.inverse.multiplyMatrices(this.group.matrixWorld, place).invert());
  }

  onSpeaker(event: MouseEvent) {
    return this.rayIn(event, this.speaker).intersectBox(SPEAKER_BOX, this.hit) !== null;
  }

  /** The left (-1) or right (1) half of the laptop's palm rest. */
  palmRest(event: MouseEvent): -1 | 0 | 1 {
    const { origin, direction } = this.rayIn(event, this.identity);
    if (origin.z < -40 || direction.y >= 0) return 0;
    const way = (DECK - origin.y) / direction.y;
    const x = origin.x + direction.x * way;
    const z = origin.z + direction.z * way;
    if (Math.abs(x) >= 184 || z <= 30 || z >= 158) return 0;
    return x < 0 ? -1 : 1;
  }

  /** The part of the board that does something. */
  boardPart(event: MouseEvent): BoardAction | undefined {
    const { origin, direction } = this.rayIn(event, this.board);
    if (direction.z >= 0) return undefined;
    const way = (3 - origin.z) / direction.z;
    const x = origin.x + direction.x * way;
    const y = origin.y + direction.y * way;
    if (Math.hypot(x + 27, y - 24) < 6.5) return "sifirla";
    if (Math.abs(x - 28) < 11 && Math.abs(y - 7.5) < 9) return "kilit";
    if (Math.abs(x - 14) < 20 && Math.abs(y + 11) < 7) return "program";
    return undefined;
  }

  onScreen(event: MouseEvent, glass: LivePlate): ScreenPoint | undefined {
    const { origin, direction } = this.rayIn(event, glass.mesh.matrix);
    if (direction.z >= 0) return undefined;
    const [width, height, depth] = glass.size;
    const way = (depth / 2 - origin.z) / direction.z;
    const x = (origin.x + direction.x * way) / width / 0.989 + 0.5;
    const y = 0.5 - (origin.y + direction.y * way) / height / 0.989;
    return x < 0 || x > 1 || y < 0 || y > 1 ? undefined : { x, y };
  }
}
