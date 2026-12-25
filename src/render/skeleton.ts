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
  /** Hips move over planted feet: negative loads the back leg, positive the front. */
  sway: number;
  /** Shoulder rotation: -1 wound back, 1 driven through. */
  twist: number;
  /** Off-hand weapon rotation, same convention as `blade`. Dual wielding only. */
  bladeB: number;
  /** Turn about the vertical axis, in whole turns. */
  turn: number;
  /** Somersault in radians, positive = forward. */
  flip: number;
  /** How far the body is drawn above the ground. Hitboxes don't move. */
  lift: number;
  /** 0 weapons in hand, 1 sheathed on the back. */
  stow: number;
  /** 0 sub-weapon at rest on the body, 1 drawn into the hands. */
  draw: number;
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
  /** Cosine and sine of the body's turn. 1 and 0 when side on. */
  cos: number; sin: number;
  /** Weapon angle and foreshortening as seen on screen. */
  blade: number; bladeB: number; reach: number; reachB: number;
  /** Negative while the main weapon is on the far side of the body. */
  bladeDepth: number;
  torso: number;
}

const along = (from: Point, angle: number, length: number): Point =>
  ({ x: from.x + Math.sin(angle) * length, y: from.y + Math.cos(angle) * length });

/** Two-bone inverse kinematics. `bend` picks which way the middle joint points. */
function reach(root: Point, target: Point, a: number, b: number, bend: 1 | -1): [number, number] {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const d = Math.min(a + b - 0.01, Math.max(Math.abs(a - b) + 0.01, Math.hypot(dx, dy)));
  const upper = Math.atan2(dx, dy) + bend * Math.acos((a * a + d * d - b * b) / (2 * a * d));
  const joint = along(root, upper, a);
  return [upper, Math.atan2(target.x - joint.x, target.y - joint.y)];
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
  // Turning the shoulders brings the far one forward and takes the near one back.
  const shoulder = onTorso(5 - p.twist * 4, 26);
  const elbow = along(shoulder, p.shoulder, upperArm);
  const hand = along(elbow, p.shoulder + p.elbow, forearm);
  const shoulderB = onTorso(-5 + p.twist * 4, 26);
  let [upperB, forearmB] = [p.shoulderB, p.shoulderB + p.elbowB];
  if (grip !== null) {
    const target = { x: hand.x - Math.cos(p.blade) * grip, y: hand.y - Math.sin(p.blade) * grip };
    [upperB, forearmB] = reach(shoulderB, target, upperArm, forearm, -1);
  }
  const elbowB = along(shoulderB, upperB, upperArm);
  // Legs are posed first, then the hips shift while the feet stay where they were put.
  const leg = (offset: number, t: number, k: number) => {
    const from = { x: hip.x + offset * width, y: hip.y };
    const ankle = along(along(from, t, thigh), t - k, shin);
    const moved = { x: from.x + p.sway, y: from.y };
    const [upper] = reach(moved, ankle, thigh, shin, 1);
    const knee = along(moved, upper, thigh);
    return { from: moved, knee, ankle: along(knee, Math.atan2(ankle.x - knee.x, ankle.y - knee.y), shin) };
  };
  const front = leg(3, p.thighF, p.kneeF);
  const back = leg(-4, p.thighB, p.kneeB);
  const shift = (q: Point) => ({ x: q.x + p.sway, y: q.y });
  return turned(p, width, grip !== null, {
    hip: shift(hip), neck: shift(onTorso(0, BONES.torso)),
    shoulder: shift(shoulder), elbow: shift(elbow), hand: shift(hand),
    shoulderB: shift(shoulderB), elbowB: shift(elbowB), handB: shift(along(elbowB, forearmB, forearm)),
    hipF: front.from, knee: front.knee, ankle: front.ankle,
    hipB: back.from, kneeB: back.knee, ankleB: back.ankle,
    upperB, forearmB, width, height,
    cos: 1, sin: 0, blade: p.blade, bladeB: p.bladeB, reach: 1, reachB: 1, bladeDepth: 1, torso: p.lean,
  });
}

/** How far each joint sits to the near (+) or far (-) side of the spine. */
const SIDE = {
  shoulder: 6, elbow: 6, hand: 6, shoulderB: -6, elbowB: -6, handB: -6,
  hipF: 4, knee: 5, ankle: 6, hipB: -4, kneeB: -5, ankleB: -6, neck: 0, hip: 0,
} as const;

/**
 * Turns the whole figure about its own spine. Every joint swings round the axis with its
 * own depth, so shoulders, hips, feet and weapon travel separately instead of the
 * finished drawing being squashed like a card.
 */
function turned(p: Pose, width: number, gripped: boolean, j: Joints): Joints {
  const yaw = p.turn * Math.PI * 2;
  const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)];
  if (Math.abs(sin) < 1e-4 && cos > 0) return j;
  const axis = j.hip.x;
  const forward = j.hand.x - axis;
  for (const key of Object.keys(SIDE) as (keyof typeof SIDE)[]) {
    // Two hands on one hilt stay together.
    const side = (gripped && (key === 'hand' || key === 'handB') ? Math.sign(SIDE[key]) : SIDE[key]) * width;
    j[key] = { x: axis + (j[key].x - axis) * cos - side * sin, y: j[key].y };
  }
  const project = (angle: number) => {
    const [x, y] = [Math.cos(angle) * cos, Math.sin(angle)];
    return [Math.atan2(y, x), Math.max(0.35, Math.hypot(x, y))];
  };
  [j.blade, j.reach] = project(p.blade);
  [j.bladeB, j.reachB] = project(p.bladeB);
  j.bladeDepth = (forward + Math.cos(p.blade) * 40) * sin + 6 * cos;
  j.torso = Math.atan2(Math.sin(p.lean) * cos, Math.cos(p.lean));
  j.cos = cos;
  j.sin = sin;
  return j;
}

/** Thigh and knee angles that put the ankle at (x, y) from the hip, before body scaling. */
export function legAngles(x: number, y: number): [thigh: number, knee: number] {
  const [thigh, shin] = reach({ x: 0, y: 0 }, { x, y }, BONES.thigh, BONES.shin, 1);
  return [thigh, thigh - shin];
}
