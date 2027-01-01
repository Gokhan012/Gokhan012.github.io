import { Quaternion, Vector3 } from "three";

import { sceneLabels } from "../../content/scene-labels";
import { cable, join, lathe, rotation, slab, type Shape } from "../geometry";
import type { Finish, FinishName } from "../materials";
import { HALF_PI, PI } from "../math";
import { label, part, plate, type Model, type Part, type PartTraits, type PlateSize } from "../parts";
import { cadCopies } from "./cad";
import type { ModelFile } from "./files";

/** Gaming laptop, 354 x 262 mm, 16 inch. An original drawing. */
const LID: PlateSize = [352, 238, 7, 11, 2.4];
const LID_GLASS: PlateSize = [344, 219, 0.9, 7, 0.3];
/** Height of the keyboard deck. */
export const DECK = 24.2;
export const TOUCHPAD = { x: 0, z: 79, width: 136, depth: 78 };
/** Where the lid turns. */
export const HINGE = { y: 23, z: -88 };
export const SPEAKER = { position: new Vector3(309, 0, -34), turn: -0.42 };

/** A key cap on the deck: middle, width, depth. */
export type Key = readonly [x: number, z: number, width: number, depth: number];
type Pieces = [Shape, number, number, number, Quaternion?][];
const SIDES = [-1, 1] as const;

const KEY_ROWS = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.6],
  [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.1],
  [1.8, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.8],
  [2.3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.3],
  [1.3, 1, 1.2, 1.2, 5.6, 1.2, 1, 1.1],
];
const ROW_WIDTH = 304;

function layoutKeys(): Key[] {
  const keys: Key[] = [];
  for (let i = 0; i < 15; i++) keys.push([-143 + i * 20.45, -66.5, 19.6, 9]);
  for (const [n, row] of KEY_ROWS.entries()) {
    const units = row.reduce((sum, width) => sum + width, 0);
    const unit = ROW_WIDTH / (n === 4 ? units + 3.1 : units);
    let x = -ROW_WIDTH / 2;
    for (const width of row) {
      keys.push([x + (width * unit) / 2, -51 + n * 18, width * unit, 16.2]);
      x += width * unit;
    }
    if (n !== 4) continue;
    for (const [column, z] of [
      [0, 25.4],
      [1, 25.4],
      [2, 25.4],
      [1, 16.8],
    ] as const) {
      keys.push([ROW_WIDTH / 2 - unit * 2.5 + column * unit, z, unit, 7.6]);
    }
  }
  return keys;
}
export const keys = layoutKeys();

/** Colours of the CAD file and the finish they get here. */
const paint: Record<string, FinishName | Finish> = {
  f1f1ee: ["#efefeb", 0, 0.42, 0.15],
  e4e5e3: "white",
  b9bdc2: "alu",
  dfe1df: "white",
  "14161a": "glass",
  "34383d": ["#2c3035", 0, 0.75, 0],
  "565c64": ["#4c525a", 0.2, 0.4, 0.2],
  eef1f5: ["#eef1f5", 0, 0.5, 0],
  e7a33c: ["#e08a1c", 0, 0.5, 0],
  "23262b": "black",
  d9dce0: "steel",
  "2a2d31": "black",
  a8adb3: "steel",
};

const lean = rotation(-0.3);
const hinge = new Vector3(0, HINGE.y, HINGE.z);
const onLid = (x: number, y: number, z: number) => new Vector3(x, y, z).applyQuaternion(lean).add(hinge);
const speakerTurn = rotation(0, SPEAKER.turn);
const onSpeaker = (x: number, y: number, z: number) => new Vector3(x, y, z).applyQuaternion(speakerTurn);

/** The laptop and the things beside it. Without the file of the speaker only its plates and labels. */
export function buildLaptop(speaker?: ModelFile): Model {
  const parts = speaker ? buildParts(speaker) : [];
  const text = sceneLabels.laptop;
  const at = (x: number, y: number, z: number) => new Vector3(x, y, z);
  return {
    frame: plate("frame", LID, "shell", onLid(0, 122, -3.5), lean),
    glass: plate("glass", LID_GLASS, "glass", onLid(0, 124.5, 0.2), lean),
    parts,
    labels: [
      label(onSpeaker(0, 50, 46).add(SPEAKER.position), onSpeaker(0, 0.2, 1), text.speaker),
      label(onSpeaker(0, 50, -46).add(SPEAKER.position), onSpeaker(0, 0, -1), text.speakerBack),
      label(at(0, DECK + 1, TOUCHPAD.z), at(0, 1, 0.5), text.touchpad, true),
      label(onLid(0, 150, 1), at(0, 0.3, 0.95), text.screen, true),
      label(at(-60, DECK + 3, -20), at(-0.2, 0.8, 0.4), text.computer),
      label(at(-176, 13, -36), at(-1, 0, 0.1), text.leftPorts),
      label(at(176, 13, 6), at(1, 0, 0.1), text.rightPorts),
      label(at(60, 13.5, -131), at(0, 0, -1), text.vents),
      label(onLid(-60, 130, -8), at(0, -0.2, -1), text.lid),
    ],
  };
}

function buildParts(speaker: ModelFile): Part[] {
  const parts: Part[] = [];
  const flat = rotation(-HALF_PI);
  const add = (
    shape: Shape,
    finish: FinishName | Finish,
    x: number,
    y: number,
    z: number,
    turn = flat,
    traits?: PartTraits,
  ) => {
    parts.push(part(shape, finish, x, y, z, turn, traits));
  };
  const addLid = (shape: Shape, finish: FinishName | Finish, x: number, y: number, z: number, turn?: Quaternion) => {
    const p = onLid(x, y, z);
    add(shape, finish, p.x, p.y, p.z, turn ? lean.clone().multiply(turn) : lean, { unit: "lid" });
  };

  // Body: deck, lower case, the part behind the hinge
  const back = rotation(0, PI);
  add(slab(354, 222, 6, 13, 1.4, 18, 6), "deck", 0, 21.2, 20);
  add(slab(350, 216, 15, 11, 5, 14, 6), "black", 0, 11.5, 20);
  add(slab(312, 44, 17, 12, 3.5, 12, 5), "shell", 0, 13.5, -108);
  add(slab(296, 12, 3, 5, 1, 8, 3), "black", 0, 22.2, -93);
  const vents: Pieces = [];
  for (const k of SIDES)
    for (let i = 0; i < 22; i++) vents.push([slab(3.2, 11, 3, 1.2, 0.5, 3, 1), k * (34 + i * 5), 0, 0]);
  add(join(vents), "black", 0, 13.5, -129.4, back);
  const rearPorts: Pieces = [
    [slab(20, 8, 3, 1.2, 0.5, 3, 1), -13, 0, 0],
    [slab(12, 6, 3, 1.4, 0.5, 3, 1), 13, 0, 0],
  ];
  add(join(rearPorts), "steel", 0, 13.5, -129.6, back);
  for (const k of SIDES) add(slab(15, 15, 64, 7.5, 1.5, 12), "dark", k * 112, 22, -88, rotation(0, HALF_PI));

  // Keyboard
  add(slab(312, 112, 1.2, 5, 0.4), ["#0a0b0e", 0, 0.6, 0], 0, DECK - 0.2, -17);
  const hotkeys: Pieces = [];
  for (let i = 0; i < 5; i++) hotkeys.push([slab(17.6, 7, 1.6, 1.6, 0.5, 4, 2), -143 + i * 20.45, 79.5, 0]);
  hotkeys.push([slab(20, 7.6, 1.6, 1.8, 0.5, 4, 2), 142, 79.5, 0]);
  add(join(hotkeys), ["#1a1c20", 0.2, 0.45, 0.1], 0, DECK + 0.3, 0);
  add(slab(8, 1, 0.4, 0.4, 0.1, 4, 1), ["#dfe6ff", 0, 0.3, 0, 0, "#cfd8ff"], 142, DECK + 1.2, -79.5);
  const caps: Pieces = keys.map(([x, z, width, depth]) => [slab(width - 1.9, depth, 2.6, 2.2, 0.8, 4, 2), x, -z, 0]);
  add(join(caps), ["#15171a", 0, 0.55, 0.06], 0, DECK + 1.1, 0);

  // Touchpad, speaker grilles, feet
  add(slab(TOUCHPAD.width + 1.6, TOUCHPAD.depth + 1.6, 0.6, 6.6, 0.2), "alu", TOUCHPAD.x, DECK, TOUCHPAD.z);
  const pad = slab(TOUCHPAD.width, TOUCHPAD.depth, 0.8, 6, 0.2);
  add(pad, ["#23262c", 0.1, 0.28, 0.4], TOUCHPAD.x, DECK + 0.15, TOUCHPAD.z);
  const grille: Pieces = [];
  for (const k of SIDES)
    for (let i = 0; i < 9; i++) grille.push([slab(2.2, 13, 1, 1, 0.3, 4, 1), k * (88 + i * 4.2), -116, 0]);
  add(join(grille), "black", 0, DECK - 0.3, 0);
  const feet: Pieces = [];
  for (const x of [-140, 140]) for (const z of [-60, 105]) feet.push([slab(46, 8, 4.4, 3.6, 1, 5, 2), x, -z, 0]);
  add(join(feet), "rubber", 0, 2.2, 0);

  // Ports on the sides
  const left = rotation(0, -HALF_PI);
  const right = rotation(0, HALF_PI);
  const port = (k: -1 | 1, width: number, height: number, z: number, finish: FinishName = "black", y = 13) => {
    const shape = slab(width, height, 1.4, Math.min(1.6, height / 2), 0.3, 4, 1);
    add(shape, finish, k * 175.2, y, z, k < 0 ? left : right);
  };
  port(-1, 16, 12.5, -62);
  port(-1, 12, 3, -62, "steel", 16);
  port(-1, 15.6, 6, -36);
  port(-1, 13, 3.4, -36, "steel");
  port(-1, 9.4, 3.6, -14);
  port(-1, 9.4, 3.6, 4);
  port(-1, 5.6, 5.6, 24);
  port(1, 14.6, 7, -6);
  port(1, 11.6, 2.4, -6, "sky", 14.2);
  port(1, 14.6, 7, 18);
  port(1, 11.6, 2.4, 18, "sky", 14.2);
  const sideVent: Pieces = [];
  for (let i = 0; i < 13; i++) sideVent.push([slab(3, 9, 1.4, 1.2, 0.4, 3, 1), i * 4.6 - 27.6, 0, 0]);
  add(join(sideVent), "black", 175.2, 13, -56, right);

  // Back of the lid: a slanted line and a fine relief; then the camera
  addLid(slab(1.2, 250, 0.5, 0.5, 0.15, 4, 1), "black", 38, 122, -7.05, rotation(0, 0, -0.32));
  addLid(slab(300, 1.6, 1, 0.8, 0.3, 5, 2), "strip", 0, 6, -7.3);
  const relief: Pieces = [];
  for (let i = 0; i < 34; i++)
    relief.push([slab(8.4, 0.5, 0.3, 0.2, 0.1, 2, 1), 0, i * 3.4 - 56, 0, rotation(0, 0, 0.9)]);
  addLid(join(relief), "black", 128, 150, -7.03);
  addLid(join(SIDES.map((k) => [slab(20, 5, 0.8, 2, 0.3, 4, 1), k * 120, 0, 0])), "rubber", 0, 3, 0.6);
  addLid(slab(26, 2.4, 0.5, 1, 0.15, 5, 1), ["#0c0d0f", 0, 0.5, 0.2], 0, 234.6, 0.25);
  addLid(slab(3, 3, 0.4, 1.5, 0.1, 8), "lens", 0, 234.6, 0.4);

  // Gökhan's own speaker, from its CAD file
  for (const { geometry, position, rotation: turn, colour } of cadCopies(speaker)) {
    const p = position.applyQuaternion(speakerTurn).add(SPEAKER.position);
    const finish = paint[colour] ?? "white";
    parts.push(part(geometry, finish, p.x, p.y, p.z, speakerTurn.clone().multiply(turn), { unit: "speaker" }));
  }
  parts.push(...buildMug());
  return parts;
}

function buildMug(): Part[] {
  const at = [246, 0, 204] as const;
  const glaze: Finish = ["#23474a", 0, 0.3, 0.55];
  const mug = { unit: "mug" } as const;
  const wall = [
    [0, 1],
    [27, 1],
    [31, 3],
    [36, 12],
    [39, 34],
    [40, 88],
    [39.3, 90.6],
    [37.6, 91],
    [36.4, 89.6],
    [36, 60],
  ] as const;
  const handle = [
    [37, 72],
    [52, 74],
    [63, 62],
    [62, 42],
    [50, 30],
    [36, 27],
  ].map(([x, y]) => new Vector3(x, y, 0));
  return [
    part(
      lathe(
        [
          [0, 50],
          [34, 50],
        ],
        24,
      ),
      glaze,
      ...at,
      undefined,
      mug,
    ),
    part(
      lathe(
        [
          [0, 9],
          [31, 9],
        ],
        24,
      ),
      glaze,
      ...at,
      undefined,
      mug,
    ),
    part(lathe(wall, 56), glaze, ...at, undefined, mug),
    part(
      lathe(
        [
          [36.3, 74],
          [0, 74],
        ],
        56,
      ),
      ["#2a1408", 0, 0.12, 0.7],
      ...at,
      undefined,
      mug,
    ),
    part(cable(handle, 4.6), glaze, ...at, rotation(0, 0.6), mug),
  ];
}
