import { SKILLS } from '../data/skills';
import type { Fighter } from './Fighter';
import type { SkillDef } from './types';

/** MP price of Tenryu Ransei while its buff is up. */
const RECAST_MP = 10;

/** The skill that using `id` actually performs right now. */
export const skillToUse = (f: Fighter, id: string): SkillDef =>
  // Magic Cannon fires only once something is stored; before that it starts storing.
  SKILLS[id === 'magic_cannon' && f.charge === null ? 'cannon_charge' : id];

/**
 * MP price before any combo tag. Combat charges this and the HUD shows it, so
 * the two cannot disagree. A combo's opener never carries a tag.
 */
export function skillCost(f: Fighter, def: SkillDef): { cost: number; discounted: boolean } {
  const recast = def.id === 'tenryu' && f.ransei.frames > 0;
  const full = def.freeRepeat && f.freeRepeat === def.id ? 0 : (recast ? RECAST_MP : def.mp);
  const discounted = f.halfMp && full > 0 && !def.halvesNextMp;
  return { cost: discounted ? Math.round(full / 2) : full, discounted };
}
