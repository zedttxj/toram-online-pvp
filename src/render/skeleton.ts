/**
 * The jointed skeleton shared by every class and appearance. Pure math, facing right,
 * origin between the feet. Limb angles are measured from straight down, positive = forward.
 */
import { type Appearance, BULK_SCALES, HEIGHT_SCALES } from '../core/appearance';

export interface Pose {
  /** Torso and head tilt, positive = forward. */
  lean: number;
  head: number;
  thighF: number;
  /** Knee and elbow bend, 0 = straight. */
  kneeF: number;
  thighB: number;
  kneeB: number;
  shoulder: number;
  elbow: number;
  shoulderB: number;
  elbowB: number;
  /** Weapon rotation on screen: 0 points forward, negative is up. */
  blade: number;
  /** Visual forward offset. Hitboxes don't move. */
  dx: number;
  /** 0 to 1: how far a bowstring is drawn. */
  pull: number;
}

export interface Point { x: number; y: number }

export const BONES = { upperArm: 14, forearm: 13, thigh: 22, shin: 22, torso: 31, foot: 4 };

export interface Joints {
  hip: Point; neck: Point;
  shoulder: Point; elbow: Point; hand: Point;
  shoulderB: Point; elbowB: Point; handB: Point;
  hipF: Point; knee: Point; ankle: Point;
  hipB: Point; kneeB: Point; ankleB: Point;
  /** Angles after solving, used to rotate the art. */
  forearmB: number; upperB: number;
  width: number; height: number;
}

const along = (from: Point, angle: number, length: number): Point =>
  ({ x: from.x + Math.sin(angle) * length, y: from.y + Math.cos(angle) * length });

/** Two-bone inverse kinematics, so the off hand can hold the same weapon. */
function reach(root: Point, target: Point, a: number, b: number): [number, number] {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const d = Math.min(a + b - 0.01, Math.max(Math.abs(a - b) + 0.01, Math.hypot(dx, dy)));
  const upper = Math.atan2(dx, dy) - Math.acos((a * a + d * d - b * b) / (2 * a * d));
  const elbow = along(root, upper, a);
  return [upper, Math.atan2(target.x - elbow.x, target.y - elbow.y)];
}

/** `grip` is how far behind the main hand the off hand holds; null = free arm. */
export function solve(p: Pose, look: Appearance, grip: number | null): Joints {
  const height = HEIGHT_SCALES[look.height];
  const width = BULK_SCALES[look.bulk];
  const [thigh, shin] = [BONES.thigh * height, BONES.shin * height];
  const drop = (t: number, k: number) => Math.cos(t) * thigh + Math.cos(t - k) * shin;
  // The lower foot always rests on the ground line, so bending the knees crouches.
  const hip = { x: p.dx, y: -BONES.foot - Math.max(drop(p.thighF, p.kneeF), drop(p.thighB, p.kneeB)) };
  const onTorso = (x: number, up: number): Point => ({
    x: hip.x + x * width * Math.cos(p.lean) + up * height * Math.sin(p.lean),
    y: hip.y + x * width * Math.sin(p.lean) - up * height * Math.cos(p.lean),
  });
  const [upperArm, forearm] = [BONES.upperArm * height, BONES.forearm * height];
  const shoulder = onTorso(4, 26);
  const elbow = along(shoulder, p.shoulder, upperArm);
  const hand = along(elbow, p.shoulder + p.elbow, forearm);
  const shoulderB = onTorso(-6, 26);
  let [upperB, forearmB] = [p.shoulderB, p.shoulderB + p.elbowB];
  if (grip !== null) {
    const target = { x: hand.x - Math.cos(p.blade) * grip, y: hand.y - Math.sin(p.blade) * grip };
    [upperB, forearmB] = reach(shoulderB, target, upperArm, forearm);
  }
  const elbowB = along(shoulderB, upperB, upperArm);
  const hipF = { x: hip.x + 3 * width, y: hip.y };
  const hipB = { x: hip.x - 4 * width, y: hip.y };
  const knee = along(hipF, p.thighF, thigh);
  const kneeB = along(hipB, p.thighB, thigh);
  return {
    hip, neck: onTorso(0, BONES.torso), shoulder, elbow, hand, shoulderB, elbowB,
    handB: along(elbowB, forearmB, forearm),
    hipF, knee, ankle: along(knee, p.thighF - p.kneeF, shin),
    hipB, kneeB, ankleB: along(kneeB, p.thighB - p.kneeB, shin),
    upperB, forearmB, width, height,
  };
}
