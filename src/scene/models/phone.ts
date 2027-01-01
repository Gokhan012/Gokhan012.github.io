import { ExtrudeGeometry, Path, Shape as Outline, Vector3 } from "three";

import { phoneApps } from "../../content/phone-apps";
import { sceneLabels } from "../../content/scene-labels";
import { fromGeometry, join, rotation, slab, type Shape } from "../geometry";
import type { Finish, FinishName } from "../materials";
import { HALF_PI, PI } from "../math";
import { label, part, plate, type Model, type Part, type PartTraits, type PlateSize } from "../parts";

/** Phone, 165.8 x 76.7 x 8.8 mm, on an aluminium stand. */
export const PHONE: PlateSize = [165.8, 76.7, 8.4, 10.5, 3.1];
export const PHONE_GLASS: PlateSize = [161.6, 72.5, 0.9, 8.6, 0.35];
/** Height of the glass above the middle of the body. */
export const GLASS_LIFT = 4.35;

function outline<T extends Path>(path: T, width: number, height: number, radius: number): T {
  const a = width / 2;
  const b = height / 2;
  const r = radius;
  path.moveTo(-a + r, -b);
  path.lineTo(a - r, -b);
  path.absarc(a - r, -b + r, r, -HALF_PI, 0, false);
  path.lineTo(a, b - r);
  path.absarc(a - r, b - r, r, 0, HALF_PI, false);
  path.lineTo(-a + r, b);
  path.absarc(-a + r, b - r, r, HALF_PI, PI, false);
  path.lineTo(-a, -b + r);
  path.absarc(-a + r, -b + r, r, PI, 1.5 * PI, false);
  return path;
}

/** The empty metal frame, seen while the phone is put together. */
function ring(): Shape {
  const shape = outline(new Outline(), 163.4, 74.3, 9.3);
  shape.holes.push(outline(new Path(), 162.4, 73.3, 8.8));
  return fromGeometry(
    new ExtrudeGeometry(shape, {
      depth: 5.6,
      bevelEnabled: true,
      bevelThickness: 1.4,
      bevelSize: 1.2,
      bevelSegments: 4,
      curveSegments: 10,
    }),
  );
}

export function buildPhone(): Model {
  const parts: Part[] = [];
  const upright = rotation(-0.09, 0, 0).multiply(rotation(0, 0, HALF_PI));
  const centre = new Vector3(0, 89.4, 0);
  const at = (x: number, y: number, z: number) => new Vector3(x, y, z).applyQuaternion(upright).add(centre);
  const toward = (x: number, y: number, z: number) => new Vector3(x, y, z).applyQuaternion(upright);
  const add = (shape: Shape, finish: FinishName | Finish, x: number, y: number, z: number, traits?: PartTraits) => {
    const p = at(x, y, z);
    parts.push(part(shape, finish, p.x, p.y, p.z, upright, traits));
  };

  // Volume and power keys, camera island
  add(slab(25, 1.6, 2.6, 0.8, 0.7), "petrol", 22, -38.7, 0);
  add(slab(13, 1.6, 2.6, 0.8, 0.7), "petrol", 46, -38.7, 0);
  add(slab(27, 27, 2.2, 7, 0.9, 16), ["#0b0d11", 0.15, 0.12, 1], 60, 0, -5);
  add(slab(27.8, 27.8, 1, 7.4, 0.4, 16), "alu", 60, 0, -4.6);

  // The stand. Rest, shelf and lip have the lean of the phone, so all of them touch it.
  const stand: PartTraits = { fixture: "stand" };
  parts.push(part(slab(72, 66, 4, 12, 1.2, 10, 3), "alu", 0, 2, -11.5, rotation(-HALF_PI), stand));
  add(slab(67, 46, 4, 9, 1.4, 10, 3), "alu", -53.5, 0, -7.35, stand);
  add(slab(60, 40, 0.7, 7, 0.3, 8, 2), "rubber", -51, 0, -5.05, stand);
  add(slab(4, 46, 19.4, 1.2, 0.8, 6, 3), "alu", -85.4, 0, 0.35, stand);
  add(slab(8.6, 46, 3, 1.6, 1, 6, 3), "alu", -83.1, 0, 6.5, stand);
  add(slab(0.7, 42, 9, 0.3, 0.2, 3, 2), "rubber", -83.15, 0, 0.1, stand);

  // Charging port, speaker holes, microphone, SIM tray, antenna lines
  add(slab(0.7, 9, 2.9, 1.4, 0.3), "black", -82.8, 0, 0);
  const holes: [Shape, number, number, number][] = [];
  for (let i = 0; i < 6; i++) holes.push([slab(0.5, 1.4, 1.4, 0.7, 0.1, 4, 1), -82.9, 14 + i * 2.7, 0]);
  holes.push([slab(0.5, 1.1, 1.1, 0.5, 0.1, 4, 1), -82.9, -13, 0]);
  add(join(holes), "black", 0, 0, 0);
  add(slab(0.4, 1.8, 1.8, 0.9, 0.1, 4, 1), "black", 83, 14, 0);
  add(slab(18, 0.3, 2.6, 1.2, 0.1), "alu", 50, 38.45, 0);
  add(slab(1.1, 1, 1.1, 0.5, 0.1, 4, 1), "black", 42.6, 38.6, 0);
  add(join([-71, 71].map((x) => [slab(1.2, 76.95, 6.2, 0.4, 0.2, 2, 1), x, 0, 0])), "grey", 0, 0, 0, { closed: true });
  add(slab(0.7, 13, 0.5, 0.3, 0.1, 4, 1), "black", 81.3, 0, 4.55, { closed: true });

  // Inside, seen only while the phone is put together
  add(ring(), "petrol", 0, 0, -2.8, { assembly: "ring" });
  const battery: PartTraits = { assembly: "battery" };
  add(slab(56, 60, 3.8, 3, 0.9, 10, 4), ["#26282d", 0.25, 0.42, 0.25], -49, 0, 0.7, battery);
  add(slab(4, 56, 3, 1, 0.4, 4, 2), ["#15161a", 0, 0.55, 0], -19.6, 0, 0.6, battery);
  add(slab(22, 9, 0.5, 1, 0.2, 4, 1), ["#c9772c", 0.3, 0.4, 0.2], -9, -14, 2.3, battery);
  add(slab(7, 11, 1.4, 1, 0.4, 4, 2), "black", 2, -14, 2.6, battery);

  // Back cover and cameras
  add(slab(163.4, 74.3, 1, 9.4, 0.5, 12), ["#0f6f78", 0.5, 0.2, 1], 0, 0, -3.95);
  const cameras = [
    [65.6, 5.6],
    [54.4, 5.6],
    [65.6, -5.6],
    [54.4, -5.6],
  ] as const;
  const circles = (size: (i: number) => Shape, z: number) => join(cameras.map(([x, y], i) => [size(i), x, y, z]));
  add(
    circles(() => slab(9.8, 9.8, 1.1, 4.9, 0.35, 18), -6.5),
    "alu",
    0,
    0,
    0,
  );
  add(
    circles(() => slab(8.2, 8.2, 0.5, 4.1, 0.2, 18), -7.12),
    "black",
    0,
    0,
    0,
  );
  add(
    circles((i) => slab(i ? 4.6 : 5.8, i ? 4.6 : 5.8, 0.5, 2.9, 0.25, 16), -7.38),
    "lens",
    0,
    0,
    0,
  );
  add(
    circles(() => slab(2.2, 2.2, 0.3, 1.1, 0.12, 12), -7.6),
    "coat",
    0,
    0,
    0,
  );
  add(slab(3, 7, 0.5, 1.5, 0.2, 8), ["#fff1c9", 0, 0.3, 0.6], 42.6, 0, -4.7);

  const text = sceneLabels.phone;
  return {
    frame: plate("frame", PHONE, "petrol", centre, upright),
    glass: plate("glass", PHONE_GLASS, "glass", at(0, 0, GLASS_LIFT), upright),
    parts,
    labels: [
      ...(Object.keys(phoneApps).length ? [label(at(-70, 0, 5), toward(0, 0, 1), text.apps, true)] : []),
      label(at(78, 0, 5), toward(0, 0, 1), text.frontCamera),
      label(at(22, -39.5, 0), toward(0, -1, 0), text.volume),
      label(at(46, -39.5, 0), toward(0, -1, 0), text.power),
      label(at(50, 39, 0), toward(0, 1, 0), text.sim),
      label(at(-60, 39, 0), toward(0, 1, 0), text.frame),
      label(at(60, 0, -8), toward(0, 0, -1), text.cameras),
      label(at(12, -22, -5), toward(0, 0, -1), text.back),
    ],
  };
}
