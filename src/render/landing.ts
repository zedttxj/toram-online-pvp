/**
 * Impact absorption on touchdown, added on top of whatever the fighter is doing with
 * their feet. Every jump here falls equally far, so weight comes from the weapon.
 * Cosmetic only: it never delays an input.
 */
import type { ClassId } from '../core/types';
import { JUMP_VY } from '../config';
import type { Pose } from './skeleton';

const WEIGHT: Partial<Record<ClassId, number>> = {
  katana: 0.85, knuckle: 0.85, marksman: 0.9, mage: 0.9, sword: 1, halberd: 1.25, twohand: 1.45,
};

export interface Landing {
  elapsed: number;
  duration: number;
  strength: number;
}

/** `fallSpeed` is the downward speed on the last airborne frame. */
export function touchdown(cls: ClassId, fallSpeed: number): Landing {
  const strength = (WEIGHT[cls] ?? 1) * Math.min(1.2, Math.max(0.35, fallSpeed / Math.abs(JUMP_VY)));
  return { elapsed: 0, duration: Math.round(10 + 10 * strength), strength };
}

const smooth = (t: number) => t * t * (3 - 2 * t);

/** 0 standing, 1 full compression, slightly below 0 on the rebound. */
export function compression(t: number): number {
  if (t <= 0 || t >= 1) return 0;
  if (t < 0.22) return smooth(t / 0.22) * 0.55 + 0.45 * (t / 0.22);
  if (t < 0.75) return 1 - 1.1 * smooth((t - 0.22) / 0.53);
  return -0.1 * (1 - smooth((t - 0.75) / 0.25));
}

/** Hips drop and go back, chest and head follow, the free arm balances, the weapon dips. */
export function absorb(pose: Pose, landing: Landing, scale: number): void {
  const k = compression(landing.elapsed / landing.duration) * landing.strength * scale;
  if (!k) return;
  // A thigh turning half as far as its knee bends keeps that foot where it was.
  pose.kneeF += 0.95 * k;
  pose.thighF += 0.475 * k;
  pose.kneeB += 0.85 * k;
  pose.thighB += 0.425 * k;
  pose.sway -= 3 * k;
  pose.lean += 0.26 * k;
  pose.head += 0.16 * k;
  pose.shoulderB += 0.55 * k;
  pose.shoulder += 0.12 * k;
  pose.blade += 0.3 * k;
}
