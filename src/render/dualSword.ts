/**
 * Dual Sword motion, used only by the Sword class with a Sub Sword.
 * Observed in Toram footage (see docs/animation-research/dual-sword.md): crossed
 * sheath after combat, blades trailing on the run, wide spread guard, whole-body
 * spin, somersault cut. How those map onto our skills is our own choice.
 */
import type { AnimState, Target } from './animation';
import type { Pose } from './skeleton';

type Keys = Partial<Pose>;

/** Frames of doing nothing before the swords go back on the back. */
export const SHEATHE_AFTER = 150;

/** Arms apart, one blade forward and low, the other back and high. */
export const READY: Keys = {
  lean: 0.14, thighF: 0.55, kneeF: 0.55, thighB: -0.55, kneeB: 0.35,
  shoulder: 0.95, elbow: 0.35, blade: 0.25, shoulderB: -1.0, elbowB: -0.35, bladeB: 3.45,
};

export const sheathed = (breath: number): Keys => ({
  lean: 0.02 + breath * 0.02, thighF: 0.14, kneeF: 0.06, thighB: -0.14, kneeB: 0.06,
  shoulder: 0.15, elbow: 0.2, shoulderB: -0.15, elbowB: 0.25, blade: 2.2, bladeB: 1.12, stow: 1,
});

/** Both blades held low and streaming behind. */
export const run = (sin: number): Keys => ({
  shoulder: -0.5 - 0.2 * sin, elbow: 0.35, blade: 2.75,
  shoulderB: -0.95 + 0.2 * sin, elbowB: 0.2, bladeB: 3.0,
});

export const DODGE: Keys = {
  lean: 0.8, head: -0.3, sway: 6, thighF: 1.1, kneeF: 1.4, thighB: -0.9, kneeB: 0.7,
  shoulder: -0.7, elbow: 0.3, blade: 2.8, shoulderB: -1.2, elbowB: 0.2, bladeB: 3.15,
};

/** Both blades crossed in front. */
export const BLOCK: Keys = {
  lean: -0.08, thighF: 0.55, kneeF: 0.8, thighB: -0.35, kneeB: 0.7,
  shoulder: 1.25, elbow: 1.0, blade: -1.0, shoulderB: 1.1, elbowB: 0.6, bladeB: -2.1,
};

const LOAD: Keys = { sway: -5, thighF: 0.45, kneeF: 0.55, thighB: -0.4, kneeB: 0.8 };
const DRIVE: Keys = { sway: 6, thighF: 0.85, kneeF: 0.9, thighB: -0.75, kneeB: 0.15 };

/** Near-hand cut: the far blade swings back as counterweight. */
const NEAR: [Keys, Keys] = [
  { ...LOAD, twist: -0.8, lean: -0.05, shoulder: 2.6, elbow: 0.8, blade: -2.3, shoulderB: 0.9, elbowB: 0.5, bladeB: -0.2 },
  { ...DRIVE, twist: 0.8, lean: 0.3, dx: 7, shoulder: 0.9, elbow: 0.15, blade: 0.65, shoulderB: -1.2, elbowB: -0.2, bladeB: 3.3 },
];
/** Far-hand cut, the mirror of NEAR in timing. */
const FAR: [Keys, Keys] = [
  { ...LOAD, twist: 0.8, lean: -0.05, shoulderB: 2.5, elbowB: 0.8, bladeB: -2.3, shoulder: 0.9, elbow: 0.5, blade: -0.2 },
  { ...DRIVE, twist: -0.8, lean: 0.3, dx: 7, shoulderB: 1.15, elbowB: 0.1, bladeB: 0.5, shoulder: -0.9, elbow: 0.3, blade: 2.7 },
];
/** Both blades from crossed to flung wide. */
const CROSS: [Keys, Keys] = [
  { ...LOAD, lean: 0.25, shoulder: 2.1, elbow: 1.3, blade: -2.6, shoulderB: 1.9, elbowB: 1.3, bladeB: -2.2 },
  { ...DRIVE, lean: 0.12, dx: 8, shoulder: 1.1, elbow: 0, blade: 0.45, shoulderB: -1.4, elbowB: 0, bladeB: -2.75 },
];
/** Arms level and straight, for the turning cut. */
const SPREAD: Keys = {
  lean: 0.2, thighF: 0.75, kneeF: 0.85, thighB: -0.65, kneeB: 0.55,
  shoulder: 1.45, elbow: 0, blade: 0, shoulderB: -1.45, elbowB: 0, bladeB: 3.14,
};
/** Knees tucked, blades leading the rotation. */
const TUCK: Keys = {
  lean: 0.55, head: 0.3, thighF: 1.6, kneeF: 2.2, thighB: 1.2, kneeB: 2.2,
  shoulder: 2.3, elbow: 0.2, blade: -0.9, shoulderB: 2.0, elbowB: 0.2, bladeB: -1.3,
};

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));

function blend(a: Pose, b: Pose, t: number): Pose {
  const out = { ...a };
  for (const k of Object.keys(out) as (keyof Pose)[]) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
}

/** One hit's worth of motion; `t` runs 0 to 1 across that hit. */
type Beat = (t: number, ready: Pose) => Pose;

const cut = ([windup, strike]: [Keys, Keys], speed = 1.8): Beat => (t, ready) =>
  blend({ ...ready, ...windup }, { ...ready, ...strike }, 1 - (1 - clamp(t * speed)) ** 3);

const spin: Beat = (t, ready) => ({ ...ready, ...SPREAD, turn: smooth(t) });

const somersault: Beat = (t, ready) => {
  // Tuck while airborne, open out into a two-blade chop on landing.
  const land = smooth((t - 0.7) / 0.3);
  const air = blend({ ...ready, ...TUCK }, { ...ready, ...CROSS[1], lean: 0.45, kneeF: 1.4, kneeB: 0.8 }, land);
  return { ...air, flip: Math.PI * 2 * smooth(t / 0.85), lift: Math.sin(Math.PI * clamp(t)) * 46 };
};

/** Spring up with one blade high, land low with both flung wide. */
const leap: Beat = (t, ready) => {
  const up: Pose = { ...ready, ...TUCK, lean: -0.1, head: 0, thighB: -0.3, shoulder: 2.8, blade: -1.9, shoulderB: -1.2, elbowB: 0.2, bladeB: 3.4 };
  const down: Pose = { ...ready, ...CROSS[1], lean: 0.5, kneeF: 1.5, kneeB: 0.9 };
  return { ...blend(up, down, smooth((t - 0.45) / 0.35)), lift: Math.sin(Math.PI * clamp(t / 0.8)) * 54 };
};

/** A backward spring, arms following the throw. */
const hop: Beat = (t, ready) => ({
  ...ready, ...SPREAD, lean: -0.15, shoulder: 1.6, blade: 0.1, shoulderB: -1.0, bladeB: 3.3,
  lift: Math.sin(Math.PI * clamp(t)) * 24,
});

/** Both blades raised overhead. */
const raise: Beat = (t, ready) => blend(ready, {
  ...ready, lean: -0.15, head: -0.25, shoulder: 2.9, elbow: 0.2, blade: -1.9, shoulderB: 2.7, elbowB: 0.3, bladeB: -1.25,
}, smooth(t * 2));

/** Where a skill gathers itself, if not at its first beat's opening pose. */
const OPENING: Record<string, Beat> = { shining_cross: (_, ready) => raise(1, ready) };

const SKILLS: Record<string, Beat[]> = {
  spinning_slash: [spin, spin],
  aerial_cut: [leap],
  phantom_slash: [cut(CROSS, 2.6), cut(NEAR, 2.6), cut(FAR, 2.6)],
  shining_cross: [cut(CROSS, 2.4), cut(CROSS, 1.2)],
  lunar_misfortune: [cut(NEAR), cut(FAR)],
  lunar_retreat: [hop],
  storm_reaper: [cut(CROSS, 2.6)],
  saber_aura: [raise],
  trigger_slash: [cut(NEAR)],
  arcane_cross: [cut(CROSS), somersault],
  twin_blades: [cut(NEAR), cut(FAR), cut(CROSS), spin],
};

/** Null for support skills, which keep the shared animation. */
export function attack(a: NonNullable<AnimState['attack']>, ready: Pose): Target | null {
  const beats = SKILLS[a.id];
  if (!beats) return null;
  const t = a.frame - a.startup;
  if (t < 0) {
    // Gather into the first beat's opening pose.
    return { pose: blend(ready, (OPENING[a.id] ?? beats[0])(0, ready), smooth(a.frame / (a.startup * 0.8))), snap: 0.55, cutting: false };
  }
  if (t < a.active) {
    const length = a.active / beats.length;
    const i = Math.min(beats.length - 1, Math.floor(t / length));
    const local = (t - i * length + 1) / length;
    const pose = beats[i](local, ready);
    if (i === 0) return { pose, snap: 0.92, cutting: true };
    // Flow out of the last strike's finish instead of jumping to the next wind-up.
    const carried = blend(beats[i - 1](1, ready), pose, smooth(local * 2.5));
    return { pose: { ...carried, turn: pose.turn, flip: pose.flip, lift: pose.lift }, snap: 0.92, cutting: true };
  }
  const end = beats[beats.length - 1](1, ready);
  const back = (t - a.active) / Math.max(1, a.recovery);
  const rest = { ...ready, turn: end.turn, flip: end.flip };
  // Hold the finish, then settle back into the guard.
  return { pose: blend(end, rest, smooth((back - 0.3) / 0.7)), snap: 0.5, cutting: back < 0.1 };
}

/**
 * Four visual strikes: one hand, the other, both, then a turning cut. Combat has
 * already resolved its hits, so none of these strikes registers anything.
 */
export function autoAttack(frame: number, length: number, swing: number, ready: Pose): Target {
  const [first, second] = swing % 2 ? [FAR, NEAR] : [NEAR, FAR];
  const beats = [cut(first), cut(second), cut(CROSS), spin];
  const each = length / beats.length;
  const i = Math.min(beats.length - 1, Math.floor(frame / each));
  return { pose: beats[i]((frame - i * each + 1) / each, ready), snap: 0.85, cutting: frame > 0 && frame < length - 1 };
}
