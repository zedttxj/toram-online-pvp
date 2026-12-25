/**
 * Katana motion, used only by the Katana class. The poses are our own choreography.
 * Taken from Toram frames: the upright neutral with the blade at the hip, the low
 * forward crouch, the held low finish, and Kasumisetsu's turning chain
 * (see docs/katana/skill-research.md).
 *
 * Moves are written for the whole body: where the hips are, how low they sit, where
 * each foot stands and how the body is turned. Leg joints are worked out from that,
 * and the parts of the body follow one another through every change.
 */
import type { AnimState, Target } from './animation';
import { legAngles, type Pose } from './skeleton';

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

/** A whole-body key pose. */
interface Body {
  /** Hips, forward of the fighter's position. */
  x: number;
  /** How deep the hips sit: 0 standing, 1 as low as a lunge goes. */
  low: number;
  /** Where each foot is, forward of the fighter's position. */
  front: number;
  back: number;
  /** How high each foot is off the ground. */
  upF: number;
  upB: number;
  lean: number;
  /** Shoulders against hips: -1 wound back, 1 driven through. */
  twist: number;
  /** Whole-body turn, in turns. */
  turn: number;
  arm: number;
  elbow: number;
  blade: number;
  /** Off arm, used only when it lets go of the hilt. */
  off: number;
  offElbow: number;
  /** Whole body off the ground. */
  lift: number;
  stow: number;
}

const GUARD: Body = {
  x: 0, low: 0.18, front: 19, back: -17, upF: 0, upB: 0, lean: 0.04, twist: 0, turn: 0,
  arm: 0.55, elbow: 0.8, blade: -0.45, off: 0.2, offElbow: 0.9, lift: 0, stow: 0,
};
const body = (k: Partial<Body>): Body => ({ ...GUARD, ...k });

const SHEATHED = body({ low: 0.04, front: 12, back: -11, arm: -0.05, elbow: 1.0, blade: -0.25, stow: 1 });

/** Leg length when nearly straight, and how far the hips can drop from it. */
const LEG = 43.5;
const DROP = 19;

function toPose(b: Body, ready: Pose): Pose {
  const height = LEG - b.low * DROP;
  // Hip sockets sit 3 ahead of and 4 behind the spine.
  const [thighF, kneeF] = legAngles(b.front - b.x - 3, height - b.upF);
  const [thighB, kneeB] = legAngles(b.back - b.x + 4, height - b.upB);
  return {
    ...ready, thighF, kneeF, thighB, kneeB, sway: 0, dx: b.x,
    // The head stays level and on the foe while the back bends.
    lean: b.lean, head: -b.lean * 0.55, twist: b.twist, turn: b.turn,
    shoulder: b.arm, elbow: b.elbow, blade: b.blade, shoulderB: b.off, elbowB: b.offElbow,
    lift: b.lift, stow: b.stow,
  };
}

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));

type Ease = 'in' | 'out' | 'both' | 'run';
const EASE: Record<Ease, (t: number) => number> = {
  /** Gathers speed into a cut. */
  in: (t) => t * t * (2.2 - 1.2 * t),
  /** Stops hard. */
  out: (t) => 1 - (1 - t) ** 3,
  both: smooth,
  /** Passing through, without slowing. */
  run: (t) => t,
};

/**
 * A movement starts at the ground and travels up: feet and hips, then the back and
 * shoulders, then the arm, and the blade last. All of them arrive together.
 */
const LAG: Partial<Record<keyof Body, number>> = {
  twist: 0.05, lean: 0.08, arm: 0.14, off: 0.14, elbow: 0.22, offElbow: 0.22, blade: 0.2,
};

function between(a: Body, b: Body, t: number, ease: Ease): Body {
  const out = { ...a };
  for (const k of Object.keys(out) as (keyof Body)[]) {
    const lag = LAG[k] ?? 0;
    out[k] = a[k] + (b[k] - a[k]) * EASE[ease](clamp((t - lag) / (1 - lag)));
  }
  // A foot that travels far is picked up and put down, not dragged.
  const step = Math.sin(Math.PI * clamp(t));
  if (Math.abs(b.front - a.front) > 14) out.upF += step * 7;
  if (Math.abs(b.back - a.back) > 14) out.upB += step * 7;
  return out;
}

/** Frame, pose to be in on that frame, and how to get there. */
type Key = [at: number, pose: Body, ease?: Ease];

function sample(keys: Key[], frame: number): Body {
  if (frame <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [at, pose, ease = 'both'] = keys[i];
    const [from, before] = keys[i - 1];
    if (frame <= at) return between(before, pose, (frame - from) / (at - from), ease);
  }
  return keys[keys.length - 1][1];
}

/* ---- Cuts: a load that winds the whole body and a strike that unwinds it. ---- */

type Cut = [load: Body, strike: Body];

/** Weight over the back leg, shoulders wound away. */
const LOAD: Partial<Body> = { x: -7, low: 0.42, front: 17, back: -22, twist: -1, turn: -0.06 };
/** Weight thrown onto a long front leg. */
const DRIVE: Partial<Body> = { x: 13, low: 0.6, front: 36, back: -24, twist: 1, turn: 0.04 };

const KESA: Cut = [
  body({ ...LOAD, low: 0.2, lean: -0.14, arm: 2.75, elbow: 0.8, blade: -2.5 }),
  body({ ...DRIVE, lean: 0.34, arm: 0.85, elbow: 0.15, blade: 0.75 }),
];
const RISING: Cut = [
  body({ ...LOAD, low: 0.85, lean: 0.45, arm: 0.1, elbow: 0.35, blade: 2.3 }),
  body({ ...DRIVE, low: 0.05, lean: -0.16, arm: 2.35, elbow: 0.2, blade: -1.55, lift: 3 }),
];
const LEVEL: Cut = [
  body({ ...LOAD, turn: -0.14, lean: 0.1, arm: 0.7, elbow: 1.8, blade: 2.9 }),
  body({ ...DRIVE, lean: 0.18, arm: 1.6, elbow: 0.05, blade: -0.08 }),
];
const DROP_CUT: Cut = [
  body({ ...LOAD, low: 0.05, x: -2, lean: -0.3, arm: 3.05, elbow: 0.9, blade: -3.0, lift: 8 }),
  body({ ...DRIVE, low: 1, lean: 0.62, arm: 0.7, elbow: 0.05, blade: 0.95 }),
];
/** High, middle and low thrusts, the body stabbing forward with each. */
const thrust = (arm: number, blade: number, lean: number, low: number, x: number): Cut => [
  body({ x: x - 16, low, front: 22, back: -24, twist: -1, turn: -0.08, lean: lean - 0.28, arm: -0.55, elbow: 2.1, blade }),
  body({ x, low, front: x + 24, back: -24, twist: 1, turn: 0.03, lean, arm, elbow: 0, blade }),
];

/** Low and wide with the weight forward. */
const CROUCH = body({ x: 6, low: 0.95, front: 32, back: -28, lean: 0.55, arm: 0.6, elbow: 0.6, blade: 0.45 });
/** Coiled over the scabbard. */
const COIL = body({ x: -9, low: 0.85, front: 20, back: -26, lean: 0.45, twist: -1, turn: -0.12, arm: -0.1, elbow: 1.2, blade: -0.25, stow: 1 });
/** The arm fully out after a draw, the whole body behind it. */
const DRAWN = body({ x: 17, low: 0.75, front: 42, back: -28, lean: 0.34, twist: 1, turn: 0.06, arm: 1.75, elbow: 0, blade: -0.2, off: -0.9, offElbow: 1.6 });

/** Plays one cut per hit, each flowing into the next. */
interface Move {
  cuts: Cut[];
  finish?: Body;
}

const MOVES: Record<string, Move> = {
  zantei: { cuts: [KESA, RISING, LEVEL, DROP_CUT] },
  zantei_counter: { cuts: [[COIL, DRAWN]], finish: body({ ...CROUCH, arm: 1.9, elbow: 0, blade: -0.3 }) },
  triple_thrust: {
    cuts: [thrust(1.95, -0.3, 0.18, 0.35, 9), thrust(1.55, 0, 0.34, 0.6, 14), thrust(1.05, 0.25, 0.52, 0.9, 19)],
    finish: body({ ...CROUCH, x: 12, front: 40, arm: 1.2, elbow: 0.1, blade: 0.1 }),
  },
  tenryu: { cuts: [LEVEL, RISING, KESA, thrust(1.55, 0, 0.34, 0.65, 15)] },
  garyou: {
    cuts: [[
      body({ x: -10, low: 0.05, front: 14, back: -20, upF: 9, lean: -0.42, twist: -0.8, turn: -0.08, arm: 3.1, elbow: 0.7, blade: -3.3 }),
      body({ x: 18, low: 1, front: 46, back: -26, lean: 0.68, twist: 1, turn: 0.05, arm: 0.55, elbow: 0, blade: 1.05 }),
    ]],
  },
};

type Attack = NonNullable<AnimState['attack']>;

/** Frames a cut starts before its hit lands, so contact and damage agree. */
const LEAD = 3;

/** Turns a list of cuts into one timeline. */
function timeline(a: Attack, move: Move): Key[] {
  const at = (a.at ?? [0]).map((hit) => a.startup + hit);
  const first = at[0];
  // Gather, then hold still until the cut.
  const keys: Key[] = [[0, GUARD], [(first - LEAD) * 0.65, move.cuts[0][0]], [first - LEAD, move.cuts[0][0]]];
  at.forEach((hit, i) => {
    const [load, strike] = move.cuts[i % move.cuts.length];
    if (i > 0) keys.push([Math.max(hit - LEAD, at[i - 1] + 2), load, 'both']);
    keys.push([hit + 1, strike, 'in']);
  });
  const [, last] = keys[keys.length - 1];
  const end = a.startup + a.active + a.recovery;
  const settled = move.finish ?? last;
  const from = keys[keys.length - 1][0];
  keys.push([from + (end - from) * 0.2, settled, 'out']);
  keys.push([from + (end - from) * 0.6, settled]);
  keys.push([end, { ...GUARD, turn: Math.round(settled.turn) }]);
  return keys;
}

/**
 * Kasumisetsu Getsuka: the whole body swings. A stepping diagonal, a full turn with
 * the blade flung level, a leaping rising cut and a turning drop from the air, each
 * starting out of the one before. Zan'i adds one more wide turn.
 */
function kasumisetsu(a: Attack): Key[] {
  const [h1, h2, h3, h4, extra] = (a.at ?? [0, 10, 20, 30]).map((hit) => a.startup + hit);
  const end = a.startup + a.active + a.recovery;
  const wind = body({ x: -11, low: 0.75, front: 14, back: -26, lean: 0.12, twist: -1, turn: -0.16, arm: 2.7, elbow: 1.0, blade: -2.7 });
  const cut1 = body({ x: 14, low: 0.8, front: 38, back: -22, lean: 0.55, twist: 1, turn: 0.08, arm: 0.75, elbow: 0.1, blade: 0.95 });
  // Halfway round: back to the foe, the blade trailing out behind the turn.
  const round = body({ x: 6, low: 0.35, front: 10, back: -10, upB: 12, lean: 0.1, twist: -0.6, turn: 0.55, arm: 1.5, elbow: 0.2, blade: 0.05, off: -1.4, offElbow: 1.6 });
  const cut2 = body({ x: 8, low: 0.7, front: 30, back: -30, lean: 0.25, twist: 0.8, turn: 1.02, arm: 1.6, elbow: 0, blade: -0.05 });
  const sink = body({ x: 0, low: 1, front: 26, back: -22, lean: 0.62, twist: -1, turn: 0.96, arm: 0.0, elbow: 0.4, blade: 2.6 });
  const rise = body({ x: 14, low: 0.1, front: 24, back: -12, upF: 14, upB: 4, lean: -0.3, twist: 1, turn: 1.08, arm: 2.55, elbow: 0.1, blade: -1.7, lift: 20 });
  const air = body({ x: 6, low: 0.3, front: 16, back: -16, upF: 18, upB: 20, lean: -0.1, twist: -0.6, turn: 1.55, arm: 3.0, elbow: 0.7, blade: -2.9, lift: 30 });
  const slam = body({ x: 18, low: 1, front: 46, back: -28, lean: 0.66, twist: 1, turn: 2.03, arm: 0.65, elbow: 0, blade: 1.0 });
  const keys: Key[] = [
    [0, GUARD], [h1 - 6, wind, 'out'], [h1 - 3, wind], [h1 + 1, cut1, 'in'],
    [h1 + 5, round, 'run'], [h2 + 1, cut2, 'run'],
    [h3 - 4, sink, 'out'], [h3 + 1, rise, 'in'],
    [h4 - 4, air, 'run'], [h4 + 1, slam, 'in'],
  ];
  if (extra === undefined) {
    keys.push([h4 + 6, slam], [end - 14, slam], [end, { ...GUARD, turn: 2 }]);
    return keys;
  }
  const fling = body({ x: 6, low: 0.4, front: 14, back: -14, upB: 10, lean: 0.05, twist: -1, turn: 2.55, arm: 1.55, elbow: 0.1, blade: 0, off: -1.5, offElbow: 1.5 });
  const wide = body({ x: 16, low: 0.85, front: 42, back: -34, lean: 0.34, twist: 1, turn: 3.0, arm: 1.7, elbow: 0, blade: -0.12, off: -1.0, offElbow: 1.5 });
  keys.push([h4 + 5, slam], [extra - 3, fling, 'run'], [extra + 1, wide, 'run'], [end - 14, wide], [end, { ...GUARD, turn: 3 }]);
  return keys;
}

/** One draw faster than the eye, then a slow resheathe while the hits arrive. */
function shadowless(a: Attack): Key[] {
  const s = a.startup;
  const putting = body({ ...CROUCH, x: 8, low: 0.7, lean: 0.25, twist: -0.3, arm: 0.5, elbow: 1.6, blade: -0.25 });
  return [
    [0, GUARD], [s * 0.55, COIL, 'out'], [s - 1, { ...COIL, x: -11, low: 0.95 }],
    [s + 3, { ...DRAWN, x: 24, front: 50 }, 'in'], [s + 8, { ...DRAWN, x: 24, front: 50 }],
    [s + 20, putting], [s + 22, { ...putting, stow: 1 }], [s + a.active, SHEATHED],
    [s + a.active + a.recovery, SHEATHED],
  ];
}

/** A turning draw, then the blade held low while the cuts hang in the air. */
function divine(a: Attack): Key[] {
  const s = a.startup;
  const coil = body({ ...COIL, low: 1, lean: 0.7, turn: -0.2 });
  const wide = body({ ...DRAWN, x: 24, front: 50, turn: 1, arm: 2.0, blade: -0.7 });
  const low = body({ ...CROUCH, x: 18, front: 40, lean: 0.3, turn: 1, arm: 0.35, elbow: 0.1, blade: 0.75 });
  const end = s + a.active + a.recovery;
  return [
    [0, SHEATHED], [s * 0.7, coil, 'out'], [s, coil], [s + a.active, wide, 'run'],
    [s + a.active + 5, low, 'out'], [end - 16, low], [end, { ...SHEATHED, turn: 1 }],
  ];
}

/** A pivot on the spot that takes the blade all the way round. */
function hasso(a: Attack): Key[] {
  const s = a.startup;
  const hit = s + (a.at?.[0] ?? 0);
  const coil = body({ ...COIL, x: -4, low: 1, front: 22, back: -22, turn: -0.3 });
  const half = body({ low: 0.6, front: 14, back: -16, upB: 8, lean: 0.1, turn: 0.35, arm: 1.55, elbow: 0, blade: 0, off: -1.5, offElbow: 1.5 });
  const done = body({ x: 6, low: 0.75, front: 34, back: -32, lean: 0.22, twist: 1, turn: 1.02, arm: 1.6, elbow: 0, blade: -0.1, off: -1.3, offElbow: 1.5 });
  const end = s + a.active + a.recovery;
  return [
    [0, GUARD], [s * 0.7, coil, 'out'], [hit - 3, coil], [hit, half, 'in'], [hit + 4, done, 'out'],
    [end - 18, done], [end - 6, { ...SHEATHED, turn: 1 }], [end, { ...SHEATHED, turn: 1 }],
  ];
}

/** Three blooming cuts: round low, up into the air, and down. */
function sakura(a: Attack): Key[] {
  const [h1, h2, h3] = (a.at ?? [4, 14, 24]).map((hit) => a.startup + hit);
  const coil = body({ ...COIL, x: -4, low: 1, front: 22, back: -22, turn: -0.3, stow: 0, arm: 0.2, blade: 2.9 });
  const sweep = body({ x: 8, low: 0.85, front: 38, back: -30, lean: 0.3, twist: 1, turn: 1, arm: 1.55, elbow: 0, blade: 0.1, off: -1.4, offElbow: 1.5 });
  const up = body({ x: 4, low: 0.2, front: 16, back: -14, upF: 16, upB: 18, lean: -0.3, turn: 1.6, arm: 2.8, elbow: 0.2, blade: -2.0, lift: 34 });
  const down = body({ x: 14, low: 1, front: 42, back: -32, lean: 0.6, twist: 1, turn: 2, arm: 0.6, elbow: 0, blade: 0.85 });
  const end = a.startup + a.active + a.recovery;
  return [
    [0, GUARD], [h1 - 6, coil, 'out'], [h1 + 1, sweep, 'run'],
    [h2 + 1, up, 'run'], [h3 - 4, { ...up, turn: 1.82, lift: 38 }, 'run'], [h3 + 1, down, 'in'],
    [end - 18, down], [end, { ...SHEATHED, turn: 2 }],
  ];
}

/** A thrown wave: one long rising sweep from the hip. */
function pulse(a: Attack): Key[] {
  const s = a.startup;
  const low = body({ ...COIL, x: -8, low: 0.7, turn: -0.1 });
  const thrown = body({ x: 10, low: 0.35, front: 34, back: -22, lean: 0.05, twist: 1, turn: 0.04, arm: 2.0, elbow: 0, blade: -0.75, off: -0.9, offElbow: 1.6 });
  const end = s + a.active + a.recovery;
  return [
    [0, GUARD], [s * 0.65, low, 'out'], [s - 3, low], [s + 2, thrown, 'in'], [end - 16, thrown],
    [end - 4, SHEATHED], [end, SHEATHED],
  ];
}

const SPECIAL: Record<string, (a: Attack) => Key[]> = { kasumisetsu, shadowless, divine_slash: divine, hasso, sakura, pulse };

/** Null for sub-weapon and support skills, which keep the shared animation. */
export function attack(a: Attack, ready: Pose): Target | null {
  const build = SPECIAL[a.id];
  const move = MOVES[a.id];
  if (!build && !move) return null;
  const keys = build ? build(a) : timeline(a, move!);
  const now = sample(keys, a.frame);
  const before = sample(keys, a.frame - 1);
  const t = a.frame - a.startup;
  // The ribbon shows only while the blade is really moving.
  const swept = Math.abs(now.blade - before.blade) + Math.abs(now.arm - before.arm) + Math.abs(now.turn - before.turn) * 6;
  const cutting = !now.stow && t >= -LEAD && t < a.active + 3 && swept > 0.22;
  return { pose: toPose(now, ready), snap: t < -LEAD ? 0.55 : 0.93, cutting };
}

/** Diagonal, rising and level cuts in turn, each stepping into it. */
export function autoAttack(frame: number, swing: number, ready: Pose): Target {
  const [load, strike] = [KESA, RISING, LEVEL][swing % 3];
  // Ordinary attacks are a smaller version of the skill cuts.
  const small = (b: Body) => between(GUARD, b, 0.75, 'run');
  const keys: Key[] = [[0, small(load)], [2, small(load)], [6, small(strike), 'in'], [12, small(strike)]];
  return { pose: toPose(sample(keys, frame), ready), snap: 0.75, cutting: frame >= 2 && frame < 8 };
}
