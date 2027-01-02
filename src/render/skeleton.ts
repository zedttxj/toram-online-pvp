/**
 * The jointed skeleton shared by every class and appearance. Pure math, facing right,
 * origin between the feet. Limb angles are measured from straight down, positive = forward.
 */
import { type Appearance, BULK_SCALES, HEIGHT_SCALES } from '../core/appearance';

export interface Pose {
  /** Pelvis turn over planted feet, -1 wound back to 1 driven through. 0 = as before. */
  pelvis: number;
  /** Upper torso bend on top of `lean`: negative arches back, positive curls over. */
  chest: number;
  /** 0 to 1: feet stay on the floor where the stance put them while `dx` moves the hips. */
  plant: number;
  /** 1 for classes on the waist-joint and hip-sink rig (Katana). 0 keeps the other behaviour. */
  weighted: number;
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
  /** Katana iai grip, 0..1: right hand on the sheathed hilt, left on the scabbard at the waist. */
  saya: number;
  /** Pixels of blade showing above the scabbard's mouth while it stays sheathed. */
  bare: number;
  /**
   * Depth, in radians out of the screen plane: positive is toward the viewer. A limb or
   * blade turned this way draws shorter, which is what gives the flat rig its 2.5D look.
   */
  yaw: number;
  yawB: number;
  bladeYaw: number;
  /** 0 held in the hand, 1 hovering on its own in front of the caster. */
  float: number;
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
  /** Drawn length of each arm and of the weapon, 1 = square to the viewer. */
  armScale: number; armScaleB: number; bladeScale: number;
}

/** How much of its length something shows when turned out of the screen plane. */
export const foreshorten = (yaw: number): number => Math.max(0.3, Math.abs(Math.cos(yaw)));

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

/**
 * `grip` is how far behind the main hand the off hand holds; null = free arm.
 * `bind` pulls the main hand in until the off hand can really reach the weapon.
 */
/** Which way the hilt points from the worn scabbard. */
export const SAYA_ANGLE = -0.25;
export const sayaMouth = (hip: Point): Point => ({ x: hip.x + 8, y: hip.y - 2 });
/** A point `d` pixels out from the scabbard's mouth, toward the pommel. */
export const sayaPoint = (mouth: Point, d: number): Point => ({
  x: mouth.x + Math.cos(SAYA_ANGLE) * d, y: mouth.y + Math.sin(SAYA_ANGLE) * d,
});

/** Most the hips drop to let planted feet keep their width. */
const MAX_SINK = 9;

/** How much of `dx` the back foot resists. Past this it drags along, as in a long lunge. */
const held = (dx: number): number => Math.max(-6, Math.min(6, dx));

export function solve(p: Pose, look: Appearance, grip: number | null, bind = false): Joints {
  const height = HEIGHT_SCALES[look.height];
  const width = BULK_SCALES[look.bulk];
  const [thigh, shin] = [BONES.thigh * height, BONES.shin * height];
  const drop = (t: number, k: number) => Math.cos(t) * thigh + Math.cos(t - k) * shin;
  // The lower foot always rests on the ground line, so bending the knees crouches.
  const hip = { x: p.dx, y: -BONES.foot - Math.max(drop(p.thighF, p.kneeF), drop(p.thighB, p.kneeB)) };
  // A wide planted stance sinks the hips until both feet reach the floor, as a lunge does.
  const planted = p.weighted > 0 ? Math.min(1, Math.max(0, p.plant)) : 0;
  if (planted > 0) {
    let lowest = hip.y;
    for (const [offset, t, k] of [[3, p.thighF, p.kneeF], [-4, p.thighB, p.kneeB]]) {
      const footX = hip.x + offset * width + Math.sin(t) * thigh + Math.sin(t - k) * shin - (offset < 0 ? held(p.dx) : 0) * planted;
      const jointX = hip.x + offset * width + p.sway - Math.sign(offset) * p.pelvis * 4 * width;
      const span = Math.sqrt(Math.max(0, (thigh + shin - 0.2) ** 2 - (footX - jointX) ** 2));
      lowest = Math.max(lowest, -BONES.foot - span);
    }
    // No further than this, or a very wide pose would sit down.
    hip.y += Math.min(MAX_SINK * height, lowest - hip.y) * planted;
  }
  // Katana (weighted) bends from a fixed waist joint; the other classes bend about a point under the ribs.
  const WAIST = 14;
  const onTorso = (x: number, up: number): Point => {
    if (p.weighted > 0) {
      const low = Math.min(up, WAIST) * height;
      const high = Math.max(0, up - WAIST) * height;
      const top = p.lean + p.chest;
      return {
        x: hip.x + x * width * Math.cos(top) + low * Math.sin(p.lean) + high * Math.sin(top),
        y: hip.y + x * width * Math.sin(top) - low * Math.cos(p.lean) - high * Math.cos(top),
      };
    }
    const q = {
      x: hip.x + x * width * Math.cos(p.lean) + up * height * Math.sin(p.lean),
      y: hip.y + x * width * Math.sin(p.lean) - up * height * Math.cos(p.lean),
    };
    // Above the waist the chest bends on its own, about a point just under the ribs.
    const waist = BONES.torso * 0.46;
    if (!p.chest || up <= waist) return q;
    const mx = hip.x + waist * height * Math.sin(p.lean), my = hip.y - waist * height * Math.cos(p.lean);
    const c = Math.cos(p.chest), s = Math.sin(p.chest);
    return { x: mx + (q.x - mx) * c - (q.y - my) * s, y: my + (q.x - mx) * s + (q.y - my) * c };
  };
  const [armScale, armScaleB, bladeScale] = [foreshorten(p.yaw), foreshorten(p.yawB), foreshorten(p.bladeYaw)];
  const [upperArm, forearm] = [BONES.upperArm * height * armScale, BONES.forearm * height * armScale];
  const [upperArmB, forearmLengthB] = [BONES.upperArm * height * armScaleB, BONES.forearm * height * armScaleB];
  // Turning the shoulders brings the far one forward and takes the near one back.
  const shoulder = onTorso(5 - p.twist * 4, 26 - p.twist * 1.5);
  let elbow = along(shoulder, p.shoulder, upperArm);
  let hand = along(elbow, p.shoulder + p.elbow, forearm);
  const shoulderB = onTorso(-5 + p.twist * 4, 26 + p.twist * 1.5);
  if (grip !== null) grip *= bladeScale;
  if (bind && grip !== null) {
    const span = upperArmB + forearmLengthB - 0.1;
    // Alternate between the two arms' limits; a few passes satisfy both.
    for (let i = 0; i < 12; i++) {
      const dx = hand.x - Math.cos(p.blade) * grip - shoulderB.x;
      const dy = hand.y - Math.sin(p.blade) * grip - shoulderB.y;
      const d = Math.hypot(dx, dy);
      if (d <= span) break;
      const pulled = { x: hand.x - (dx / d) * (d - span), y: hand.y - (dy / d) * (d - span) };
      const [upper, lower] = reach(shoulder, pulled, upperArm, forearm, -1);
      elbow = along(shoulder, upper, upperArm);
      hand = along(elbow, lower, forearm);
    }
  }
  let [upperB, forearmB] = [p.shoulderB, p.shoulderB + p.elbowB];
  if (grip !== null) {
    const target = { x: hand.x - Math.cos(p.blade) * grip, y: hand.y - Math.sin(p.blade) * grip };
    [upperB, forearmB] = reach(shoulderB, target, upperArmB, forearmLengthB, -1);
  }
  let elbowB = along(shoulderB, upperB, upperArmB);
  if (p.saya > 0) {
    // Reach for the scabbard itself, so the hands fit any stance and body size.
    const u = Math.min(1, p.saya);
    const toward = (from: Point, to: Point): Point => ({ x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u });
    const mouth = sayaMouth(hip);
    const [upper, lower] = reach(shoulder, toward(hand, sayaPoint(mouth, p.bare + 5)), upperArm, forearm, -1);
    elbow = along(shoulder, upper, upperArm);
    hand = along(elbow, lower, forearm);
    const off = along(elbowB, forearmB, forearmLengthB);
    [upperB, forearmB] = reach(shoulderB, toward(off, sayaPoint(mouth, -5)), upperArmB, forearmLengthB, -1);
    elbowB = along(shoulderB, upperB, upperArmB);
  }
  // Legs are posed first, then the hips shift while the feet stay where they were put.
  const leg = (offset: number, t: number, k: number) => {
    const from = { x: hip.x + offset * width, y: hip.y };
    const ankle = along(along(from, t, thigh), t - k, shin);
    let moved = { x: from.x + p.sway, y: from.y };
    if (p.weighted > 0) {
      // Clamped, because follow-through extrapolates pose values past their keys.
      const plant = Math.min(1, Math.max(0, p.plant));
      // The front foot steps with the body; the back foot holds its ground.
      if (offset < 0) ankle.x -= held(p.dx) * plant;
      ankle.y += (-BONES.foot - ankle.y) * plant;
      // Turning the pelvis carries the near hip back and the far hip forward, or the reverse.
      moved = { x: from.x + p.sway - Math.sign(offset) * p.pelvis * 4 * width, y: from.y };
      if (plant > 0) {
        // Past the deepest sink, draw the foot in along the floor rather than leave it hanging.
        const span = Math.sqrt(Math.max(0, (thigh + shin - 0.2) ** 2 - (ankle.y - moved.y) ** 2));
        const near = Math.min(moved.x + span, Math.max(moved.x - span, ankle.x));
        ankle.x += (near - ankle.x) * plant;
      }
    } else if (p.plant > 0) {
      ankle.x -= p.dx * p.plant;
      ankle.y += (-BONES.foot - ankle.y) * p.plant;
    }
    const [upper] = reach(moved, ankle, thigh, shin, 1);
    const knee = along(moved, upper, thigh);
    return { from: moved, knee, ankle: along(knee, Math.atan2(ankle.x - knee.x, ankle.y - knee.y), shin) };
  };
  const front = leg(3 - (p.weighted > 0 ? 0 : p.pelvis * 3), p.thighF, p.kneeF);
  const back = leg(-4 + (p.weighted > 0 ? 0 : p.pelvis * 3), p.thighB, p.kneeB);
  const shift = (q: Point) => ({ x: q.x + p.sway, y: q.y });
  return {
    hip: shift(hip), neck: shift(onTorso(0, BONES.torso)),
    shoulder: shift(shoulder), elbow: shift(elbow), hand: shift(hand),
    shoulderB: shift(shoulderB), elbowB: shift(elbowB), handB: shift(along(elbowB, forearmB, forearmLengthB)),
    hipF: front.from, knee: front.knee, ankle: front.ankle,
    hipB: back.from, kneeB: back.knee, ankleB: back.ankle,
    upperB, forearmB, width, height, armScale, armScaleB, bladeScale,
  };
}

/** Thigh and knee angles that put the ankle at (x, y) from the hip, before body scaling. */
export function legAngles(x: number, y: number): [thigh: number, knee: number] {
  const [thigh, shin] = reach({ x: 0, y: 0 }, { x, y }, BONES.thigh, BONES.shin, 1);
  return [thigh, thigh - shin];
}
