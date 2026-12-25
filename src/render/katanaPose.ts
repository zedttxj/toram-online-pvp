import type { ActiveSkill, Fighter } from '../core/Fighter';

export interface Pose {
  /** Weapon rotation in radians; 0 points forward, negative is up. */
  blade: number;
  /** Forward body offset and crouch, in pixels. Visual only: hitboxes don't move. */
  lean: number;
  drop: number;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));
const pose = (blade: number, lean = 0, drop = 0): Pose => ({ blade, lean, drop });

function skillPose(a: ActiveSkill): Pose {
  const { id, startup, active } = a.def;
  const t = a.frame - startup;
  const windup = a.frame / startup;
  if (id === 'iai') {
    // Crouch with the blade drawn back, snap through in 3 frames, hold the follow-through.
    if (t < 0) return pose(lerp(0.6, 2.75, windup * 2), lerp(0, -12, windup), lerp(0, 7, windup));
    if (t < active + 8) return pose(lerp(2.75, -0.45, t / 3), lerp(-12, 26, t / 3), 4);
    return pose(0.5, 12);
  }
  if (id === 'zante') {
    // Upright guard for the whole deflect window.
    if (t < 0) return pose(-1.35, -5, 3);
    if (t < active) return pose(lerp(-2.3, 0.7, t / 3), 12);
    return pose(0.8, 5);
  }
  if (id === 'triple_thrust') {
    if (t < 0) return pose(0, lerp(0, -16, windup), 4);
    if (t < active) {
      const beat = (t % (active / a.def.hits)) / (active / a.def.hits);
      return pose([-0.12, 0.16, 0.02][Math.min(2, Math.floor((t * a.def.hits) / active))], lerp(26, 4, beat), 2);
    }
    return pose(0.9, 2, 2);
  }
  if (t < 0) return pose(-2.1, -5);
  return t < active ? pose(0.15, 8) : pose(0.8, 3);
}

export function katanaPose(f: Fighter): Pose {
  if (f.action) return skillPose(f.action);
  // Auto attack: a quick downward cut across its 12 frames.
  if (f.autoSwing > 0) return pose(lerp(-1.8, 0.8, (12 - f.autoSwing) / 4), 8);
  if (f.blocking) return pose(-1.57);
  return pose(-0.35);
}
