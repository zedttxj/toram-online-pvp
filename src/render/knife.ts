/** Knife Combat's flurry: jab, cross, spin, rising double, spinning finisher. Cosmetic only. */
import type { AnimState, Target } from './animation';
import type { Keys } from './styles';
import type { Pose } from './skeleton';

type Move = [windup: Keys, strike: Keys, spins: number];

const MOVES: Move[] = [
  [
    { sway: -5, twist: -0.8, shoulder: -0.3, elbow: 2.0, shoulderB: 0.7, elbowB: 1.8, lean: 0.05 },
    { sway: 6, twist: 0.8, shoulder: 1.55, elbow: 0.05, shoulderB: -0.4, elbowB: 1.5, lean: 0.25, dx: 8 }, 0,
  ],
  [
    { sway: 3, twist: 0.6, shoulder: 0.8, elbow: 1.6, shoulderB: -0.5, elbowB: 2.0 },
    { sway: 7, twist: -0.9, shoulder: -0.3, elbow: 1.5, shoulderB: 1.65, elbowB: 0.05, lean: 0.3, dx: 10 }, 0,
  ],
  [
    { sway: -4, twist: -1, shoulder: 2.2, elbow: 0.8, shoulderB: -0.8, elbowB: 0.6, kneeF: 1.0, kneeB: 0.9 },
    { sway: 4, twist: 1, shoulder: 1.6, elbow: 0.1, shoulderB: -1.5, elbowB: 0.2, lean: 0.15, dx: 8 }, 1,
  ],
  [
    { thighF: 0.9, kneeF: 1.5, thighB: -0.3, kneeB: 1.2, shoulder: 0.2, elbow: 0.4, shoulderB: 0.4, elbowB: 0.5, lean: 0.4 },
    { thighF: 0.4, kneeF: 0.2, thighB: -0.3, kneeB: 0.1, shoulder: 2.6, elbow: 0.2, shoulderB: 2.3, elbowB: 0.4, lean: -0.1, lift: 14 }, 0,
  ],
  [
    { sway: -6, twist: -1, shoulder: 2.8, elbow: 0.9, shoulderB: 2.6, elbowB: 1.0, lean: -0.2, lift: 8 },
    {
      sway: 9, twist: 1, thighF: 1.15, kneeF: 1.3, thighB: -0.85, kneeB: 0.3,
      shoulder: 1.1, elbow: 0.1, shoulderB: 0.8, elbowB: 0.2, lean: 0.5, dx: 16, lift: 0,
    }, 1,
  ],
];

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const ease = (t: number) => 1 - (1 - clamp(t)) ** 3;

function blend(a: Pose, b: Pose, t: number): Pose {
  const out = { ...a };
  for (const key of Object.keys(out) as (keyof Pose)[]) out[key] = a[key] + (b[key] - a[key]) * t;
  return out;
}

export function flurry(a: NonNullable<AnimState['attack']>, ready: Pose): Target {
  const hits = (a.at ?? []).map((at) => a.startup + at);
  const found = hits.findIndex((hit) => a.frame <= hit);
  const i = found < 0 ? hits.length - 1 : found;
  const spun = MOVES.slice(0, i).reduce((sum, move) => sum + move[2], 0);
  const [windup, strike, spins] = MOVES[i % MOVES.length];
  const key = (k: Keys, turn: number): Pose => ({ ...ready, ...k, turn });
  const from = i === 0 ? ready : key(MOVES[(i - 1) % MOVES.length][1], spun);

  let pose: Pose;
  if (found >= 0) {
    const start = i === 0 ? 0 : hits[i - 1];
    const u = clamp((a.frame - start) / Math.max(1, hits[i] - start));
    pose = u < 0.45 ? blend(from, key(windup, spun), ease(u / 0.45)) : blend(key(windup, spun), key(strike, spun), ease((u - 0.45) / 0.55));
    pose.turn = spun + spins * u;
  } else {
    const end = a.startup + a.active + a.recovery;
    const total = spun + spins;
    pose = blend(key(strike, total), { ...ready, turn: total }, clamp((a.frame - hits[i] - 6) / Math.max(1, end - hits[i] - 6)));
  }
  // Daggers come out at once and go away at the very end.
  const left = a.startup + a.active + a.recovery - a.frame;
  pose.draw = Math.min(clamp(a.frame / 5), clamp(left / 8));
  return { pose, snap: 0.85, cutting: found >= 0 };
}
