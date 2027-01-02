/**
 * Bowgun body mechanics. Each skill has four key poses after the ready stance:
 * anticipate, load, drive, follow; recovery returns to ready. Legs run ahead of
 * the torso, torso ahead of the arms, arms ahead of the weapon; the head trails.
 * The weapon channel stays on the combat frame, so shots and hits line up.
 * Stances were judged against RigMuse previews; the ground-up order and the live
 * held aim follow the Bow (see bow.ts).
 */
import type { Pose } from './skeleton';

type K = Partial<Pose>;
interface Move {
  keys: readonly [K, K, K, K];
  /** Frames the legs lead the weapon by: more for heavier moves. */
  lead: number;
  /** Strength of the kick on every shot after the first. */
  kick?: number;
}

/** Both hands on the weapon: the back arm reaches forward under the stock. */
const HOLD: K = { shoulder: 1.57, elbow: 0.1, shoulderB: 0.95, elbowB: 0.9, blade: 0 };
const k = (p: K): K => ({ ...HOLD, ...p });
/** Stances: [thighF, kneeF, thighB, kneeB]. */
const legs = (thighF: number, kneeF: number, thighB: number, kneeB: number): K => ({ thighF, kneeF, thighB, kneeB });
const STAGGER = legs(0.55, 0.45, -0.55, 0.3), DEEP = legs(1.2, 1.3, -0.9, 0.35), KNEEL = legs(1.35, 1.7, -0.35, 2);

const MOVES: Record<string, Move> = {
  vanquisher: { lead: 8, keys: [
    k({ ...STAGGER, sway: -4, twist: -0.2, lean: -0.1, blade: -0.5, shoulder: 1.2 }),
    k({ ...DEEP, sway: -3, twist: -1, lean: 0.38, head: -0.15 }),
    k({ ...DEEP, sway: -9, twist: 0.3, lean: -0.45, blade: -0.55, shoulder: 2, dx: -16, head: 0.2 }),
    k({ ...KNEEL, sway: -5, twist: -0.2, lean: -0.08, blade: 0.35, dx: -20 }),
  ] },
  cross_fire_release: { lead: 4, kick: 1, keys: [
    k({ ...STAGGER, sway: -2, twist: -0.4, lean: 0.05, blade: -0.3 }),
    k({ ...legs(0.85, 0.9, -0.7, 0.35), sway: 3, twist: -0.8, lean: 0.24, head: -0.08 }),
    k({ ...legs(0.85, 0.9, -0.7, 0.35), sway: -3, twist: -0.4, lean: 0.02, blade: -0.2, shoulder: 1.7 }),
    k({ ...STAGGER, sway: -4, twist: -0.3, lean: -0.08, blade: -0.3, dx: -5 }),
  ] },
  bg_piercing_release: { lead: 4, keys: [
    k({ ...STAGGER, lean: 0.25, twist: -0.6 }),
    k({ ...legs(1.1, 1.5, -0.85, 0.6), sway: 4, twist: -0.9, lean: 0.55, head: -0.3 }),
    k({ ...legs(1.1, 1.5, -0.85, 0.6), sway: -4, twist: -0.3, lean: 0.34, blade: -0.22, dx: -8 }),
    k({ ...legs(0.95, 1.2, -0.75, 0.55), sway: -3, lean: 0.45, blade: 0.1, dx: -8 }),
  ] },
  parabola_cannon: { lead: 5, keys: [
    k({ ...STAGGER, sway: 3, lean: 0.1, blade: -0.6 }),
    k({ ...legs(0.75, 0.8, -0.5, 0.3), sway: 4, twist: -0.8, lean: 0.15 }),
    k({ ...STAGGER, sway: -6, twist: 0.2, lean: -0.25, blade: -0.5, shoulder: 1.85, dx: -10 }),
    k({ ...legs(1.15, 1.8, -0.2, 1.5), sway: -5, lean: 0.4, blade: 0.3, dx: -26 }),
  ] },
  hunt_arrow: { lead: 6, keys: [
    k({ ...legs(0.2, 0.2, -0.8, 0.6), sway: -5, lean: 0.1, blade: 0.4 }),
    k({ ...legs(1, 0.95, -0.65, 0.15), sway: 5, twist: -0.9, lean: 0.16, head: -0.1 }),
    k({ ...legs(1, 0.95, -0.65, 0.15), sway: -5, twist: 0, lean: -0.2, blade: -0.3, shoulder: 1.8, dx: -8 }),
    k({ ...STAGGER, sway: -3, lean: -0.05, blade: 0.2, dx: -8 }),
  ] },
  hunt_dagger: { lead: 6, keys: [
    k({ ...DEEP, sway: -6, twist: -1, lean: 0.45, shoulderB: -1.2, elbowB: 1.6, blade: 1 }),
    k({ ...DEEP, sway: 6, twist: -0.6, lean: 0.7, head: -0.3, shoulderB: -0.8, elbowB: 1.2, blade: 1.3 }),
    k({ ...legs(0.7, 0.4, -1, 0.2), sway: 8, twist: 1, lean: 0.1, shoulderB: 2.5, elbowB: 0.1, blade: -0.5, dx: 10 }),
    k({ ...STAGGER, sway: -2, twist: -0.4, lean: -0.1, blade: -0.15, shoulder: 1.75 }),
  ] },
  hunt_shield: { lead: 5, kick: 0.7, keys: [
    k({ ...STAGGER, sway: -2, lean: 0.15, shoulderB: 1.7, elbowB: 1.3 }),
    k({ ...KNEEL, sway: 2, twist: -0.3, lean: 0.3, head: -0.2, shoulderB: 1.45, elbowB: 1.5 }),
    k({ ...KNEEL, sway: -2, lean: 0.14, blade: -0.18, shoulderB: 1.45, elbowB: 1.5 }),
    k({ ...STAGGER, lean: 0.12, shoulderB: 1.6, elbowB: 1.2 }),
  ] },
  shield_cannon: { lead: 7, keys: [
    k({ ...STAGGER, sway: -4, twist: -0.8, shoulderB: -0.6, elbowB: 1.4 }),
    k({ ...legs(0.3, 0.35, -0.9, 0.8), sway: -7, twist: -1, lean: -0.2, shoulderB: -1.7, elbowB: 1.1, blade: 0.6 }),
    k({ ...legs(1.1, 0.9, -0.8, 0.1), sway: 8, twist: 1, lean: 0.4, shoulderB: 1.7, elbowB: 0.05, blade: 1.2 }),
    k({ ...legs(1, 0.9, -0.7, 0.3), sway: 5, twist: 0.7, lean: 0.45, shoulderB: 0.4, blade: 1.2 }),
  ] },
  twin_storm: { lead: 4, keys: [
    k({ ...STAGGER, lean: 0.2, shoulder: 0.9, elbow: 1.6, shoulderB: 1.2, elbowB: 1.8, blade: -1.2 }),
    k({ ...legs(0.7, 1, -0.6, 0.8), lean: 0.35, head: 0.2, shoulder: 0.7, elbow: 2, shoulderB: 0.9, elbowB: 2.1, blade: -1.7 }),
    k({ ...legs(0.75, 0.4, -0.75, 0.3), twist: 0.4, lean: -0.15, head: -0.15, shoulder: 2.2, shoulderB: -2, elbowB: 0.2, blade: -0.7 }),
    k({ ...STAGGER, lean: -0.05, shoulderB: -1.2, elbowB: 0.5, blade: 0.1 }),
  ] },
  quick_loader: { lead: 2, keys: [
    k({ ...STAGGER, lean: 0.15, blade: 0.7, shoulder: 1.1, elbow: 0.8 }),
    k({ ...STAGGER, sway: -2, lean: 0.25, head: 0.25, blade: 0.9, shoulder: 0.9, elbow: 1.2, shoulderB: 0.3, elbowB: 1.9 }),
    k({ ...STAGGER, sway: 2, lean: 0.12, blade: 0.4, shoulder: 1.2, elbow: 0.8, shoulderB: 1.3, elbowB: 0.5 }),
    k({ ...STAGGER, blade: -0.1 }),
  ] },
};

/**
 * Torso and hips per skill, as [anticipate, load, drive, follow]. The shooter hunches
 * over the stock to load, the chest is thrown back by the shot, then settles forward.
 * The pelvis braces more than it turns. No `plant` where a knee is on the ground.
 */
const BODY: Record<string, { chest: number[]; pelvis: number[]; plant: number }> = {
  vanquisher: { chest: [0.15, 0.4, -0.55, -0.15], pelvis: [-0.3, -0.9, 0.7, 0.2], plant: 0 },
  cross_fire_release: { chest: [0.15, 0.32, -0.25, -0.18], pelvis: [-0.2, -0.6, -0.1, -0.2], plant: 1 },
  bg_piercing_release: { chest: [0.2, 0.38, -0.3, 0.15], pelvis: [-0.3, -0.7, 0.2, 0], plant: 1 },
  parabola_cannon: { chest: [0.1, 0.25, -0.45, 0.35], pelvis: [0.2, -0.5, 0.6, 0], plant: 0 },
  hunt_arrow: { chest: [0.1, 0.25, -0.4, -0.1], pelvis: [-0.4, -0.7, 0.4, 0], plant: 1 },
  hunt_dagger: { chest: [0.3, 0.45, -0.3, -0.15], pelvis: [-0.9, -0.5, 1, -0.2], plant: 1 },
  hunt_shield: { chest: [0.2, 0.35, -0.1, 0.18], pelvis: [0, -0.3, 0, 0], plant: 0 },
  shield_cannon: { chest: [-0.2, -0.45, 0.45, 0.35], pelvis: [-0.8, -1, 1, 0.7], plant: 1 },
  twin_storm: { chest: [0.25, 0.45, -0.45, -0.15], pelvis: [0, -0.3, 0.3, 0], plant: 1 },
  quick_loader: { chest: [0.2, 0.42, 0.15, 0], pelvis: [0, -0.2, 0.15, 0], plant: 1 },
};

const CHANNEL_LEAD: Partial<Record<keyof Pose, number>> = {
  thighF: 1, kneeF: 1, thighB: 1, kneeB: 1, sway: 1, dx: 0.5,
  pelvis: 0.9, plant: 0,
  lean: 0.65, chest: 0.5, twist: 0.65, shoulder: 0.3, elbow: 0.3, shoulderB: 0.3, elbowB: 0.3, blade: 0, head: -0.35,
};
const ease = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };

export interface BowgunAttack { id: string; frame: number; startup: number; active: number; recovery: number; shots?: number; spacing?: number }

/** The pose for `attack` this frame, or null if the skill has no motion of its own. */
export function bowgunPose(attack: BowgunAttack, ready: Pose): Pose | null {
  const move = MOVES[attack.id === 'cross_fire' ? 'quick_loader' : attack.id === 'bg_piercing' ? 'quick_loader' : attack.id];
  if (!move) return null;
  const { startup: s, active, recovery } = attack;
  const body = BODY[attack.id === 'cross_fire' || attack.id === 'bg_piercing' ? 'quick_loader' : attack.id];
  const [a, l, d, f] = move.keys.map((key, i) => (body ? { ...key, chest: body.chest[i], pelvis: body.pelvis[i], plant: body.plant } : key));
  const settle = s + active + recovery * 0.4;
  const times = [0, s * 0.4, s - 2, s + 2, Math.max(s + 9, settle), s + active + recovery];
  const keys: K[] = [ready, a, l, d, f, ready];
  const pose = { ...ready };
  for (const channel of Object.keys(CHANNEL_LEAD) as (keyof Pose)[]) {
    const t = Math.min(times[5], attack.frame + move.lead * CHANNEL_LEAD[channel]!);
    const i = Math.max(1, times.findIndex((at) => at >= t));
    const from = keys[i - 1][channel] ?? ready[channel], to = keys[i][channel] ?? ready[channel];
    // The strike snaps; everything else eases.
    const raw = (t - times[i - 1]) / Math.max(1, times[i] - times[i - 1]);
    pose[channel] = from + (to - from) * (i === 3 ? ease(raw * 1.6) : ease(raw));
  }
  // Each further bolt kicks hips, torso and weapon again.
  if (move.kick) {
    for (let n = 1; n < (attack.shots ?? 0); n++) {
      const age = attack.frame - (s + n * (attack.spacing ?? 7));
      if (age < 0 || age > 8) continue;
      const hit = move.kick * (1 - age / 8);
      pose.blade -= 0.22 * hit; pose.shoulder += 0.12 * hit; pose.lean -= 0.12 * hit; pose.chest -= 0.22 * hit; pose.sway -= 3 * hit; pose.dx -= 3 * hit;
    }
  }
  // While the load is held the weapon strains: chest creeps round and the hands tremble.
  const held = Math.min(1, Math.max(0, (attack.frame - s * 0.4) / Math.max(1, s * 0.6 - 3)));
  if (attack.frame < s - 2) {
    pose.twist -= 0.1 * held * (move.lead / 8);
    pose.dx += Math.sin(attack.frame * 1.7) * 0.4 * held;
    pose.blade += Math.sin(attack.frame * 0.9) * 0.015 * held;
  }
  // Weight: after the shot the muzzle drops past its line and bounces to rest.
  const since = attack.frame - (s + 4);
  if (since > 0) {
    const swing = (move.lead / 8) * 0.3 * Math.exp(-since / 14) * Math.sin(since / 4);
    pose.blade += swing;
    pose.elbow += swing * 0.6;
    pose.lean += swing * 0.25;
  }
  return pose;
}

/** The normal shot: brace, kick from the hips, ride the recoil down. `length` is the whole swing. */
export function bowgunAuto(t: number, length: number, ready: Pose): Pose {
  const u = Math.min(1, Math.max(0, t / Math.max(1, length)));
  const brace: K = k({ ...STAGGER, chest: 0.24, pelvis: -0.35, plant: 1, sway: 2, lean: 0.14, twist: -0.6 });
  const shot: K = k({ ...STAGGER, chest: -0.3, pelvis: 0.1, plant: 1, sway: -4, lean: -0.12, twist: -0.2, blade: -0.28, shoulder: 1.78, dx: -3 });
  const drop: K = k({ ...STAGGER, chest: 0.12, pelvis: -0.1, plant: 1, sway: -1, lean: 0.06, blade: 0.16, shoulder: 1.45, elbow: 0.25, dx: -2 });
  const keys = [ready, brace, shot, drop, ready], times = [0, 0.2, 0.34, 0.6, 1];
  const pose = { ...ready };
  for (const channel of Object.keys(CHANNEL_LEAD) as (keyof Pose)[]) {
    const at = Math.min(1, u + 0.06 * CHANNEL_LEAD[channel]!);
    const i = Math.max(1, times.findIndex((v) => v >= at));
    const from = keys[i - 1][channel] ?? ready[channel], to = keys[i][channel] ?? ready[channel];
    pose[channel] = from + (to - from) * ease((at - times[i - 1]) / (times[i] - times[i - 1]));
  }
  return pose;
}

/** Holding a charge: the stance sinks and coils a little further with each level. */
export function chargeStance(level: number, ready: Pose, t = 0): Pose {
  const p = Math.min(1, level / 5);
  const breath = Math.sin(t / 14);
  return { ...ready, ...HOLD, ...legs(0.55 + 0.4 * p, 0.45 + 0.6 * p, -0.55 - 0.25 * p, 0.3 + 0.15 * p), lean: 0.08 + 0.2 * p + breath * 0.02, twist: -0.5 - 0.4 * p, sway: -2 * p, blade: breath * 0.03 * (1 - p) + Math.sin(t * 0.9) * 0.012 * p };
}
