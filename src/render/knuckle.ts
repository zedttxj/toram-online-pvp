/**
 * Knuckles, used only by the Knuckles class. Full-body keyframes: hips and feet move
 * first, then torso, shoulders and fists. Reasoning in docs/knuckle/.
 *
 * The near arm (`shoulder`) is the lead arm and jabs; the far arm (`shoulderB`) is the
 * power hand. Positive `twist` drives the far shoulder forward.
 */
import { type AnimState, chain, mix, type Target } from './animation';
import type { Pose } from './skeleton';

type Keys = Partial<Pose>;
type Attack = NonNullable<AnimState['attack']>;
/** `snap` drives in with the body-order lag, `ease` settles, `cut` accelerates into contact. */
type Ease = 'snap' | 'ease' | 'cut';
type Key = [frame: number, pose: Keys, ease?: Ease];

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));

/** Side-on, weight low and between the feet, fists up. After the stance at 0:12.9. */
export const GUARD: Keys = { chest: 0.16, pelvis: -0.2,
  lean: 0.14, head: -0.08, sway: 0, twist: -0.15, thighF: 0.55, kneeF: 0.6, thighB: -0.5, kneeB: 0.45,
  shoulder: 0.75, elbow: 1.65, shoulderB: 0.3, elbowB: 2.05,
};

// ---- Punches -------------------------------------------------------------------------------

const JAB_LOAD: Keys = { chest: 0.1, pelvis: -0.35, sway: -3, twist: 0.25, lean: 0.1, shoulder: 0.35, elbow: 2.3 };
const JAB: Keys = { chest: 0.18, pelvis: 0.45, plant: 1,
  sway: 6, twist: -0.55, lean: 0.22, dx: 7, thighF: 0.82, kneeF: 0.8, thighB: -0.6, kneeB: 0.2,
  shoulder: 1.52, elbow: 0.03, shoulderB: 0.15, elbowB: 2.35,
};
const CROSS_LOAD: Keys = { chest: -0.05, pelvis: -0.9, plant: 1,
  sway: -6, twist: -0.75, lean: 0.02, thighF: 0.5, kneeF: 0.55, thighB: -0.35, kneeB: 0.85,
  shoulder: 1.15, elbow: 1.0, shoulderB: -0.45, elbowB: 2.35,
};
const CROSS: Keys = { chest: 0.38, pelvis: 1, plant: 1,
  sway: 10, twist: 1, lean: 0.32, head: -0.2, dx: 11, thighF: 1.0, kneeF: 0.95, thighB: -0.85, kneeB: 0.02,
  shoulder: 0.3, elbow: 2.35, shoulderB: 1.56, elbowB: 0.02,
};
const HOOK_LOAD: Keys = { chest: 0.15, pelvis: 0.8, plant: 1, sway: -2, twist: 0.85, lean: 0.16, shoulder: -0.25, elbow: 1.65, shoulderB: 1.0, elbowB: 1.6 };
const HOOK: Keys = { chest: 0.22, pelvis: -0.9, plant: 1,
  sway: 6, twist: -1, lean: 0.2, dx: 8, thighF: 0.75, kneeF: 0.85, thighB: -0.55, kneeB: 0.3,
  shoulder: 1.6, elbow: 1.35, yaw: 0.5, shoulderB: -0.15, elbowB: 2.3,
};
const UPPER_LOAD: Keys = { chest: 0.45, pelvis: -0.7, plant: 1,
  sway: -3, twist: -0.6, lean: 0.48, head: -0.3, thighF: 1.05, kneeF: 1.45, thighB: -0.5, kneeB: 1.2,
  shoulder: 1.0, elbow: 1.5, shoulderB: -0.2, elbowB: 1.55,
};
const UPPER: Keys = { chest: -0.4, pelvis: 0.8,
  sway: 6, twist: 0.85, lean: -0.14, head: -0.3, lift: 7, dx: 9, thighF: 0.42, kneeF: 0.18, thighB: -0.35, kneeB: 0.06,
  shoulder: 0.1, elbow: 2.2, shoulderB: 2.15, elbowB: 1.0,
};
/** The line-through punch: rear leg, spine and arm make one straight drive. */
const PIERCE: Keys = { chest: 0.32, pelvis: 1, plant: 1,
  sway: 13, twist: 1, lean: 0.46, head: -0.4, dx: 15, thighF: 1.18, kneeF: 1.2, thighB: -1.05, kneeB: 0,
  shoulder: -0.5, elbow: 2.3, shoulderB: 1.57, elbowB: 0,
};

// ---- Kicks ---------------------------------------------------------------------------------

/** Lead knee up, weight fully on the rear leg. */
const CHAMBER_F: Keys = { chest: 0.22, pelvis: -0.3,
  sway: -5, twist: 0.2, lean: -0.1, thighF: 1.55, kneeF: 2.15, thighB: -0.12, kneeB: 0.28,
  shoulder: 0.65, elbow: 1.5, shoulderB: 0.5, elbowB: 1.8,
};
/** Front kick to the body: hips push through, torso leans back to balance. */
const FRONT_KICK: Keys = { chest: 0.3, pelvis: 0.9,
  sway: 8, twist: 0.1, lean: -0.36, head: 0.2, dx: 7, thighF: 1.5, kneeF: 0.04, thighB: -0.3, kneeB: 0.14,
  shoulder: -0.35, elbow: 0.9, shoulderB: 1.05, elbowB: 1.35,
};
/** The knee folds and turns over before a high kick. */
const CHAMBER_HIGH: Keys = { chest: 0.18, pelvis: 0.5,
  sway: 2, twist: 0.5, lean: -0.18, thighF: 1.25, kneeF: 2.3, thighB: -0.14, kneeB: 0.24,
  shoulder: 0.9, elbow: 1.3, shoulderB: -0.4, elbowB: 1.3,
};
/**
 * Roundhouse to the head: one leg holds everything, arms swing against it. Thrown with
 * the near leg, because from the side a far-leg kick disappears behind both bodies.
 */
const HIGH_KICK: Keys = { chest: 0.4, pelvis: 1,
  sway: 6, twist: 1, lean: -0.66, head: 0.4, dx: 8, thighF: 2.52, kneeF: 0.04, thighB: -0.14, kneeB: 0.14,
  shoulder: 1.15, elbow: 1.5, shoulderB: -1.05, elbowB: 0.5,
};
const BACK_KICK: Keys = { chest: 0.35, pelvis: -0.9,
  sway: 8, twist: -0.6, lean: -0.6, head: 0.35, dx: 12, thighF: 1.75, kneeF: 0.02, thighB: -0.15, kneeB: 0.28,
  shoulder: -0.9, elbow: 0.6, shoulderB: 1.3, elbowB: 1.0,
};
const KNEE: Keys = { chest: 0.38, pelvis: 0.8,
  sway: 8, twist: 0.6, lean: -0.22, dx: 10, lift: 22, thighF: 1.75, kneeF: 2.35, thighB: -0.55, kneeB: 0.9,
  shoulder: 0.8, elbow: 0.9, shoulderB: -0.5, elbowB: 1.0,
};
const FLYING_KICK: Keys = { chest: 0.3, pelvis: 0.6,
  sway: 6, twist: 0.3, lean: -0.55, head: 0.35, dx: 12, lift: 44, thighF: 1.62, kneeF: 0, thighB: 0.35, kneeB: 2.25,
  shoulder: -0.7, elbow: 0.7, shoulderB: 1.25, elbowB: 1.6,
};

const CROUCHED: Keys = { chest: 0.34, pelvis: 0,
  lean: 0.34, sway: 0, thighF: 0.95, kneeF: 1.35, thighB: -0.55, kneeB: 1.05,
  shoulder: 0.85, elbow: 1.55, shoulderB: 0.25, elbowB: 2.0,
};

// ---- Sequences -----------------------------------------------------------------------------

/** Interpolates the keys. Every key is completed from the guard stance. */
function track(ready: Pose, keys: Key[], frame: number): Pose {
  const full = (k: Keys): Pose => ({ ...ready, ...GUARD, ...k });
  let i = 0;
  while (i < keys.length - 1 && frame >= keys[i + 1][0]) i++;
  const [at, from] = keys[i];
  if (i === keys.length - 1) return full(from);
  const [next, to, ease = 'ease'] = keys[i + 1];
  const t = clamp((frame - at) / (next - at));
  if (ease === 'snap') return chain(full(from), full(to), t);
  return mix(full(from), full(to), ease === 'cut' ? t ** 2.2 : smooth(t));
}

/** Frames, from the start of the skill, on which each hit lands. */
const hits = (a: Attack): number[] => (a.at ?? []).map((t) => a.startup + t);
const length = (a: Attack): number => a.startup + a.active + a.recovery;

/**
 * Slide: load, push, glide, brake, and arrive already wound up for the rear hand.
 * The stages are our design; the footage shows the skill for about 0.1 s and no pose.
 */
function slide(a: Attack): Key[] {
  const end = length(a);
  const { from, to } = a.dashThrough ?? { from: 5, to: 19 };
  const at = (u: number) => from + (to - from) * u;
  return [
    [0, {}],
    [from - 1, { sway: -9, twist: -0.7, lean: 0.4, head: -0.25, thighF: 0.95, kneeF: 1.4, thighB: -0.35, kneeB: 1.35, shoulder: 0.95, elbow: 1.55, shoulderB: -0.55, elbowB: 2.25 }],
    [at(0.22), { sway: 11, twist: -0.8, lean: 0.7, head: -0.45, dx: 3, thighF: 1.25, kneeF: 0.7, thighB: -1.05, kneeB: 0.04, shoulder: 1.3, elbow: 1.15, shoulderB: -0.8, elbowB: 2.2 }, 'snap'],
    [at(0.58), { sway: 5, twist: -0.95, lean: 0.56, head: -0.4, dx: 2, thighF: 1.28, kneeF: 1.15, thighB: -1.12, kneeB: 0.5, shoulder: 1.25, elbow: 0.95, shoulderB: -0.7, elbowB: 2.35 }],
    // The lead leg straightens against the momentum and the torso comes up over it.
    [at(0.93), { sway: -8, twist: -0.75, lean: 0.02, head: -0.05, thighF: 1.02, kneeF: 0.28, thighB: -0.42, kneeB: 0.95, shoulder: 0.9, elbow: 1.5, shoulderB: -0.45, elbowB: 2.25 }],
    [end, { sway: -4, twist: -0.6, lean: 0.14, thighF: 0.75, kneeF: 0.7, thighB: -0.55, kneeB: 0.6, shoulder: 0.8, elbow: 1.6, shoulderB: -0.25, elbowB: 2.25 }],
  ];
}

/** Each strike starts where the last one left the body; none returns to guard between. */
function rush(a: Attack): Key[] {
  const [h0, h1, h2, h3, h4, h5] = hits(a);
  const end = length(a);
  return [
    [0, {}],
    [h0 - 3, JAB_LOAD],
    [h0, JAB, 'snap'],
    [h1 - 3, { ...CROSS_LOAD, sway: -1 }],
    [h1, CROSS, 'snap'],
    [h2 - 3, HOOK_LOAD],
    [h2, HOOK, 'snap'],
    [h3 - 3, CHAMBER_F],
    [h3, FRONT_KICK, 'snap'],
    [h4 - 3, UPPER_LOAD],
    [h4, UPPER, 'snap'],
    // The finisher needs its own wind-up: hips turn before the leg leaves the floor.
    [h4 + 4, CHAMBER_HIGH],
    [h5, HIGH_KICK, 'cut'],
    [h5 + 6, { ...HIGH_KICK, thighF: 2.6, lean: -0.7 }],
    [h5 + 12, CHAMBER_HIGH],
    [end, {}],
  ];
}

function tripleKick(a: Attack): Key[] {
  const [h0, h1, h2] = hits(a);
  const end = length(a);
  return [
    [0, {}],
    [h0 - 4, CHAMBER_F],
    [h0, FRONT_KICK, 'snap'],
    [h0 + 3, FRONT_KICK],
    [h1 - 5, CHAMBER_HIGH],
    [h1, HIGH_KICK, 'cut'],
    [h1 + 3, HIGH_KICK],
    // The kicking leg lands in front and the body keeps turning the same way.
    [h2 - 7, { ...CROUCHED, turn: 0.2, twist: 1, thighF: 0.4, kneeF: 0.9, thighB: 0.3, kneeB: 0.7 }],
    [h2 - 3, { ...CHAMBER_F, turn: 0.72, lean: -0.2 }],
    [h2, { ...BACK_KICK, turn: 1 }, 'snap'],
    [h2 + 8, { ...BACK_KICK, turn: 1, lean: -0.66 }],
    [h2 + 15, { ...CHAMBER_F, turn: 1 }],
    [end, { turn: 1 }],
  ];
}

function shellBreak(a: Attack): Key[] {
  const [h] = hits(a);
  const end = length(a);
  return [
    [0, {}],
    [h - 6, { ...CROSS_LOAD, sway: -10, lean: -0.06, twist: -1, kneeB: 1.15, thighF: 0.4 }],
    [h - 2, { ...CROSS_LOAD, sway: -10, lean: 0.04, twist: -1, kneeB: 1.2, thighF: 0.95, kneeF: 0.7 }],
    [h + 1, PIERCE, 'cut'],
    [h + 12, { ...PIERCE, sway: 14, lean: 0.5 }],
    [end, {}],
  ];
}

function sonicWave(a: Attack): Key[] {
  const [h = a.startup] = hits(a);
  const end = length(a);
  return [
    [0, {}],
    [h - 3, { sway: -9, twist: -0.8, lean: -0.08, thighF: 0.8, kneeF: 0.7, thighB: -0.55, kneeB: 1.2, shoulder: -0.35, elbow: 2.1, shoulderB: -0.7, elbowB: 2.2 }],
    // Both palms leave together.
    [h + 1, { sway: 10, twist: 0.25, lean: 0.3, dx: 7, head: -0.2, thighF: 1.05, kneeF: 1.1, thighB: -0.9, kneeB: 0.08, shoulder: 1.6, elbow: 0.06, shoulderB: 1.45, elbowB: 0.12 }, 'cut'],
    [h + 9, { sway: 6, twist: 0.2, lean: 0.24, dx: 4, thighF: 1.0, kneeF: 1.1, thighB: -0.85, kneeB: 0.15, shoulder: 1.5, elbow: 0.3, shoulderB: 1.35, elbowB: 0.35 }],
    [end, {}],
  ];
}

function floatingKick(a: Attack): Key[] {
  const [h0, h1] = hits(a);
  const end = length(a);
  return [
    [0, {}],
    [a.startup - 3, { ...CROUCHED, sway: -6, shoulder: -0.3, elbow: 1.0, shoulderB: -0.7, elbowB: 1.2 }],
    [a.startup + 1, { ...CHAMBER_F, lift: 14, lean: 0.2, thighB: -0.8, kneeB: 0.3 }, 'snap'],
    [h0, KNEE, 'snap'],
    [h1 - 4, { ...CHAMBER_F, lift: 46, thighB: 0.3, kneeB: 2.1, lean: -0.25 }],
    [h1, FLYING_KICK, 'cut'],
    [h1 + 7, { ...FLYING_KICK, lift: 24, lean: -0.45 }],
    [h1 + 13, { ...CROUCHED, lean: 0.4, sway: 3, dx: 6 }, 'cut'],
    [end, {}],
  ];
}

/** A deep sink, a kick straight up through the target, and the backflip it causes. */
function geyserKick(a: Attack): Key[] {
  const [h] = hits(a);
  const end = length(a);
  const flip = -Math.PI * 2;
  const tuck: Keys = { thighF: 1.7, kneeF: 2.0, thighB: 1.2, kneeB: 2.2, lean: 0.2, shoulder: 0.9, elbow: 1.4, shoulderB: 0.7, elbowB: 1.6 };
  return [
    [0, {}],
    [h - 6, { ...CROUCHED, lean: 0.55, sway: -4, thighF: 1.25, kneeF: 2.0, thighB: -0.4, kneeB: 1.95, shoulder: -0.55, elbow: 0.5, shoulderB: -0.95, elbowB: 0.5, head: -0.35 }],
    [h - 3, { ...CROUCHED, lean: 0.6, sway: -4, thighF: 1.3, kneeF: 2.1, thighB: -0.4, kneeB: 2.0, shoulder: -0.75, elbow: 0.4, shoulderB: -1.15, elbowB: 0.4, head: -0.35 }],
    [h, { sway: 7, twist: 0.3, lean: -0.6, head: 0.2, lift: 20, dx: 8, thighF: 2.65, kneeF: 0.04, thighB: -0.05, kneeB: 0.06, shoulder: -0.5, elbow: 0.4, shoulderB: -1.2, elbowB: 0.3 }, 'cut'],
    [h + 3, { lean: -0.75, lift: 34, flip: -0.9, thighF: 2.7, kneeF: 0.05, thighB: 0.4, kneeB: 1.0, shoulder: -0.7, shoulderB: -1.3 }],
    [h + 9, { ...tuck, lift: 50, flip: flip * 0.55 }],
    [h + 16, { ...tuck, lift: 26, flip: flip * 0.93, thighF: 0.9, kneeF: 0.9, thighB: -0.2 }],
    [h + 20, { ...CROUCHED, flip, lean: 0.45, kneeF: 1.6, kneeB: 1.3, shoulder: 0.5, elbow: 1.0 }],
    [end, { flip }],
  ];
}

/** Long low coil with the lead arm sighting (1:30.7), a leap (1:41.5), then everything into one fist. */
function goliath(a: Attack): Key[] {
  const [h] = hits(a);
  const end = length(a);
  const coil: Keys = {
    sway: -10, twist: -1, lean: 0.24, head: -0.15, thighF: 1.15, kneeF: 1.45, thighB: -0.95, kneeB: 1.05,
    shoulder: 1.45, elbow: 0.28, shoulderB: -1.55, elbowB: 1.35,
  };
  const smash: Keys = {
    sway: 13, twist: 1, lean: 0.78, head: -0.55, dx: 18, thighF: 1.3, kneeF: 1.6, thighB: -1.15, kneeB: 0.08,
    shoulder: -0.95, elbow: 1.0, shoulderB: 1.05, elbowB: 0,
  };
  return [
    [0, {}],
    [10, coil],
    // Held, still sinking: the weight reads before it moves.
    [h - 8, { ...coil, sway: -12, twist: -1, kneeF: 1.6, kneeB: 1.25, shoulderB: -1.75 }],
    [h - 3, { sway: 3, twist: -0.6, lean: -0.2, lift: 30, thighF: 1.45, kneeF: 2.0, thighB: -0.15, kneeB: 1.5, shoulder: 1.9, elbow: 0.4, shoulderB: -2.3, elbowB: 1.0 }, 'snap'],
    [h, smash, 'cut'],
    [h + 10, { ...smash, lean: 0.84, kneeF: 1.72, sway: 14 }],
    // Recovery starts in the hips; the arm comes home last.
    [h + 24, { ...CROUCHED, sway: 2, lean: 0.3, twist: 0.45, shoulderB: 0.9, elbowB: 0.8 }],
    [end, {}],
  ];
}

function energyControl(a: Attack): Key[] {
  const end = length(a);
  const shell: Keys = {
    sway: -4, twist: -0.2, lean: 0.06, thighF: 0.75, kneeF: 1.0, thighB: -0.65, kneeB: 0.85,
    shoulder: 1.35, elbow: 2.0, shoulderB: 1.1, elbowB: 2.25, head: 0.05,
  };
  return [[0, {}], [4, shell, 'snap'], [a.startup + a.active - 2, { ...shell, sway: -5, kneeF: 1.05 }], [end, {}]];
}

/** Steps inside: an elbow as the weight arrives, then the uppercut off the same hips. */
function energyCounter(a: Attack): Key[] {
  const [h] = hits(a);
  const end = length(a);
  return [
    [0, { sway: -5, lean: 0.06, twist: -0.3, shoulder: 1.35, elbow: 2.0, shoulderB: 1.1, elbowB: 2.25 }],
    [h - 4, UPPER_LOAD],
    [h + 1, UPPER, 'cut'],
    [h + 9, { ...UPPER, lift: 3, lean: -0.08 }],
    [end, {}],
  ];
}

/** Pursuit Step: tip forward off the rear leg, skim, and catch on the lead foot with the hand already loaded. */
function pursuit(a: Attack): Key[] {
  const end = length(a);
  return [
    [0, {}],
    [3, { sway: 10, lean: 0.75, head: -0.5, twist: -0.5, thighF: 1.45, kneeF: 1.5, thighB: -1.2, kneeB: 0.05, shoulder: 0.2, elbow: 1.9, shoulderB: -1.3, elbowB: 1.5 }, 'snap'],
    [9, { sway: 7, lean: 0.55, head: -0.4, twist: -0.7, lift: 6, thighF: 1.2, kneeF: 0.5, thighB: -0.7, kneeB: 1.6, shoulder: 1.2, elbow: 1.2, shoulderB: -0.8, elbowB: 2.1 }],
    [end - 2, { sway: -5, lean: 0.18, twist: -0.6, thighF: 1.0, kneeF: 0.95, thighB: -0.5, kneeB: 0.7, shoulder: 0.9, elbow: 1.5, shoulderB: -0.35, elbowB: 2.2 }],
    [end, {}],
  ];
}

/**
 * Chariot's charge: drop into a horse stance, draw the rear fist to the hip and keep
 * sinking. The deeper the stance, the more is stored, so the charge reads from the body.
 */
function chariot(a: Attack): Key[] {
  const coil: Keys = {
    sway: -7, twist: -0.85, lean: 0.12, head: -0.12, thighF: 1.0, kneeF: 1.15, thighB: -0.9, kneeB: 0.95,
    shoulder: 1.55, elbow: 0.25, shoulderB: -0.85, elbowB: 2.0,
  };
  const deep: Keys = { ...coil, sway: -11, twist: -1, lean: 0.2, thighF: 1.25, kneeF: 1.65, thighB: -1.05, kneeB: 1.4, shoulderB: -1.25, elbowB: 2.2 };
  const bob = Math.sin(a.frame / 4) * (a.frame / a.startup) * 0.04;
  return [[0, {}], [12, coil, 'snap'], [45, { ...coil, kneeF: 1.3 + bob, kneeB: 1.1 + bob }], [a.startup, { ...deep, kneeF: deep.kneeF! + bob, kneeB: deep.kneeB! + bob }]];
}

/** Chariot's release: the rear leg drives, the hips square, one fist carries the whole body down the line. */
function chariotRelease(a: Attack): Key[] {
  const [h] = hits(a);
  const end = length(a);
  const drive: Keys = {
    sway: 14, twist: 1, lean: 0.4, head: -0.35, dx: 16, thighF: 1.35, kneeF: 1.45, thighB: -1.15, kneeB: 0,
    shoulder: -0.8, elbow: 2.2, shoulderB: 1.57, elbowB: 0,
  };
  return [
    [0, { sway: -11, twist: -1, lean: 0.2, thighF: 1.2, kneeF: 1.5, thighB: -1.0, kneeB: 1.3, shoulder: 1.55, elbow: 0.25, shoulderB: -1.2, elbowB: 2.2 }],
    [h - 2, { sway: -4, twist: -0.5, lean: 0.24, thighF: 1.25, kneeF: 1.3, thighB: -1.1, kneeB: 0.5, shoulder: 1.2, elbow: 0.9, shoulderB: -0.6, elbowB: 2.0 }],
    [h, drive, 'cut'],
    [h + 14, { ...drive, sway: 15, lean: 0.44 }],
    [h + 22, { ...CROUCHED, sway: 4, twist: 0.5, shoulderB: 1.0, elbowB: 0.9 }],
    [end, {}],
  ];
}

/** Asura Aura: cross the arms and sink, then throw everything open as the arms behind unfold. */
function asura(a: Attack): Key[] {
  const end = length(a);
  const cross: Keys = {
    lean: 0.3, head: -0.4, sway: -2, thighF: 0.95, kneeF: 1.3, thighB: -0.75, kneeB: 1.1,
    shoulder: 1.1, elbow: 2.45, shoulderB: 0.9, elbowB: 2.55,
  };
  const open: Keys = {
    lean: -0.28, head: 0.25, sway: 2, twist: 0.1, thighF: 0.85, kneeF: 0.55, thighB: -0.85, kneeB: 0.45,
    shoulder: 2.3, elbow: 0.75, shoulderB: -2.1, elbowB: 0.8,
  };
  return [[0, {}], [a.startup - 1, cross, 'snap'], [a.startup + 4, open, 'cut'], [a.startup + 12, { ...open, lean: -0.34 }], [end, {}]];
}

const SKILLS: Record<string, (a: Attack) => Key[]> = {
  pursuit_step: pursuit, chariot, chariot_release: chariotRelease, asura_aura: asura,
  slide, rush, triple_kick: tripleKick, shell_break: shellBreak, sonic_wave: sonicWave, floating_kick: floatingKick,
  geyser_kick: geyserKick, goliath_punch: goliath, energy_control: energyControl, energy_counter: energyCounter,
};

/** Null for skills this module doesn't own (sub-weapon and support skills). */
export function attack(a: Attack, ready: Pose): Target | null {
  const build = SKILLS[a.id];
  if (!build) return null;
  // Nearly unsmoothed, so contact is on screen on the frame it damages.
  return { pose: track(ready, build(a), a.frame), snap: 0.92, cutting: false };
}

/** The auto attack cycles jab, cross, hook, low kick. It lands at once, so contact comes early. */
const AUTO: [load: Keys, strike: Keys][] = [
  [JAB_LOAD, JAB],
  [CROSS_LOAD, CROSS],
  [HOOK_LOAD, HOOK],
  [CHAMBER_F, { ...FRONT_KICK, thighF: 1.15, lean: -0.22 }],
];

export function autoAttack(t: number, count: number, ready: Pose): Target {
  const [load, strike] = AUTO[count % AUTO.length];
  const full = (k: Keys): Pose => ({ ...ready, ...GUARD, ...k });
  const pose = t < 2 ? full(load) : t < 8 ? chain(full(load), full(strike), (t - 1) / 3) : mix(full(strike), full({}), (t - 8) / 5);
  return { pose, snap: 0.85, cutting: false };
}

/** Light on the feet: a small quick bounce, hips and fists riding on it. */
export function idle(clock: number): Keys {
  const beat = (1 - Math.cos(clock / 8)) / 2;
  return {
    ...GUARD,
    kneeF: GUARD.kneeF! + beat * 0.16, kneeB: GUARD.kneeB! + beat * 0.2, lean: GUARD.lean! + beat * 0.03,
    shoulder: GUARD.shoulder! - beat * 0.07, shoulderB: GUARD.shoulderB! - beat * 0.05,
    sway: Math.sin(clock / 16) * 2.5,
  };
}

/** Running keeps the run's legs; the arms pump bent and the torso leans in. */
export function run(sin: number, back: boolean): Keys {
  if (back) return { shoulder: 0.8, elbow: 1.65, shoulderB: 0.4, elbowB: 2.0, lean: 0.08, twist: -0.15 };
  return { shoulder: 0.15 - 0.85 * sin, elbow: 1.6, shoulderB: 0.15 + 0.85 * sin, elbowB: 1.6 };
}
