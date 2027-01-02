/**
 * Flinch, stun and tumble. Cosmetic only: combat decides how long a fighter is locked,
 * and these animations fit themselves to that.
 */
import type { ClassId } from '../core/types';
import { STUN_FROM } from '../data/interrupts';
import { Weight } from '../data/weight';
import type { Pose } from './skeleton';

/** In 60 Hz frames. */
export const TIMING = {
  flinch: 60,
  /** A new lock at least this long reads as a stun rather than a flinch. */
  stunFrom: STUN_FROM,
  fall: 18,
  rise: 30,
};

/** How long a flinch lasts and how far it goes, by the weight of the blow. */
const FLINCH: Record<Weight, { frames: number; force: number }> = {
  [Weight.Light]: { frames: 22, force: 0.5 },
  [Weight.Medium]: { frames: 40, force: 0.85 },
  [Weight.Heavy]: { frames: TIMING.flinch, force: 1.15 },
  [Weight.Finisher]: { frames: TIMING.flinch, force: 1.25 },
};

export interface Reaction {
  kind: 'flinch' | 'stun' | 'tumble';
  elapsed: number;
  /** Combat frames left before the fighter regains control. */
  remaining: number;
  /** 1 when driven backward, -1 when driven forward by a hit from behind. */
  dir: 1 | -1;
  /** 0..1 from how hard the knockback was. */
  power: number;
  /** How heavy the blow was. */
  weight: Weight;
}

export interface ReactionPoses {
  flinch: Partial<Pose>;
  stun: Partial<Pose>;
  down: Partial<Pose>;
  rise: Partial<Pose>;
}

const DEFAULT: ReactionPoses = {
  flinch: { sway: -6, twist: -0.6, lean: -0.5, head: -0.35, shoulder: -0.4, elbow: 0.6, shoulderB: -0.9, elbowB: 0.5, blade: 0.9, dx: -7, kneeF: 0.5, kneeB: 0.6 },
  // Free hand to the head; the weapon hangs.
  stun: { lean: 0.12, head: 0.2, shoulder: 0.25, elbow: 0.35, shoulderB: 2.25, elbowB: 1.5, blade: 1.25, kneeF: 0.6, kneeB: 0.55 },
  down: { lean: -0.1, head: -0.25, thighF: 0.55, kneeF: 0.8, thighB: 0.1, kneeB: 0.2, shoulder: -0.5, elbow: 0.4, shoulderB: -0.9, elbowB: 0.4, blade: 1.6 },
  rise: { lean: 0.6, head: 0.1, thighF: 1.4, kneeF: 2.1, thighB: -0.5, kneeB: 1.8, shoulder: 0.5, elbow: 0.5, shoulderB: 0.7, elbowB: 0.6, blade: 0.5 },
};

/** Add an entry here to give a class its own reactions; anything omitted is shared. */
const CLASS_REACTIONS: Partial<Record<ClassId, Partial<ReactionPoses>>> = {
  // Both hands stay on the long grip, even when dazed: the tip rests on the ground.
  twohand: {
    flinch: { sway: -6, twist: -0.5, lean: -0.45, head: -0.35, shoulder: 0.2, elbow: 0.9, blade: 0.2, dx: -7, kneeF: 0.5, kneeB: 0.6 },
    stun: { lean: 0.3, head: 0.3, shoulder: 0.45, elbow: 0.5, shoulderB: 0.2, elbowB: 0.9, blade: 0.75, kneeF: 0.7, kneeB: 0.65 },
  },
};

export const reactionPoses = (cls: ClassId): ReactionPoses => ({ ...DEFAULT, ...CLASS_REACTIONS[cls] });

export interface ReactionInput {
  /** The fighter's remaining lock, straight from combat. */
  stun: number;
  /** True once the fighter is doing something that a flinch must give way to. */
  busy: boolean;
  /** Knockback speed along the way the fighter faces: negative is backward. */
  push?: number;
}

/** Picks the one reaction that is playing. Priority: tumble, stun, flinch. */
export class ReactionTracker {
  private current: Reaction | null = null;
  private lastStun = 0;
  private struck: Weight | null = null;
  private floored = false;

  /** A hit landed on this fighter. */
  hit(weight: Weight = Weight.Medium): void {
    this.struck = Math.max(this.struck ?? weight, weight);
  }

  knockDown(): void {
    this.floored = true;
  }

  update({ stun, busy, push = 0 }: ReactionInput, dt: number): Reaction | null {
    const locked = stun > this.lastStun;
    this.lastStun = stun;
    let r = this.current;
    if (r) r = { ...r, elapsed: r.elapsed + dt, remaining: stun };
    // Stun and tumble last exactly as long as combat holds the fighter.
    if (r && r.kind !== 'flinch' && stun === 0) r = null;
    if (r?.kind === 'flinch' && (r.elapsed >= FLINCH[r.weight].frames || (busy && stun === 0))) r = null;

    const start = (kind: Reaction['kind']): Reaction => ({
      kind, elapsed: 0, remaining: stun, dir: push > 0.5 ? -1 : 1, power: Math.min(1, Math.abs(push) / 10), weight: this.struck ?? Weight.Medium,
    });
    if (this.floored) r = start('tumble');
    else if (r?.kind !== 'tumble') {
      // A long lock, or one without a hit (a punished whiff), is a stun.
      if (locked && (stun >= TIMING.stunFrom || this.struck === null)) r = r?.kind === 'stun' ? r : start('stun');
      // A light blow doesn't cut short the jolt of a heavier one that just landed.
      else if (this.struck !== null && r?.kind !== 'stun' && !(r && r.weight > this.struck && r.elapsed < 12)) r = start('flinch');
    }
    this.struck = null;
    this.floored = false;
    return (this.current = r);
  }
}

export interface ReactionFrame {
  keys: Partial<Pose>;
  /** 0 standing, 1 flat on the back, -1 flat on the face. */
  tilt: number;
  /** Height the whole body is off the floor. */
  hop: number;
  /** Fraction of the remaining distance to the pose covered per frame. */
  snap: number;
}

const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

type Keys = Partial<Pose>;

/** One knockdown, as the poses the body passes through. */
interface Tumble {
  buckle: Keys;
  air: Keys;
  impact: Keys;
  down: Keys;
  /** Getting up: gathering the body under itself before standing. */
  gather: Keys;
  /** How far the body is still tipped while gathering. */
  gatherTilt: number;
}

const TUMBLES: Record<'back' | 'front', Tumble> = {
  back: {
    // Knees give and the chest is thrown back; then legs trail and the chin tucks.
    buckle: { sway: -8, twist: -0.5, lean: -0.45, head: -0.4, kneeF: 0.9, kneeB: 1.0, shoulder: 1.3, elbow: 0.5, shoulderB: 1.1, elbowB: 0.5, blade: 0.4 },
    air: { twist: -0.4, lean: -0.15, head: 0.35, thighF: 1.25, kneeF: 1.1, thighB: 0.7, kneeB: 1.35, shoulder: 2.0, elbow: 0.3, shoulderB: 1.7, elbowB: 0.3, blade: 0.9 },
    impact: { lean: 0.05, head: -0.3, thighF: 0.9, kneeF: 1.3, thighB: 0.25, kneeB: 0.6, shoulder: -0.8, elbow: 0.2, shoulderB: -1.2, elbowB: 0.2, blade: 1.7 },
    down: DEFAULT.down,
    // Curl up to sit, one hand pushing off the floor behind.
    gather: { lean: 0.95, head: 0.15, thighF: 1.55, kneeF: 1.7, thighB: 0.8, kneeB: 1.9, shoulder: 0.6, elbow: 0.6, shoulderB: -1.1, elbowB: 0.2, blade: 0.45 },
    gatherTilt: 0.42,
  },
  front: {
    buckle: { sway: 8, twist: 0.5, lean: 0.55, head: -0.25, kneeF: 1.0, kneeB: 0.9, shoulder: 1.0, elbow: 0.4, shoulderB: 1.4, elbowB: 0.4, blade: 0.6 },
    // Arms reach to break the fall.
    air: { twist: 0.4, lean: 0.25, head: -0.45, thighF: 0.2, kneeF: 0.7, thighB: -0.65, kneeB: 1.1, shoulder: 2.3, elbow: 0.3, shoulderB: 2.6, elbowB: 0.3, blade: -0.9 },
    impact: { lean: 0.1, head: -0.35, thighF: 0.1, kneeF: 0.6, thighB: -0.2, kneeB: 1.2, shoulder: 2.2, elbow: 1.4, shoulderB: 2.4, elbowB: 1.5, blade: -1.4 },
    down: { lean: 0.05, head: -0.15, thighF: 0.15, kneeF: 0.35, thighB: -0.15, kneeB: 0.25, shoulder: 2.5, elbow: 1.1, shoulderB: 2.7, elbowB: 1.2, blade: -1.5 },
    // Push up off both hands and draw the knees under.
    gather: { lean: 0.5, head: -0.3, thighF: 1.5, kneeF: 2.2, thighB: 0.4, kneeB: 2.0, shoulder: 1.55, elbow: 0.15, shoulderB: 1.7, elbowB: 0.15, blade: -0.6 },
    gatherTilt: 0.45,
  },
};

const between = (ready: Pose, a: Keys, b: Keys, t: number): Keys => {
  const out: Keys = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof Pose>) {
    const from = a[key] ?? ready[key];
    out[key] = from + ((b[key] ?? ready[key]) - from) * smooth(t);
  }
  return out;
};

const BUCKLE = 5;
/** Frames the body rebounds after it hits the floor. */
const BOUNCE = 9;

function tumbleFrame(r: Reaction, poses: ReactionPoses, ready: Pose): ReactionFrame {
  const t = r.dir === 1 ? TUMBLES.back : TUMBLES.front;
  // A class can still give its own lying and rising poses for the common backward fall.
  const down = r.dir === 1 ? poses.down : t.down;
  const face = (tilt: number, keys: Keys, snap: number, hop = 0): ReactionFrame => ({ keys, tilt: tilt * r.dir, hop, snap });
  const e = r.elapsed;

  if (r.remaining <= TIMING.rise && e >= TIMING.fall) {
    // Back on the feet exactly when control returns: gather, one knee, stand.
    const up = 1 - r.remaining / TIMING.rise;
    if (up < 0.38) return face(1 - (1 - t.gatherTilt) * smooth(up / 0.38), between(ready, down, t.gather, up / 0.38), 0.45);
    if (up < 0.68) {
      const k = (up - 0.38) / 0.3;
      return face(t.gatherTilt * (1 - smooth(k)), between(ready, t.gather, poses.rise, k), 0.45);
    }
    return face(0, between(ready, poses.rise, {}, (up - 0.68) / 0.32), 0.45);
  }
  if (e < BUCKLE) return face(0.08 * (e / BUCKLE), t.buckle, 0.55);
  if (e < TIMING.fall) {
    const k = (e - BUCKLE) / (TIMING.fall - BUCKLE);
    // Falls faster as it goes; a harder hit throws the body clear of the floor.
    return face(0.08 + 0.92 * k * k, between(ready, t.buckle, t.air, k * 1.6), 0.5, 18 * r.power * Math.sin(Math.PI * k));
  }
  const since = e - TIMING.fall;
  if (since < BOUNCE) {
    const rebound = Math.sin((Math.PI * since) / BOUNCE);
    return face(1 - 0.09 * rebound, between(ready, t.impact, down, since / BOUNCE), 0.6, (3 + 6 * r.power) * rebound);
  }
  // Winded: the chest heaves while the legs stay put.
  const breath = Math.sin((since - BOUNCE) / 9) * 0.05;
  return face(1, { ...down, head: (down.head ?? 0) + breath, lean: (down.lean ?? 0) + breath }, 0.25);
}

export function reactionFrame(r: Reaction, cls: ClassId, ready: Pose): ReactionFrame {
  const poses = reactionPoses(cls);
  if (r.kind === 'flinch') {
    // Jerk away from the blow, hang a moment, then straighten.
    const { frames, force: weighed } = FLINCH[r.weight];
    const hang = Math.min(10, frames * 0.25);
    const back = 1 - smooth((r.elapsed - hang) / (frames - hang));
    const force = weighed * (0.85 + 0.3 * r.power);
    const keys = { ...ready };
    for (const [key, value] of Object.entries(poses.flinch) as [keyof Pose, number][]) {
      // From behind, the hips, chest and head go the other way.
      const mirror = r.dir === -1 && (key === 'sway' || key === 'lean' || key === 'head' || key === 'dx' || key === 'twist');
      keys[key] = ready[key] + ((mirror ? -value : value) - ready[key]) * back * force;
    }
    // A hard shove costs a catching step with the trailing leg.
    const step = Math.sin(Math.PI * Math.min(1, r.elapsed / 18)) * Math.max(0, r.power - 0.45);
    keys.thighB -= 1.1 * step * r.dir;
    keys.kneeB -= 0.3 * step;
    keys.kneeF += 0.7 * step;
    return { keys, tilt: 0, hop: 0, snap: 0.55 };
  }
  if (r.kind === 'stun') {
    const sway = Math.sin(r.elapsed / 11) * 0.12;
    const keys = { ...poses.stun, lean: (poses.stun.lean ?? 0) + sway, head: (poses.stun.head ?? 0) + sway };
    return { keys, tilt: 0, hop: 0, snap: 0.3 };
  }
  return tumbleFrame(r, poses, ready);
}

/** A short jolt laid over whatever the body is doing, so it never takes a pose away. */
export interface Jolt {
  kind: 'brace' | 'rebound';
  elapsed: number;
}

export const JOLT_FRAMES = { brace: 12, rebound: 9 };

/** `brace`: a blocked blow drives the guard back. `rebound`: a heavy weapon meets something solid. */
export function jolt(pose: Pose, { kind, elapsed }: Jolt): void {
  const t = elapsed / JOLT_FRAMES[kind];
  if (t >= 1) return;
  const k = (1 - t) * (1 - t);
  if (kind === 'brace') {
    pose.dx -= 5 * k;
    pose.lean -= 0.12 * k;
    pose.head += 0.08 * k;
    pose.elbow += 0.35 * k;
    pose.kneeF += 0.3 * k;
    pose.kneeB += 0.2 * k;
    return;
  }
  pose.dx -= 3 * k;
  pose.sway -= 2 * k;
  pose.elbow += 0.3 * k;
  pose.shoulder += 0.12 * k;
  pose.blade -= 0.14 * k;
}
