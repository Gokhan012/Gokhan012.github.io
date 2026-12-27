import { Matrix4 } from "three";

import type { FetchItem } from "../contract";
import { ARM_HOME, type ArmPose } from "./arm";

/** All things to fetch stand in one row beside the robot. */
export const ROW_X = 262;

export interface Item {
  readonly name: FetchItem;
  /** Place in the row. */
  readonly z: number;
  /** Height at which the hand grips it, and distance at which it lets go over the basket. */
  readonly gripY: number;
  readonly dropX: number;
  /** Sideways drift and depth of the fall into the basket. */
  readonly drift: number;
  readonly fall: number;
  state: "floor" | "held" | "falling" | "basket";
  fallen: number;
  /** Place seen from the hand that holds it. */
  readonly inHand: Matrix4;
  /** Where it was let go, and where it is now, seen from the robot. */
  readonly letGo: Matrix4;
  readonly onRobot: Matrix4;
}

const item = (name: FetchItem, z: number, gripY: number, dropX: number, drift: number, fall: number): Item => ({
  name,
  z,
  gripY,
  dropX,
  drift,
  fall,
  state: "floor",
  fallen: 0,
  inHand: new Matrix4(),
  letGo: new Matrix4(),
  onRobot: new Matrix4(),
});

export const createItems = (): Record<FetchItem, Item> => ({
  can: item("can", 96, 142, 100, 0, 109),
  elma: item("elma", -24, 90, 129, -62, 112),
  bardak: item("bardak", 236, 117, 112, 62, 110),
});

export interface ArmStep {
  duration: number;
  pose: Readonly<ArmPose>;
  /** Happens when the pose is reached. */
  then?: "grab" | "release" | "finish";
}

/** From the floor into the basket. */
export const fetchSteps = ({ gripY, dropX }: Item): ArmStep[] => [
  { duration: 600, pose: [140, 325, 10, -45, 0, 70] },
  { duration: 650, pose: [236, 235, -60, -90, 0, 75] },
  { duration: 560, pose: [236, gripY, -75, -90, 0, 75] },
  { duration: 340, pose: [236, gripY, -75, -90, 0, 47], then: "grab" },
  { duration: 760, pose: [150, 325, 0, -45, 0, 47] },
  { duration: 820, pose: [dropX, 335, 30, 0, 90, 47] },
  { duration: 400, pose: [dropX, 288, 20, 0, 90, 47] },
  { duration: 280, pose: [dropX, 288, 20, 0, 90, 74], then: "release" },
  { duration: 340, pose: [dropX, 335, 30, 0, 90, 74] },
  { duration: 820, pose: [120, 325, 10, -20, 20, 20] },
  { duration: 520, pose: ARM_HOME, then: "finish" },
];
