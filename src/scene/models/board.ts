import { CatmullRomCurve3, Vector3 } from "three";

import { sceneLabels } from "../../content/scene-labels";
import { cable, join, rotation, slab, type Shape } from "../geometry";
import type { Finish, FinishName } from "../materials";
import { HALF_PI, PI } from "../math";
import { label, part, plate, type Model, type Part, type PartTraits, type PlateSize } from "../parts";

/** Development board, 84 x 60 mm. An original layout, not a copy of an existing board. */
export const BOARD: PlateSize = [84, 60, 1.6, 3.4, 0.25];
export const CHIP: PlateSize = [35.6, 7.4, 3.4, 0.5, 0.45];
/** Rows of pins: middle x, count, y. */
export const PIN_ROWS = [
  [-5, 10, 26.2],
  [22.6, 8, 26.2],
  [2, 8, -26.2],
  [24.5, 6, -26.2],
] as const;
export const PITCH = 2.54;

type Pieces = [Shape, number, number, number, ReturnType<typeof rotation>?][];
const SIDES = [-1, 1] as const;
const range = (count: number) => Array.from({ length: count }, (_, i) => i);

export function buildBoard(): Model {
  const parts: Part[] = [];
  const lean = rotation(-0.2);
  const centre = new Vector3(0, 38.5, 0);
  const at = (x: number, y: number, z: number) => new Vector3(x, y, z).applyQuaternion(lean).add(centre);
  const toward = (x: number, y: number, z: number) => new Vector3(x, y, z).applyQuaternion(lean);
  const turned = lean.clone().multiply(rotation(0, PI));
  const side = rotation(0, -HALF_PI);

  const top = (shape: Shape, finish: FinishName | Finish, x = 0, y = 0, lift = 0, traits: PartTraits = {}) => {
    const p = at(x, y, 0.8 + lift);
    parts.push(part(shape, finish, p.x, p.y, p.z, lean, traits));
  };
  const under = (shape: Shape, finish: FinishName | Finish, x = 0, y = 0, lift = 0) => {
    const p = at(x, y, -0.8 - lift);
    parts.push(part(shape, finish, p.x, p.y, p.z, turned));
  };

  const chip = at(14, -11, 6.1);
  top(slab(84.3, 60.3, 1, 3.5, 0.05), "fr4", 0, 0, -0.8);

  // Pin headers
  for (const [middle, count, y] of PIN_ROWS) {
    const row: Pieces = [];
    for (const i of range(count)) {
      const x = (i - (count - 1) / 2) * PITCH;
      for (const k of SIDES) {
        row.push([slab(2.54, 0.75, 8.5, 0.05, 0.12, 2, 1), x, k * 0.88, 4.25]);
        row.push([slab(0.9, 1.1, 8.5, 0.05, 0.12, 2, 1), x + k * 0.82, 0, 4.25]);
      }
      row.push([slab(1.2, 1.2, 2, 0.05, 0.05, 2, 1), x, 0, 1]);
    }
    top(join(row), "black", middle, y);
  }

  // Chip in its socket
  top(slab(37, 10.4, 2.6, 0.5, 0.3), "black", 14, -11, 1.6);
  const legs: Pieces = [];
  for (const i of range(14)) {
    for (const k of SIDES) {
      legs.push([slab(1.3, 0.5, 3.2, 0.1, 0.1, 2, 1), (i - 6.5) * PITCH, k * 4, 4.1]);
      legs.push([slab(1.3, 1, 0.5, 0.1, 0.1, 2, 1), (i - 6.5) * PITCH, k * 3.8, 5.5]);
    }
  }
  top(join(legs), "steel", 14, -11);

  // USB: metal case, opening on the left
  top(slab(17, 12.4, 11, 0.6, 0.5), "steel", -38.5, 12, 5.7);
  top(join([[slab(8.4, 8.8, 0.5, 1.2, 0.1, 3, 1), -47.1, 12, 5.7, side]]), "black");
  top(join([[slab(3.2, 5.4, 1, 0.4, 0.2, 2, 1), -47.2, 12, 5.9, side]]), "white");

  // Power jack
  top(slab(13.6, 9.2, 11, 1, 0.5), "black", -36.2, -15, 5.7);
  top(join([[slab(9, 9, 2.4, 4.4, 0.5, 12), -43.6, -15, 6.2, side]]), "black");
  top(join([[slab(6.4, 6.4, 0.4, 3.2, 0.1, 12), -44.9, -15, 6.2, side]]), ["#050505", 0, 0.9, 0]);
  top(join([[slab(2, 2, 1.2, 1, 0.3, 8), -45, -15, 6.2, side]]), "steel");

  // Capacitors, crystal, regulator, USB chip
  for (const y of [-19.5, -10.5]) {
    const can: Pieces = [
      [slab(6.8, 6.8, 7, 3.4, 0.6, 14, 3), 0, 0, 4.6],
      [slab(7.1, 7.1, 0.9, 1.1, 0.2, 4, 1), 0, 0, 0.45],
    ];
    top(join(can), ["#1b1d24", 0.1, 0.35, 0.5], -22, y);
    top(slab(5.9, 5.9, 0.2, 2.95, 0.08, 14, 1), "alu", -22, y, 8.15);
  }
  top(slab(11, 4.4, 3.4, 2.2, 0.6), "steel", -10, -4.5, 1.7);
  top(slab(6.6, 3.6, 1.7, 0.2, 0.15), "chip", -24, -0.5, 0.95);
  const regulator: Pieces = [[slab(3, 1.8, 0.4, 0.1, 0.1, 2, 1), 0, 2.6, 0.3]];
  for (const x of [-2.3, 0, 2.3]) regulator.push([slab(0.8, 1.6, 0.4, 0.1, 0.1, 2, 1), x, -2.5, 0.3]);
  top(join(regulator), "steel", -24, -0.5);
  top(slab(7, 7, 1.1, 0.3, 0.2), "chip", -20, 12.5, 0.6);
  const usbLegs: Pieces = [];
  for (const i of range(8)) {
    for (const k of SIDES) {
      usbLegs.push([slab(1.2, 0.35, 0.2, 0.05, 0.05, 2, 1), k * 4, (i - 3.5) * 0.8, 0.2]);
      usbLegs.push([slab(0.35, 1.2, 0.2, 0.05, 0.05, 2, 1), (i - 3.5) * 0.8, k * 4, 0.2]);
    }
  }
  top(join(usbLegs), "steel", -20, 12.5);

  // Reset button
  top(slab(6, 6, 3.5, 0.4, 0.25), "steel", -27, 24, 1.75);
  top(slab(3.4, 3.4, 1.6, 1.7, 0.3, 8, 2), "orange", -27, 24, 4.2);

  // Wireless module with its antenna
  top(slab(19, 14, 1, 0.4, 0.15), ["#14181d", 0.05, 0.5, 0.3], 28, 7.5, 0.5);
  top(slab(11.5, 11.6, 2.2, 0.6, 0.4), "steel", 25.2, 7.5, 2);
  const antenna: Pieces = [];
  for (const i of range(5)) {
    antenna.push([slab(0.6, 7.8, 0.12, 0.1, 0.03, 2, 1), 32.4 + i * 1.1, 7.5, 0]);
    antenna.push([slab(1.1, 0.6, 0.12, 0.1, 0.03, 2, 1), 32.9 + i * 1.1, 7.5 + (i % 2 ? 3.7 : -3.7), 0]);
  }
  top(join(antenna), "gold", 0, 0, 1.05);

  // Programming pins
  top(slab(5, 7.6, 2.4, 0.3, 0.2), "black", 38, -10, 1.2);
  const programming: Pieces = [];
  for (const x of [-1.27, 1.27]) {
    for (const y of [-2.54, 0, 2.54]) programming.push([slab(0.7, 0.7, 8.4, 0.1, 0.15, 2, 1), x, y, 4.2]);
  }
  top(join(programming), "gold", 38, -10);

  // Lights: power, data, program
  for (const [led, [colour, y]] of (
    [
      ["#7dff8a", 15],
      ["#ffd24a", 12],
      ["#ff5a3c", 9],
    ] as const
  ).entries()) {
    top(slab(1.7, 1, 0.9, 0.1, 0.15), [colour, 0, 0.25, 0.6], -10, y, 0.45, { led });
  }

  // Resistors
  const bodies: Pieces = [];
  const ends: Pieces = [];
  const across: [number, number][] = [
    [-6.4, 15],
    [-6.4, 12],
    [-6.4, 9],
    [13, 3],
    [8, 3],
    [3, 3],
    [-10, -16],
    [14, 18],
    [38, -19],
    [38, 16],
  ];
  const upright: [number, number][] = [
    [0, 15],
    [3, 15],
    [6, 15],
    [9, 15],
    [-13.5, 4],
    [-13.5, 19],
    [-16.5, 19],
    [-29, 5],
    [-16, -20],
    [-13, -20],
  ];
  const resistor = (x: number, y: number, dx: number, dy: number, turn: ReturnType<typeof rotation>) => {
    bodies.push([slab(1.3, 1.1, 0.8, 0.08, 0.1, 2, 1), x, y, 0.45, turn]);
    for (const k of SIDES) ends.push([slab(0.5, 1.15, 0.85, 0.08, 0.1, 2, 1), x + k * dx, y + k * dy, 0.45, turn]);
  };
  for (const [x, y] of across) resistor(x, y, 0.95, 0, rotation());
  for (const [x, y] of upright) resistor(x, y, 0, 0.95, rotation(0, 0, HALF_PI));
  top(join(bodies), "tan");
  top(join(ends), "steel");

  buildUnderside(under);
  parts.push(...buildCables(at, top, parts));

  for (const x of [-34, 37]) {
    parts.push(part(slab(5, 14, 32, 2.4, 1.8), "black", x, 7, 0, undefined, { fixture: "foot" }));
  }
  parts.push(part(slab(35.6, 7.4, 3.4, 0.5, 0.45), "chip", chip.x, chip.y, chip.z, lean, { assembly: "chip" }));
  parts.push(part(slab(84, 60, 1.6, 3.4, 0.25, 8, 3), "mask", 0, 38.5, 0, lean, { assembly: "board" }));

  const text = sceneLabels.board;
  return {
    frame: plate("frame", BOARD, "mask", centre, lean),
    glass: plate("glass", CHIP, "chip", chip, lean),
    parts,
    labels: [
      label(at(14, -11, 8), toward(0, 0, 1), text.chip),
      label(at(25, 7.5, 4), toward(0, 0, 1), text.bluetooth),
      label(at(-5, 26, 9), toward(0, 0.5, 1), text.pins),
      label(at(-47, 12, 6), toward(-1, 0, 0.4), text.usb),
      label(at(-45, -15, 6), toward(-1, 0, 0.4), text.power),
      label(at(38, -10, 8), toward(1, 0, 0.3), text.programming),
      label(at(37, 7.5, 2), toward(1, 0.1, 0.3), text.antenna),
      label(at(2, -26, -3), toward(0, 0, -1), text.solder),
      label(at(-14, 6, -2), toward(0, 0, -1), text.memory),
    ],
  };
}

/** Solder joints, memory chip and small parts on the back. */
function buildUnderside(under: (shape: Shape, finish: FinishName, x?: number, y?: number, lift?: number) => void) {
  const solder: Pieces = [];
  const joint = (x: number, y: number, size = 1.9) => {
    solder.push([slab(size, size, 1.5, size / 2, 0.7, 5, 3), -x, y, 0.6]);
    solder.push([slab(0.6, 0.6, 2.4, 0.3, 0.1, 3, 1), -x, y, 1.1]);
  };
  for (const [middle, count, y] of PIN_ROWS) {
    for (const i of range(count)) joint(middle + (i - (count - 1) / 2) * PITCH, y);
  }
  for (const i of range(14)) for (const k of SIDES) joint(14 + (i - 6.5) * PITCH, -11 + k * 3.8);
  for (const x of [-1.27, 1.27]) for (const y of [-2.54, 0, 2.54]) joint(38 + x, -10 + y, 1.7);
  const rest: [number, number][] = [
    [-30, 17.6],
    [-30, 6.4],
    [-27, 10.5],
    [-27, 13.5],
    [-31, -15],
    [-36, -15],
    [-34, -19.5],
    [-12.4, -4.5],
    [-7.6, -4.5],
    [-29.6, 26],
    [-24.4, 26],
    [-29.6, 22],
    [-24.4, 22],
  ];
  for (const [x, y] of rest) joint(x, y, 2.4);
  under(join(solder), "steel");

  under(slab(9, 14, 1.4, 0.4, 0.2), "chip", -14, 6, 0.7);
  const legs: Pieces = [];
  for (const i of range(8)) {
    for (const k of SIDES) legs.push([slab(1.8, 0.7, 0.4, 0.1, 0.08, 2, 1), k * 5.2, (i - 3.5) * 1.6, 0.2]);
  }
  under(join(legs), "steel", -14, 6);

  const bodies: Pieces = [];
  const ends: Pieces = [];
  for (const i of range(8)) {
    const x = (i - 3.5) * 4.4 - 20;
    bodies.push([slab(1.5, 2, 0.9, 0.1, 0.12, 2, 1), x, 14, 0.45]);
    for (const k of SIDES) ends.push([slab(1.6, 0.6, 0.95, 0.1, 0.12, 2, 1), x, 14 + k, 0.45]);
  }
  under(join(bodies), "tan");
  under(join(ends), "steel");
}

/** The USB cable and four jumper wires. A plug follows the way of its cable when it is pulled out. */
function buildCables(
  at: (x: number, y: number, z: number) => Vector3,
  top: (shape: Shape, finish: FinishName | Finish, x?: number, y?: number, lift?: number) => void,
  parts: Part[],
): Part[] {
  const cables: Part[] = [];
  const wire = (points: Vector3[], colour: string, radius: number, plugs: number) => {
    const path = new CatmullRomCurve3(points.map((point) => point.clone()));
    for (const plug of parts.slice(-plugs)) Object.assign(plug, { fixture: "plug", path } satisfies PartTraits);
    cables.push(part(cable(points, radius), [colour, 0, 0.42, 0.25], 0, 0, 0, undefined, { fixture: "cable", path }));
  };
  const lying = rotation(0, HALF_PI, 0);
  top(join([[slab(8, 10, 13, 1.6, 1, 5, 2), 0, 0, 0, lying]]), "black", -53.6, 12, 5.7);
  top(join([[slab(5, 5, 7, 2.4, 0.8, 8, 2), 0, 0, 0, lying]]), "rubber", -63, 12, 5.7);
  const table = (x: number, y: number, z: number) => new Vector3(x, y, z);
  wire(
    [
      at(-66, 12, 6.5),
      at(-76, 10, 6),
      table(-83, 26, -12),
      table(-80, 7, -38),
      table(-58, 2.6, -66),
      table(-22, 2.6, -92),
      table(6, 2.6, -125),
      table(24, 2.6, -175),
    ],
    "#16181b",
    2.1,
    2,
  );
  for (const [i, [colour, x]] of (
    [
      ["#c8261d", -3.7],
      ["#e2a80f", -1.2],
      ["#1c7a3e", 1.3],
      ["#1d56b8", 3.9],
    ] as const
  ).entries()) {
    top(slab(2.3, 2.3, 9, 0.5, 0.3, 3, 1), "black", x, 26.2, 12);
    wire(
      [
        at(x, 26.2, 16),
        at(x + 0.5, 29, 22 + i * 0.8),
        at(x + 2 + i * 1.2, 37 + i * 1.2, 16),
        at(x + 4 + i * 1.6, 38 + i * 1.2, 2),
        at(x + 5 + i * 1.8, 29, -13),
        table(x + 7 + i * 3, 24, -36),
        table(x + 13 + i * 4, 4, -60),
        table(x + 24 + i * 5, 1.5, -92),
        table(x + 46 + i * 6, 1.4, -150),
      ],
      colour,
      0.75,
      1,
    );
  }
  return cables;
}
