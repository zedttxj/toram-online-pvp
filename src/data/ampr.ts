/**
 * Auto attack and MP recovery tuning. MP values live here, apart from damage and skill
 * costs. Knife Combat's animation timing is the `knife_flurry` entry in skills.ts.
 */
import type { ClassId } from '../core/types';

export const AUTO = {
  /** Frames between auto attacks. */
  cooldown: 48,
  /** Swing when idle and in range. V still attacks by hand, including while moving. */
  automatic: true,
};

/** MP restored by one auto attack that lands. SubDef.amprMultiplier scales it. */
export const AMPR: Record<ClassId, number> = {
  katana: 6, sword: 6, twohand: 8, halberd: 7, mage: 7, marksman: 6, bowgun: 6, knuckle: 6,
};

/** MP everyone recovers each frame (60 per second). */
export const MP_REGEN = 0.08;

export const KNIFE = {
  /** MP for each strike that lands, so cancelling keeps only what already hit. */
  amprPerHit: 6,
  /** Damage of each strike, as a share of the class's auto damage. */
  damagePerHit: 0.1,
};

export const KNIFE_COMBAT = 'knife_combat';
export const KNIFE_FLURRY = 'knife_flurry';
