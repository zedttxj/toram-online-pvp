/**
 * Katana motion, used only by the Katana class. The poses are our own choreography.
 * Taken from Toram frames: the upright neutral with the blade at the hip, the low
 * forward crouch and the held low finish (see docs/katana/skill-research.md).
 */
import { type AnimState, chain, depth, followThrough, LAG, type Target } from './animation';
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
  plant: 1, lean: 0.03 + breath * 0.015, thighF: 0.24, kneeF: 0.16, thighB: -0.22, kneeB: 0.12,
  shoulder: -0.05, elbow: 1.0, blade: -0.25, stow: 1,
});

// pelvis: hips wound back or driven through. chest: arched back (-) or curled over (+).
// plant: how firmly the feet hold the floor while dx carries the body; less on lunges.
const LOAD: Keys = { pelvis: -0.85, chest: -0.36, plant: 1, sway: -6, twist: -0.8, thighF: 0.5, kneeF: 0.6, thighB: -0.4, kneeB: 0.8 };
const DRIVE: Keys = { pelvis: 0.95, chest: 0.33, plant: 1, sway: 7, twist: 0.8, thighF: 0.9, kneeF: 1.0, thighB: -0.8, kneeB: 0.15 };
/** Low and wide with the weight forward. */
const CROUCH: Keys = { pelvis: 0.3, chest: 0.26, plant: 1, sway: 4, lean: 0.55, head: -0.3, thighF: 1.25, kneeF: 1.6, thighB: -0.8, kneeB: 0.9 };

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
  { ...LOAD, shoulder: 2.7, elbow: 0.8, blade: -2.4, lean: -0.08, chest: -0.59 },
  { ...DRIVE, shoulder: 0.9, elbow: 0.15, blade: 0.7, lean: 0.2, chest: 0.52, dx: 7 },
];
const RISING: Swing = [
  { ...LOAD, shoulder: 0.1, elbow: 0.35, blade: 2.0, lean: 0.3, chest: 0.42 },
  { ...DRIVE, shoulder: 2.3, elbow: 0.2, blade: -1.5, lean: -0.08, chest: -0.55, dx: 8 },
];
const REVERSE: Swing = [
  { ...LOAD, twist: 0.8, shoulder: 0.5, elbow: 1.8, blade: 2.9, lean: 0.12, pelvis: 0.8, chest: 0.16 },
  { ...DRIVE, twist: -0.6, shoulder: 1.6, elbow: 0.05, blade: -0.15, lean: 0.14, pelvis: -0.7, chest: -0.26, dx: 9 },
];
const DROP: Swing = [
  { ...LOAD, shoulder: 3.05, elbow: 0.9, blade: -3.0, lean: -0.12, chest: -0.7 },
  { ...DRIVE, kneeF: 1.45, shoulder: 0.75, elbow: 0.05, blade: 0.95, lean: 0.38, chest: 0.62, dx: 9 },
];
const thrust = (shoulder: number, blade: number, lean: number, dx: number): Swing => [
  { ...LOAD, twist: -0.9, shoulder: -0.55, elbow: 2.1, blade, lean: lean - 0.25, chest: -0.33, plant: 1, dx: dx - 16 },
  { ...DRIVE, thighF: 1.1, shoulder, elbow: 0, blade, lean, chest: 0.26, plant: 1, dx },
];
/** Hip draw: coiled over the scabbard, then the arm fully out. */
const DRAW: Swing = [
  { ...CROUCH, sway: -5, twist: -1, shoulder: -0.1, elbow: 1.2, blade: -0.25, chest: 0.45, pelvis: -1, dx: -4, stow: 1 },
  { ...DRIVE, thighF: 1.25, thighB: -0.95, kneeB: 0.1, shoulder: 1.75, elbow: 0, blade: -0.2, lean: 0.34, chest: -0.42, pelvis: 1, plant: 1, dx: 20, stow: 0 },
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
      { ...LOAD, sway: -9, shoulder: 3.1, elbow: 0.7, blade: -3.3, lean: -0.18, chest: -0.7, pelvis: -1, head: -0.15, shoulderB: 2.8 },
      { ...DRIVE, sway: 10, thighF: 1.25, kneeF: 1.6, shoulder: 0.55, elbow: 0, blade: 1.05, lean: 0.46, chest: 0.65, pelvis: 1, plant: 1, dx: 14 },
    ]],
  },
};

type Attack = NonNullable<AnimState['attack']>;

/** Frames a cut starts before its hit lands, so contact and damage agree. */
const LEAD = 3;

/** Loads up without ever coming to rest: quick at first, still creeping at the end. */
const gather = (t: number) => clamp(t) * (1.7 - 0.7 * clamp(t));

/** The body keeps winding while it waits, hips back and chest turning away. */
function coil(ready: Pose, windup: Pose, u: number): Pose {
  const pose = blend(ready, windup, gather(u));
  pose.twist -= 0.14 * clamp(u);
  pose.sway -= 2.5 * clamp(u);
  return pose;
}

/**
 * From the last cut, out through the next wind-up and into its strike in one unbroken
 * curve, so consecutive cuts never stop between each other. Hips lead, blade trails.
 */
function through(from: Pose, windup: Pose, to: Pose, t: number): Pose {
  const out = { ...from };
  for (const k of Object.keys(out) as (keyof Pose)[]) {
    const lag = (LAG[k] ?? 0) * 0.6;
    const u = clamp((t - lag) / (1 - lag)) ** 1.25;
    // A control point past the wind-up, so the curve really reaches back to it.
    const bend = windup[k] + (windup[k] - (from[k] + to[k]) / 2) * 0.45;
    out[k] = (1 - u) ** 2 * from[k] + 2 * u * (1 - u) * bend + u * u * to[k];
  }
  return out;
}

/**
 * Iai, in the manner of a judgement cut: the right hand takes the hilt, the thumb
 * pushes a few inches of steel out, and it slides home again while the delayed cuts
 * arrive, clicking shut on the last. The scabbard never leaves the waist and the
 * blade never leaves the scabbard.
 */
function shadowless(a: Attack, t: number, ready: Pose): Target {
  const stance = (keys: Keys): Pose => ({ ...ready, ...sheathed(0), saya: 1, bare: 0, ...keys });
  const coiled = stance({ ...CROUCH, lean: 0.3, chest: 0.42, pelvis: -0.8, head: -0.05, sway: -3, twist: -0.7, dx: -2 });
  const released = stance({ ...CROUCH, lean: 0.34, chest: -0.23, pelvis: 0.5, head: 0.12, sway: 2, twist: -0.25, dx: 3 });
  if (t < 0) return { pose: blend(stance({ saya: 0 }), coiled, smooth(a.frame / (a.startup * 0.7))), snap: 0.6, cutting: false };

  const click = a.at?.[a.at.length - 1] ?? 26;
  // Out fast, held for the glint, eased most of the way home, then shut with a snap.
  const bare = t < 3 ? 20 * snap((t + 1) / 3)
    : t < 9 ? 20
    : t < click - 3 ? 20 - 11 * smooth((t - 9) / (click - 12))
    : 9 * (1 - clamp((t - (click - 3)) / 3));
  if (t < click) return { pose: { ...blend(coiled, released, snap(t / 4)), bare }, snap: 0.9, cutting: false };
  // Hold on the click, then rise and let go.
  const back = (t - click) / (a.active + a.recovery - click);
  const settled = blend(released, stance({ saya: 0 }), smooth((back - 0.45) / 0.55));
  return { pose: { ...settled, bare: 0 }, snap: 0.45, cutting: false };
}

/** Coil over the scabbard, cut while still rising, carry the blade down and hold it low. */
function divine(a: Attack, t: number, ready: Pose): Target {
  const home: Pose = { ...ready, ...sheathed(0) };
  const loaded: Pose = { ...ready, ...DRAW[0], lean: 0.7, kneeF: 1.9, kneeB: 1.3 };
  // The draw starts before the damage frame, so contact shows the blade fully out.
  const release = -LEAD;
  if (t < release) return { pose: coil(home, loaded, a.frame / (a.startup + release)), snap: 0.6, cutting: false };
  const wound: Pose = { ...coil(home, loaded, 1), stow: 0 };
  const wide: Pose = { ...ready, ...DRAW[1], shoulder: 2.0, blade: -0.7, dx: 24, twist: 1, sway: 9 };
  // The blade comes to rest low and diagonal while the cuts hang in the air.
  const low: Pose = { ...ready, ...CROUCH, plant: 1, chest: 0.39, lean: 0.28, thighF: 1.4, thighB: -1.05, kneeB: 0.35, shoulder: 0.35, elbow: 0.1, blade: 0.75, dx: 22, twist: 0.6 };
  const turn = smooth((t - release) / (a.active - release));
  if (t <= 1) return { pose: { ...chain(wound, wide, (t - release + 1) / 4), turn }, snap: 0.95, cutting: true };
  const carry = a.active + 4;
  if (t < carry) return { pose: { ...chain(wide, low, (t - 1) / (carry - 1)), turn }, snap: 0.8, cutting: t < a.active };
  const back = clamp((t - carry) / (a.active + a.recovery - carry));
  // Settling under its own weight, never quite still, then up and away.
  const sunk: Pose = { ...low, lean: low.lean + 0.07, sway: low.sway + 2.5, head: low.head + 0.1, blade: low.blade + 0.12 };
  const pose = back < 0.6 ? blend(low, sunk, gather(back / 0.6)) : blend(sunk, home, smooth((back - 0.6) / 0.4));
  return { pose: { ...pose, turn: 1 }, snap: 0.6, cutting: false };
}

/** Null for sub-weapon and support skills, which keep the shared animation. */
export function attack(a: Attack, ready: Pose): Target | null {
  const t = a.frame - a.startup;
  if (a.id === 'shadowless') return shadowless(a, t, ready);
  if (a.id === 'divine_slash') return divine(a, t, ready);
  const move = MOVES[a.id];
  if (!move) return null;
  const at = a.at ?? [0];
  // Hits past the listed cuts are Kasumisetsu's extra one: a deep, full turning cut.
  const cut = (i: number): [Pose, Pose] => {
    const extra = i >= move.cuts.length;
    const [windup, strike] = extra
      ? [{ ...DROP[0], ...CROUCH, twist: -1, sway: -9, shoulder: 2.9, blade: -3.0 }, { ...DROP[1], sway: 11, twist: 1, dx: 24, lean: 0.55 }]
      : move.cuts[i];
    return [{ ...ready, ...windup }, { ...ready, ...strike }];
  };
  const finisher = at.length > move.cuts.length ? at.length - 1 : -1;
  const [windup, first] = cut(0);
  const start = at[0] - LEAD;
  if (t < start) return { pose: coil(ready, windup, a.frame / (a.startup + start)), snap: 0.65, cutting: false };

  const last = at.length - 1;
  if (t <= at[last] + 1) {
    let i = 0;
    while (i < last && t > at[i] + 1) i++;
    let pose: Pose;
    if (i === 0) {
      const wound = coil(ready, windup, 1);
      pose = chain(wound, first, (t - start + 1) / 5);
    } else {
      const [wound, struck] = cut(i);
      const [, previous] = cut(i - 1);
      const from = at[i - 1] + 1;
      const u = (t - from) / (at[i] + 1 - from);
      pose = through(previous, wound, struck, u);
      Object.assign(pose, depth(wound, struck, clamp(u), pose));
    }
    pose.turn = finisher < 0 || i < finisher ? 0 : smooth((t - at[i - 1] - 1) / (at[i] - at[i - 1]));
    return { pose, snap: 0.92, cutting: true };
  }

  const [wound, struck] = cut(last);
  // Momentum carries past contact before the body gathers itself.
  const follow: Pose = { ...followThrough(wound, struck, 0.2), sway: struck.sway + 2 };
  const held: Pose = move.finish ? { ...ready, ...move.finish } : { ...follow, lean: follow.lean + 0.05 };
  const since = t - (at[last] + 1);
  const back = clamp(since / Math.max(1, a.active + a.recovery - at[last] - 1));
  const carried = blend(struck, follow, gather(since / 6));
  const pose = back < 0.4 ? blend(carried, held, smooth(back / 0.4)) : blend(held, ready, smooth((back - 0.4) / 0.6));
  return { pose: { ...pose, turn: finisher < 0 ? 0 : 1 }, snap: 0.65, cutting: since < 3 };
}

/** Diagonal and rising cuts in turn. */
export function autoAttack(frame: number, swing: number, ready: Pose): Target {
  const [windup, strike] = swing % 2 ? RISING : KESA;
  const wound: Pose = { ...ready, ...windup };
  const struck: Pose = { ...ready, ...strike };
  if (frame < 2) return { pose: coil(ready, wound, (frame + 1) / 2), snap: 0.8, cutting: false };
  const pose = frame < 7 ? chain(wound, struck, (frame - 1) / 5)
    : blend(struck, followThrough(wound, struck, 0.2), gather((frame - 6) / 5));
  return { pose, snap: 0.8, cutting: frame < 8 };
}
