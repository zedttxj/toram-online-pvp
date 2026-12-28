/**
 * Katana motion, used only by the Katana class. The poses are our own choreography.
 * Taken from Toram frames: the upright neutral with the blade at the hip, the low
 * forward crouch and the held low finish (see docs/katana/skill-research.md).
 */
import { type AnimState, depth, type Target } from './animation';
import type { Pose } from './skeleton';

type Keys = Partial<Pose>;

/** Frames without fighting before the blade goes back in the scabbard. */
export const SHEATHE_AFTER = 120;

/** Middle guard: blade forward, point slightly up, weight even. */
export const READY: Keys = {
  lean: 0.04, thighF: 0.42, kneeF: 0.42, thighB: -0.4, kneeB: 0.28, shoulder: 0.55, elbow: 0.8, blade: -0.45,
};

/** Upright, right hand on the grip and left on the scabbard. */
export const sheathed = (breath: number): Keys => ({
  lean: 0.03 + breath * 0.015, thighF: 0.24, kneeF: 0.16, thighB: -0.22, kneeB: 0.12,
  shoulder: -0.05, elbow: 1.0, blade: -0.25, stow: 1,
});

const LOAD: Keys = { sway: -6, twist: -0.8, thighF: 0.5, kneeF: 0.6, thighB: -0.4, kneeB: 0.8 };
const DRIVE: Keys = { sway: 7, twist: 0.8, thighF: 0.9, kneeF: 1.0, thighB: -0.8, kneeB: 0.15 };
/** Low and wide with the weight forward. */
const CROUCH: Keys = { sway: 4, lean: 0.55, head: -0.3, thighF: 1.25, kneeF: 1.6, thighB: -0.8, kneeB: 0.9 };

/**
 * Putting the blade away over `u` = 0..1: the sword swings across toward the viewer,
 * turns, and slides into the scabbard from the other side.
 */
export function resheathe(u: number, breath: number): Keys {
  const home = sheathed(breath);
  if (u >= 1) return home;
  const turn = Math.sin(clamp(u) * Math.PI);
  return {
    ...home, stow: u < 0.75 ? 0 : 1,
    shoulder: -0.05 + 1.1 * turn, elbow: 1.0 + 0.5 * turn, blade: -0.25 + 2.9 * (1 - smooth(u / 0.75)),
    bladeYaw: 1.35 * turn, yaw: 1.0 * turn, twist: -0.6 * turn,
  };
}

type Swing = [windup: Keys, strike: Keys];

const KESA: Swing = [
  { ...LOAD, shoulder: 2.7, elbow: 0.8, blade: -2.4, lean: -0.08 },
  { ...DRIVE, shoulder: 0.9, elbow: 0.15, blade: 0.7, lean: 0.2, dx: 7 },
];
const RISING: Swing = [
  { ...LOAD, shoulder: 0.1, elbow: 0.35, blade: 2.0, lean: 0.3 },
  { ...DRIVE, shoulder: 2.3, elbow: 0.2, blade: -1.5, lean: -0.08, dx: 8 },
];
const REVERSE: Swing = [
  { ...LOAD, twist: 0.8, shoulder: 0.5, elbow: 1.8, blade: 2.9, lean: 0.12 },
  { ...DRIVE, twist: -0.6, shoulder: 1.6, elbow: 0.05, blade: -0.15, lean: 0.14, dx: 9 },
];
const DROP: Swing = [
  { ...LOAD, shoulder: 3.05, elbow: 0.9, blade: -3.0, lean: -0.25 },
  { ...DRIVE, kneeF: 1.45, shoulder: 0.75, elbow: 0.05, blade: 0.95, lean: 0.48, dx: 9 },
];
const thrust = (shoulder: number, blade: number, lean: number, dx: number): Swing => [
  { ...LOAD, twist: -0.9, shoulder: -0.55, elbow: 2.1, blade, lean: lean - 0.25, dx: dx - 16 },
  { ...DRIVE, thighF: 1.1, shoulder, elbow: 0, blade, lean, dx },
];
/** Hip draw: coiled over the scabbard, then the arm fully out. */
const DRAW: Swing = [
  { ...CROUCH, sway: -5, twist: -1, shoulder: -0.1, elbow: 1.2, blade: -0.25, dx: -4, stow: 1 },
  { ...DRIVE, thighF: 1.25, thighB: -0.95, kneeB: 0.1, shoulder: 1.75, elbow: 0, blade: -0.2, lean: 0.34, dx: 20, stow: 0 },
];

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
const snap = (t: number) => 1 - (1 - clamp(t)) ** 3;

function blend(a: Pose, b: Pose, t: number): Pose {
  const out = { ...a };
  for (const k of Object.keys(out) as (keyof Pose)[]) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
}

interface Move {
  /** One per hit, in order. */
  cuts: Swing[];
  /** Where the body settles once the last cut is done. */
  finish?: Keys;
}

const MOVES: Record<string, Move> = {
  zantei: { cuts: [KESA, RISING, REVERSE, DROP] },
  zantei_counter: { cuts: [DRAW], finish: { ...CROUCH, shoulder: 1.9, elbow: 0, blade: -0.3 } },
  // High, middle, low, ending in the crouch.
  triple_thrust: {
    cuts: [thrust(1.95, -0.3, 0.18, 12), thrust(1.55, 0, 0.32, 17), thrust(1.05, 0.25, 0.5, 21)],
    finish: { ...CROUCH, shoulder: 1.2, elbow: 0.1, blade: 0.1, dx: 8 },
  },
  // Four different lines.
  tenryu: { cuts: [REVERSE, RISING, KESA, thrust(1.55, 0, 0.32, 16)] },
  // Advances a little further with each cut.
  kasumisetsu: { cuts: [KESA, REVERSE, RISING, DROP].map(([w, s], i) => [w, { ...s, dx: 6 + i * 5 }] as Swing) },
  garyou: {
    cuts: [[
      { ...LOAD, sway: -9, shoulder: 3.1, elbow: 0.7, blade: -3.3, lean: -0.36, head: -0.15, shoulderB: 2.8 },
      { ...DRIVE, sway: 10, thighF: 1.25, kneeF: 1.6, shoulder: 0.55, elbow: 0, blade: 1.05, lean: 0.62, dx: 14 },
    ]],
  },
};

type Attack = NonNullable<AnimState['attack']>;

/** Frames a cut starts before its hit lands, so contact and damage agree. */
const LEAD = 3;

function shadowless(a: Attack, t: number, ready: Pose): Target {
  const rest: Pose = { ...ready, ...sheathed(0) };
  if (t < 0) return { pose: blend(ready, { ...ready, ...DRAW[0] }, smooth(a.frame / (a.startup * 0.6))), snap: 0.6, cutting: false };
  // One cut faster than the eye, then a slow resheathe while the hits arrive.
  if (t < 6) return { pose: blend({ ...ready, ...DRAW[0], stow: 0 }, { ...ready, ...DRAW[1] }, snap((t + 1) / 3)), snap: 0.95, cutting: true };
  const out: Pose = { ...ready, ...DRAW[1] };
  const putting: Pose = { ...ready, ...CROUCH, lean: 0.2, shoulder: 0.5, elbow: 1.6, blade: -0.25 };
  if (t < 18) return { pose: blend(out, putting, smooth((t - 6) / 12)), snap: 0.5, cutting: false };
  return { pose: blend({ ...putting, stow: 1 }, rest, smooth((t - 18) / (a.active - 18))), snap: 0.4, cutting: false };
}

function divine(a: Attack, t: number, ready: Pose): Target {
  const coil: Pose = { ...ready, ...DRAW[0], lean: 0.7, kneeF: 1.9, kneeB: 1.3 };
  if (t < 0) return { pose: blend({ ...ready, ...sheathed(0) }, coil, smooth(a.frame / 14)), snap: 0.55, cutting: false };
  const wide: Pose = { ...ready, ...DRAW[1], shoulder: 2.0, blade: -0.7, dx: 24 };
  // The blade is held low and diagonal while the cuts hang in the air.
  const low: Pose = { ...ready, ...CROUCH, lean: 0.34, thighF: 1.4, thighB: -1.05, kneeB: 0.35, shoulder: 0.35, elbow: 0.1, blade: 0.75, dx: 22 };
  if (t < a.active) {
    return { pose: { ...blend({ ...coil, stow: 0 }, wide, snap(t / (a.active * 0.6))), turn: smooth(t / a.active) }, snap: 0.95, cutting: true };
  }
  const back = (t - a.active) / a.recovery;
  if (back < 0.75) return { pose: { ...low, turn: 1 }, snap: 0.45, cutting: back < 0.1 };
  return { pose: { ...blend(low, { ...ready, ...sheathed(0) }, smooth((back - 0.75) / 0.25)), turn: 1 }, snap: 0.45, cutting: false };
}

/** Null for sub-weapon and support skills, which keep the shared animation. */
export function attack(a: Attack, ready: Pose): Target | null {
  const t = a.frame - a.startup;
  if (a.id === 'shadowless') return shadowless(a, t, ready);
  if (a.id === 'divine_slash') return divine(a, t, ready);
  const move = MOVES[a.id];
  if (!move) return null;
  const at = a.at ?? [0];
  const open: Pose = { ...ready, ...move.cuts[0][0] };
  const first = at[0] - LEAD;
  if (t < first) {
    // Gather, then hold still until the cut.
    return { pose: blend(ready, open, smooth(a.frame / ((a.startup + first) * 0.65))), snap: 0.55, cutting: false };
  }
  const end = at[at.length - 1] + 4;
  if (t < Math.max(a.active, end)) {
    let i = 0;
    while (i + 1 < at.length && t >= at[i + 1] - LEAD) i++;
    // Kasumisetsu's extra hit, with Tenryu's buff, is a full turning cut.
    const extra = i >= move.cuts.length;
    const [windup, strike] = extra ? KESA : move.cuts[i];
    const local = (t - (at[i] - LEAD) + 1) / 5;
    const [wound, struck] = [{ ...ready, ...windup }, { ...ready, ...strike }];
    const pose = blend(wound, struck, snap(local));
    Object.assign(pose, depth(wound, struck, snap(local), pose));
    if (extra) pose.turn = smooth(local / 1.6);
    return { pose, snap: 0.92, cutting: local < 1.6 };
  }
  const last: Pose = { ...ready, ...move.cuts[move.cuts.length - 1][1] };
  const held: Pose = move.finish ? { ...ready, ...move.finish } : last;
  const back = clamp((t - Math.max(a.active, end)) / Math.max(1, a.active + a.recovery - Math.max(a.active, end)));
  const turn = at.length > move.cuts.length ? 1 : 0;
  // Settle into the finish, hold it, then return to guard.
  const pose = back < 0.55 ? blend(last, held, smooth(back / 0.25)) : blend(held, ready, smooth((back - 0.55) / 0.45));
  return { pose: { ...pose, turn }, snap: 0.55, cutting: false };
}

/** Diagonal and rising cuts in turn. */
export function autoAttack(frame: number, swing: number, ready: Pose): Target {
  const [windup, strike] = swing % 2 ? RISING : KESA;
  const wound: Pose = { ...ready, ...windup };
  const struck: Pose = { ...ready, ...strike };
  const t = snap((frame - 1) / 4);
  const swung = blend(wound, struck, t);
  return {
    pose: frame < 2 ? wound : { ...swung, ...depth(wound, struck, t, swung) },
    snap: 0.8, cutting: frame >= 2 && frame < 8,
  };
}
