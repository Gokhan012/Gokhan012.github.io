import { Matrix4 } from "three";

import { clamp, PI } from "../math";

/** What the arm should do: hand position, hand and finger angles, turntable and grip, in mm and degrees. */
export type ArmPose = [x: number, y: number, hand: number, wrist: number, turntable: number, grip: number];
export type Joint = "T" | "1" | "2" | "3" | "4" | "5";

export const ARM_HOME: Readonly<ArmPose> = [66, 243, -27.2, -26.8, 0, 0];

const RAD = PI / 180;
/** The turntable stands this far in front of the middle of the robot. */
const TABLE_Z = 98;
const SHOULDER_Y = 224;
// Lengths and rest angles of upper arm, forearm and hand, from the CAD file
const UPPER = Math.hypot(134, 14);
const FORE = Math.hypot(128, 42);
const HAND = Math.hypot(72, 37);
const UPPER_ANGLE = Math.atan2(14, -134);
const FORE_ANGLE = Math.atan2(42, 128);
const HAND_ANGLE = Math.atan2(-37, 72);
const WRIST_ANGLE = -26.8 * RAD;

const local = new Matrix4();

/** Turns around the point (ax, ay) and moves that point to (bx, by). */
function pivot(out: Matrix4, ax: number, ay: number, bx: number, by: number, angle: number) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return out.makeRotationZ(angle).setPosition(bx - cos * ax + sin * ay, by - sin * ax - cos * ay, 0);
}

/** Finds the joint angles for a hand position and writes how far each joint has moved from its place at home. */
export function solveArm(pose: Readonly<ArmPose>, joints: Record<Joint, Matrix4>) {
  const [x, y, hand, wrist, turntable, grip] = pose;
  const handAngle = hand * RAD;
  const wristX = x - HAND * Math.cos(handAngle);
  const wristY = y - HAND * Math.sin(handAngle);
  const dy = wristY - SHOULDER_Y;
  const reach = clamp(Math.hypot(wristX, dy), 4, UPPER + FORE - 0.5);
  const bend = Math.acos(clamp((UPPER * UPPER + reach * reach - FORE * FORE) / (2 * UPPER * reach), -1, 1));
  const upperAngle = Math.atan2(dy, wristX) + bend;
  const elbowX = UPPER * Math.cos(upperAngle);
  const elbowY = SHOULDER_Y + UPPER * Math.sin(upperAngle);
  const foreAngle = Math.atan2(wristY - elbowY, wristX - elbowX);

  const table = joints.T;
  const angle = turntable * RAD;
  table.makeRotationY(angle).setPosition(-TABLE_Z * Math.sin(angle), 0, TABLE_Z - TABLE_Z * Math.cos(angle));
  pivot(joints["1"], 0, SHOULDER_Y, 0, SHOULDER_Y, upperAngle - UPPER_ANGLE).premultiply(table);
  pivot(joints["2"], -134, 238, elbowX, elbowY, foreAngle - FORE_ANGLE).premultiply(table);
  pivot(joints["3"], -6, 280, wristX, wristY, handAngle - HAND_ANGLE).premultiply(table);
  pivot(joints["4"], 66, 243, x, y, wrist * RAD - WRIST_ANGLE).premultiply(table);
  joints["5"].copy(joints["4"]).multiply(pivot(local, 66, 243, 66, 243, grip * RAD));
}
