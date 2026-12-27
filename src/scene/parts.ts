import { Quaternion, Vector3, type BufferGeometry, type CatmullRomCurve3 } from "three";

import type { Localized } from "../content/types";
import type { FetchItem } from "./contract";
import { fitUnit, type Shape, type UnitGeometry } from "./geometry";
import { surface, type Finish, type FinishName, type Surface } from "./materials";

/** Parts that move together: robot joints 1-5 and turntable T, wheels, items on the floor. */
export type MovingGroup = "T" | "1" | "2" | "3" | "4" | "5" | "w0" | "w1" | "w2" | "w3" | FetchItem;

/** What makes a part special; everything else is merged into a few meshes. */
export interface PartTraits {
  group?: MovingGroup;
  /** Stays on the table: phone stand, board feet and the cables with their plugs. */
  fixture?: "stand" | "cable" | "plug" | "foot";
  /** The way along which a cable and its plugs are pulled out. */
  path?: CatmullRomCurve3;
  /** Exists only while the board is built into the phone. */
  assembly?: "chip" | "board" | "ring" | "battery";
  /** Appears when the phone is closed. */
  closed?: boolean;
  /** The phone in the robot's face, as solid parts for the way out. */
  stowaway?: boolean;
  /** Laptop parts that move by themselves. */
  unit?: "lid" | "speaker" | "mug";
  /** Index of a light on the board. */
  led?: number;
}

export interface Part extends PartTraits {
  geometry: BufferGeometry;
  /** Half size; the geometry itself is a unit box. */
  half: Vector3;
  position: Vector3;
  rotation: Quaternion;
  surface: Surface;
}

export type PlateSize = [width: number, height: number, depth: number, corner: number, edge: number];

/** The two plates every machine has: its body and its screen. One mesh each takes all four forms. */
export interface Plate {
  role: "frame" | "glass";
  size: PlateSize;
  position: Vector3;
  rotation: Quaternion;
  surface: Surface;
}

/** A name on a detail of the model, seen when that side faces the camera. */
export interface DetailLabel {
  position: Vector3;
  normal: Vector3;
  title: Localized;
  text: Localized;
  /** Shown before the visitor turns the model. */
  first?: boolean;
}

export interface Model {
  frame: Plate;
  glass: Plate;
  parts: Part[];
  labels: DetailLabel[];
}

export function part(
  shape: Shape | UnitGeometry,
  finish: FinishName | Finish,
  x: number,
  y: number,
  z: number,
  rotation = new Quaternion(),
  traits: PartTraits = {},
): Part {
  const { geometry, half, centre } = "geometry" in shape ? shape : fitUnit(shape);
  const position = new Vector3(x, y, z).add(centre.clone().applyQuaternion(rotation));
  return { geometry, half, position, rotation, surface: surface(finish), ...traits };
}

export const plate = (
  role: Plate["role"],
  size: PlateSize,
  finish: FinishName,
  position: Vector3,
  rotation: Quaternion,
): Plate => ({ role, size, position, rotation, surface: surface(finish) });

export const label = (
  position: Vector3,
  normal: Vector3,
  [title, text]: readonly [Localized, Localized],
  first = false,
): DetailLabel => ({ position, normal: normal.clone().normalize(), title, text, first });
