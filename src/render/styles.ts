/**
 * How each weapon moves: key poses and timing. Sources and reasoning are in
 * docs/animation-research/. Add a class or attack style here; animation.ts only plays them.
 */
import type { ClassId } from '../core/types';
import type { FxStyle } from '../data/fx';
import type { Pose } from './skeleton';

export type Keys = Partial<Pose>;
/** Anticipation and contact keys. Follow-through is derived from the two. */
export type Swing = [windup: Keys, strike: Keys];

export interface MoveStyle {
  /** Share of startup spent reaching the wind-up; the rest is a held coil. */
  coil: number;
  /** Share of each active beat spent cutting. Smaller reads sharper. */
  cut: number;
  /** How far momentum carries past contact. */
  overshoot: number;
  /** Share of recovery held in the follow-through before standing up. */
  hold: number;
  /** Idle breathing and weight shift. */
  breath: number;
  shift: number;
}

export const MOVE_STYLES: Record<ClassId, MoveStyle> = {
  // Long stillness, a very fast cut, a firm stop and a held finish.
  katana: { coil: 0.6, cut: 0.4, overshoot: 0.06, hold: 0.45, breath: 0.7, shift: 0.6 },
  sword: { coil: 0.75, cut: 0.55, overshoot: 0.12, hold: 0.2, breath: 1, shift: 1.2 },
  // Slow to load, hard to stop.
  twohand: { coil: 0.9, cut: 0.6, overshoot: 0.24, hold: 0.4, breath: 1.5, shift: 0.8 },
  halberd: { coil: 0.8, cut: 0.75, overshoot: 0.2, hold: 0.25, breath: 1, shift: 1 },
  mage: { coil: 0.95, cut: 0.6, overshoot: 0.08, hold: 0.35, breath: 1.2, shift: 0.5 },
  bowgun: { coil: 0.55, cut: 0.2, overshoot: 0, hold: 0.6, breath: 0.4, shift: 0.15 },
  knuckle: { coil: 0.7, cut: 0.4, overshoot: 0.08, hold: 0.25, breath: 1, shift: 1.2 },
  marksman: { coil: 0.7, cut: 0.25, overshoot: 0, hold: 0.55, breath: 0.5, shift: 0.2 },
};

/** Weight back over the rear foot, then forward onto the lead foot. */
const LOAD: Keys = { sway: -6, twist: -0.8, thighF: 0.42, kneeF: 0.5, thighB: -0.35, kneeB: 0.75 };
const DRIVE: Keys = { sway: 7, twist: 0.8, thighF: 0.85, kneeF: 0.95, thighB: -0.75, kneeB: 0.12 };

const KESA: Swing = [
  { ...LOAD, shoulder: 2.6, elbow: 0.8, blade: -2.45, lean: -0.08 },
  // The back stays nearly upright: the hips deliver the cut, not a bow from the waist.
  { ...DRIVE, shoulder: 0.95, elbow: 0.2, blade: 0.65, lean: 0.2, dx: 7 },
];
const RISING: Swing = [
  { ...LOAD, shoulder: 0.1, elbow: 0.35, blade: 1.8, lean: 0.3 },
  { ...DRIVE, shoulder: 2.25, elbow: 0.2, blade: -1.45, lean: -0.08, dx: 8 },
];
const CUT: Swing = [
  { ...LOAD, shoulder: 2.5, elbow: 1.0, blade: -2.2, lean: -0.1, shoulderB: 1.1, elbowB: 1.0 },
  { ...DRIVE, shoulder: 1.05, elbow: 0.25, blade: 0.5, lean: 0.3, dx: 8, shoulderB: -0.5, elbowB: 1.1 },
];
const BACKHAND: Swing = [
  { ...LOAD, twist: 0.7, shoulder: 0.5, elbow: 1.7, blade: 2.5, lean: 0.15 },
  { ...DRIVE, twist: -0.5, shoulder: 1.65, elbow: 0.1, blade: -0.35, lean: 0.12, dx: 8 },
];
const OVERHEAD: Swing = [
  { ...LOAD, sway: -8, shoulder: 3.05, elbow: 0.95, blade: -3.0, lean: -0.34, head: -0.15, kneeF: 0.3, kneeB: 0.6 },
  { sway: 9, twist: 0.9, thighF: 1.15, kneeF: 1.5, thighB: -0.75, kneeB: 0.6, shoulder: 0.65, elbow: 0.1, blade: 1.0, lean: 0.62, dx: 6 },
];
const WIDE: Swing = [
  { ...LOAD, sway: -8, twist: -1, shoulder: -0.5, elbow: 1.2, blade: 2.8, lean: -0.05 },
  { ...DRIVE, sway: 9, twist: 1, kneeF: 1.2, shoulder: 1.6, elbow: 0.15, blade: -0.15, lean: 0.34, dx: 8 },
];
const REAP: Swing = [
  { ...LOAD, twist: -1, shoulder: 2.8, elbow: 0.7, blade: -2.6, lean: -0.22 },
  { ...DRIVE, twist: 1, kneeF: 1.3, shoulder: 0.8, elbow: 0.15, blade: 0.8, lean: 0.45, dx: 8 },
];
const THRUST: Swing = [
  { ...LOAD, twist: -0.9, shoulder: -0.6, elbow: 2.1, blade: 0, lean: -0.1, dx: -5 },
  { ...DRIVE, thighF: 1.1, shoulder: 1.55, elbow: 0, blade: 0, lean: 0.34, dx: 16 },
];
const JAB: Swing = [
  { ...LOAD, shoulder: -0.4, elbow: 2.2, shoulderB: 0.8, elbowB: 1.8, blade: -0.9 },
  { ...DRIVE, shoulder: 1.55, elbow: 0.05, shoulderB: -0.5, elbowB: 1.6, blade: 0, lean: 0.25, dx: 11 },
];
const HOOK: Swing = [
  { ...LOAD, twist: -1, shoulder: 0.4, elbow: 1.8, shoulderB: -0.4, elbowB: 2.0, blade: -1.2 },
  { ...DRIVE, twist: 1, shoulder: -0.2, elbow: 1.4, shoulderB: 1.6, elbowB: 0.05, blade: -1.2, lean: 0.28, dx: 11 },
];
const CAST: Swing = [
  // Gather close with the weight back, then release from the hips.
  { sway: -6, twist: -0.6, shoulder: 2.3, elbow: 1.2, shoulderB: 0.9, elbowB: 2.0, blade: -1.75, lean: -0.16, head: -0.18, kneeF: 0.25, kneeB: 0.55 },
  { sway: 6, twist: 0.6, thighF: 0.6, kneeF: 0.6, thighB: -0.5, kneeB: 0.15, shoulder: 1.5, elbow: 0.1, shoulderB: 1.45, elbowB: 0.15, blade: -0.25, lean: 0.18, dx: 4 },
];
/** Feet and torso stay put; only the draw arm and a small recoil move. */
const STAND: Keys = { sway: 0, twist: -0.5, thighF: 0.45, kneeF: 0.15, thighB: -0.45, kneeB: 0.1, shoulder: 1.57, elbow: 0 };
const SHOOT: Swing = [
  { ...STAND, blade: 0, lean: -0.03, pull: 1 },
  { ...STAND, blade: 0.06, lean: -0.07, pull: 0, twist: -0.7, shoulderB: -1.75, elbowB: 2.9 },
];

/** Bowgun: level aim, then a short kick back. */
const AIM: Swing = [
  { ...STAND, blade: 0, lean: 0.04 },
  { ...STAND, blade: -0.18, lean: -0.1, shoulder: 1.75 },
];
/**
 * Halberd's own versions of the shared swings: big hip turn under a long arc, with the
 * chest left behind on the wind-up and curled over the haft at contact.
 */
const trunk = ([windup, strike]: Swing, chest: [number, number]): Swing => [
  { ...windup, pelvis: -1, chest: chest[0], plant: 1 },
  { ...strike, pelvis: 1, chest: chest[1], plant: 1 },
];
const HALBERD_WIDE = trunk(WIDE, [-0.38, 0.35]);
const HALBERD_REAP = trunk(REAP, [-0.55, 0.48]);
const HALBERD_THRUST = trunk(THRUST, [-0.3, 0.28]);

/** Successive hits of one attack alternate between these. */
export function swings(style: FxStyle, cls: ClassId): Swing[] {
  switch (style) {
    case 'thrust': case 'lance': return [cls === 'halberd' ? HALBERD_THRUST : THRUST];
    case 'fist': return [JAB, HOOK];
    case 'staff': case 'cast': return [CAST];
    case 'bow': return cls === 'marksman' ? [SHOOT] : cls === 'bowgun' ? [AIM] : [CAST];
    default:
      if (cls === 'twohand') return [OVERHEAD, WIDE];
      if (cls === 'halberd') return [HALBERD_WIDE, HALBERD_REAP];
      if (cls === 'sword') return [CUT, BACKHAND];
      return style === 'cleave' ? [OVERHEAD, RISING] : [KESA, RISING];
  }
}
