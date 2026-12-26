/**
 * Flinch, stun and tumble. Cosmetic only: combat decides how long a fighter is locked,
 * and these animations fit themselves to that.
 */
import type { ClassId } from '../core/types';
import { STUN_FROM } from '../data/interrupts';
import type { Pose } from './skeleton';

/** In 60 Hz frames. */
export const TIMING = {
  flinch: 60,
  /** A new lock at least this long reads as a stun rather than a flinch. */
  stunFrom: STUN_FROM,
  fall: 18,
  rise: 30,
};

export interface Reaction {
  kind: 'flinch' | 'stun' | 'tumble';
  elapsed: number;
  /** Combat frames left before the fighter regains control. */
  remaining: number;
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
  rise: { lean: 0.6, head: 0.1, thighF: 1.4, kneeF: 2.1, thighB: -0.5, kneeB: 1.8, shoulder: 0.5, elbow: 0.5, shoulderB: 0.7, elbowB: 0.6, blade: 1.2 },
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
}

/** Picks the one reaction that is playing. Priority: tumble, stun, flinch. */
export class ReactionTracker {
  private current: Reaction | null = null;
  private lastStun = 0;
  private struck = false;
  private floored = false;

  /** A hit landed on this fighter. */
  hit(): void {
    this.struck = true;
  }

  knockDown(): void {
    this.floored = true;
  }

  update({ stun, busy }: ReactionInput, dt: number): Reaction | null {
    const locked = stun > this.lastStun;
    this.lastStun = stun;
    let r = this.current;
    if (r) r = { ...r, elapsed: r.elapsed + dt, remaining: stun };
    // Stun and tumble last exactly as long as combat holds the fighter.
    if (r && r.kind !== 'flinch' && stun === 0) r = null;
    if (r?.kind === 'flinch' && (r.elapsed >= TIMING.flinch || (busy && stun === 0))) r = null;

    const start = (kind: Reaction['kind']): Reaction => ({ kind, elapsed: 0, remaining: stun });
    if (this.floored) r = start('tumble');
    else if (r?.kind !== 'tumble') {
      // A long lock, or one without a hit (a punished whiff), is a stun.
      if (locked && (stun >= TIMING.stunFrom || !this.struck)) r = r?.kind === 'stun' ? r : start('stun');
      else if (this.struck && r?.kind !== 'stun') r = start('flinch');
    }
    this.struck = this.floored = false;
    return (this.current = r);
  }
}

export interface ReactionFrame {
  keys: Partial<Pose>;
  /** 0 standing, 1 flat on the back. */
  tilt: number;
  /** Fraction of the remaining distance to the pose covered per frame. */
  snap: number;
}

const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

export function reactionFrame(r: Reaction, cls: ClassId, ready: Pose): ReactionFrame {
  const poses = reactionPoses(cls);
  if (r.kind === 'flinch') {
    // Jerk back, hang for a moment, then straighten up over the rest of the second.
    const back = 1 - smooth((r.elapsed - 10) / (TIMING.flinch - 10));
    const keys = { ...ready };
    for (const [key, value] of Object.entries(poses.flinch) as [keyof Pose, number][]) {
      keys[key] = ready[key] + (value - ready[key]) * back;
    }
    return { keys, tilt: 0, snap: 0.55 };
  }
  if (r.kind === 'stun') {
    const sway = Math.sin(r.elapsed / 11) * 0.12;
    const keys = { ...poses.stun, lean: (poses.stun.lean ?? 0) + sway, head: (poses.stun.head ?? 0) + sway };
    return { keys, tilt: 0, snap: 0.3 };
  }
  if (r.elapsed < TIMING.fall) return { keys: poses.down, tilt: (r.elapsed / TIMING.fall) ** 2, snap: 0.3 };
  if (r.remaining > TIMING.rise) return { keys: poses.down, tilt: 1, snap: 0.25 };
  // Back on the feet exactly when control returns.
  const up = 1 - r.remaining / TIMING.rise;
  return { keys: up < 0.6 ? poses.rise : {}, tilt: 1 - smooth(up / 0.75), snap: 0.25 };
}
