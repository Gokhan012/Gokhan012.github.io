import { Vector3, type Quaternion } from "three";

import { sceneLabels } from "../../content/scene-labels";
import { cable, lathe, rotation, slab } from "../geometry";
import type { Finish, FinishName } from "../materials";
import { HALF_PI, PI } from "../math";
import { label, part, plate, type Model, type MovingGroup, type Part, type PlateSize } from "../parts";
import { cadCopies } from "./cad";
import type { ModelFile, ModelShape } from "./files";

/** The phone in the robot's face. */
export const FACE: PlateSize = [165.8, 76.7, 8.8, 9, 1.5];
export const FACE_GLASS: PlateSize = [161.6, 72.6, 0.9, 7.6, 0.3];

/** Colours of the CAD file and the finish they get here. */
const paint: Record<string, FinishName | Finish> = {
  f1ece1: "cream",
  f28a2e: "orange",
  "666b73": "grey",
  "5a5b5e": "rubber",
  b9bdc2: "alu",
  c9ccd1: "alu",
  "5c6067": "black",
  "4a4f57": "black",
  d6372c: "red",
  f2c230: ["#e8b41f", 0, 0.4, 0.3],
  "6fb7d6": "glass",
};

/** Shapes that belong to a joint of the arm or to a wheel, by their number in the CAD file. */
const jointOf: Record<number, MovingGroup> = { 18: "4", 34: "4", 19: "5", 54: "5", 21: "T", 23: "T", 26: "T", 24: "3" };

function groupOf(shape: ModelShape, copy: number): MovingGroup | undefined {
  if (shape.j) return shape.j as MovingGroup;
  if (shape.i === 9) return "21"[copy] as MovingGroup;
  if (shape.i === 10 || shape.i === 22) return `w${copy}` as MovingGroup;
  if (shape.i === 51) return "22331111"[copy] as MovingGroup;
  return jointOf[shape.i];
}

/** Gökhan's own robot from its CAD file, and three things it can fetch. Without the file only its plates and labels. */
export function buildRobot(file?: ModelFile): Model {
  const tilt = rotation(0.1745);
  const frame = new Vector3(0, 95.18, 189.26);
  const glass = new Vector3(0, 94.44, 193.44);
  const parts = file ? buildParts(file, tilt, frame) : [];
  const text = sceneLabels.robot;
  const at = (x: number, y: number, z: number) => new Vector3(x, y, z);
  return {
    frame: plate("frame", FACE, "dark", frame, tilt),
    glass: plate("glass", FACE_GLASS, "glass", glass, tilt),
    parts,
    labels: [
      label(at(0, 95, 196), at(0, -0.17, 1), text.face, true),
      label(at(0, 149, 210), at(0, 0.3, 1), text.distance),
      label(at(100, 216, 98), at(1, 0.2, 0), text.arm),
      label(at(158, 65, 108), at(1, 0, 0), text.wheel),
      label(at(106, 230, -88), at(1, 0.1, 0), text.handle),
      label(at(-158, 65, 108), at(-1, 0, 0), text.wheels),
      label(at(-106, 230, -88), at(-1, 0.1, 0), text.basket),
      label(at(-90, 264, 98), at(-1, 0.3, 0), text.foldingArm),
      label(at(0, 112, -204), at(0, 0, -1), text.stop),
      label(at(-36, 112, -191), at(-0.1, 0, -1), text.mainSwitch),
      label(at(36, 112, -189), at(0.1, 0, -1), text.charging),
    ],
  };
}

function buildParts(file: ModelFile, tilt: Quaternion, frame: Vector3): Part[] {
  const parts: Part[] = [
    part(slab(165.8, 76.7, 8.8, 9, 1.5, 16, 6), "dark", 0, 95.18, 189.26, tilt, { stowaway: true }),
    part(slab(161.6, 72.6, 0.9, 7.6, 0.3, 16, 4), "glass", 0, 94.44, 193.44, tilt, { stowaway: true }),
  ];
  // Right lip of the face frame, so the edge of the phone is covered
  const lip = new Vector3(82.9, 0, 5.9).applyQuaternion(tilt).add(frame);
  parts.push(part(slab(5.6, 54, 2.4, 1, 0.6, 5, 3), "orange", lip.x, lip.y, lip.z, tilt));

  for (const { shape, geometry, copy, position: p, rotation: turn, colour } of cadCopies(file)) {
    parts.push(part(geometry, paint[colour] ?? "grey", p.x, p.y, p.z, turn, { group: groupOf(shape, copy) }));
  }
  parts.push(...buildCan(), ...buildApple(), ...buildCup());
  return parts;
}

function buildCan(): Part[] {
  const at = [262, 0, 96] as const;
  const group = { group: "can" } as const;
  const wall = [
    [26, 1.5],
    [30, 4],
    [33, 10],
    [33, 98],
    [31, 105],
    [27, 110],
  ] as const;
  const lid = [
    [27, 110],
    [27.6, 112.4],
    [26.6, 113],
    [25.4, 111],
    [24.6, 109],
    [0, 109],
  ] as const;
  return [
    part(
      lathe(
        [
          [0, 60],
          [30, 60],
        ],
        24,
      ),
      "black",
      ...at,
      undefined,
      group,
    ),
    part(
      lathe(
        [
          [0, 12],
          [30, 12],
        ],
        24,
      ),
      "black",
      ...at,
      undefined,
      group,
    ),
    part(lathe(wall, 48), ["#b5170f", 0.55, 0.26, 0.8], ...at, undefined, group),
    part(
      lathe(
        [
          [24, 3],
          [26, 0.4],
          [27.5, 0.4],
          [27, 2],
        ],
        48,
      ),
      "steel",
      ...at,
      undefined,
      group,
    ),
    part(lathe(lid, 48), "steel", ...at, undefined, group),
    part(slab(15, 22, 0.9, 7, 0.3, 8, 2), "steel", 262, 109.8, 100, rotation(-HALF_PI), group),
    part(
      lathe(
        [
          [33.12, 50],
          [33.12, 66],
        ],
        48,
      ),
      ["#ece7de", 0.4, 0.3, 0.8],
      ...at,
      undefined,
      group,
    ),
  ];
}

function buildApple(): Part[] {
  const at = [262, 0, -24] as const;
  const group = { group: "elma" } as const;
  const profile: [number, number][] = [];
  for (let i = 0; i <= 22; i++) {
    const angle = -HALF_PI + (PI * i) / 22;
    const c = Math.cos(angle);
    const y = Math.sin(angle);
    const radius = 31.5 * Math.pow(Math.max(0, c), 0.72) * (1 + 0.07 * y);
    profile.push([Math.max(0, radius), 30 + 28 * y - 9 * Math.exp(-c * c * 9) * (y > 0 ? 1 : -0.55)]);
  }
  const stem = cable([new Vector3(0, 46, 0), new Vector3(1, 58, 0), new Vector3(5, 68, 2)], 1.3);
  return [
    part(lathe(profile, 44), ["#b3211c", 0.05, 0.3, 0.75], ...at, undefined, group),
    part(stem, ["#4a2f1a", 0, 0.8, 0], ...at, undefined, group),
    part(slab(20, 9, 0.8, 4.4, 0.3, 8, 2), ["#4f8a2c", 0, 0.5, 0.2], 273, 65, -22, rotation(-1.1, 0.3, 0.35), group),
    part(
      lathe(
        [
          [0, 14],
          [26, 14],
        ],
        20,
      ),
      "black",
      ...at,
      undefined,
      group,
    ),
  ];
}

function buildCup(): Part[] {
  const at = [262, 0, 236] as const;
  const group = { group: "bardak" } as const;
  const wall = [
    [0, 1],
    [25, 1],
    [27.5, 3],
    [31.5, 84],
    [32.4, 87],
    [31.6, 88.5],
    [29.8, 87],
    [26, 8],
    [0, 6],
  ] as const;
  return [
    part(lathe(wall, 56), ["#e9e4d8", 0, 0.34, 0.55], ...at, undefined, group),
    part(
      lathe(
        [
          [29.7, 38],
          [30.75, 62],
        ],
        56,
      ),
      ["#2a6f8f", 0, 0.36, 0.5],
      ...at,
      undefined,
      group,
    ),
    part(
      lathe(
        [
          [0, 40],
          [27.5, 40],
        ],
        24,
      ),
      "black",
      ...at,
      undefined,
      group,
    ),
  ];
}
