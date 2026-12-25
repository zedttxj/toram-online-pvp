import type { ClassId } from '../core/types';

/** Freeze frames at 60 Hz. Both fighters pause, so frame data is unaffected. */
export interface Feel {
  hit: number;
  heavyHit: number;
  deflect: number;
  /** Pause as a heavy or Smite skill starts winding up. 0 = none. */
  windup: number;
  heavySkills: string[];
}

const DEFAULT: Feel = { hit: 3, heavyHit: 6, deflect: 6, windup: 0, heavySkills: [] };

const BY_CLASS: Partial<Record<ClassId, Feel>> = {
  katana: { hit: 4, heavyHit: 8, deflect: 9, windup: 5, heavySkills: ['iai'] },
};

export const feelFor = (cls: ClassId): Feel => BY_CLASS[cls] ?? DEFAULT;
