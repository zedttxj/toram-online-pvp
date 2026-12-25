import type { ClassId } from '../core/types';

/** Freeze frames at 60 Hz. Both fighters pause, so frame data is unaffected. */
export interface Feel {
  hit: number;
  heavyHit: number;
  deflect: number;
  /** Pause as a heavy (see data/fx) or Smite skill starts winding up. */
  windup: number;
}

export const FEEL: Record<ClassId, Feel> = {
  katana: { hit: 4, heavyHit: 8, deflect: 9, windup: 5 },
  sword: { hit: 3, heavyHit: 6, deflect: 8, windup: 3 },
  twohand: { hit: 5, heavyHit: 10, deflect: 6, windup: 6 },
  halberd: { hit: 3, heavyHit: 7, deflect: 6, windup: 4 },
  mage: { hit: 2, heavyHit: 5, deflect: 6, windup: 3 },
  marksman: { hit: 2, heavyHit: 5, deflect: 6, windup: 0 },
};

export const feelFor = (cls: ClassId): Feel => FEEL[cls];
