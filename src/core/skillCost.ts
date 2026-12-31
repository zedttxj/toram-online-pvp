import { SKILLS } from '../data/skills';
import { SOULS } from '../data/souls';
import type { Fighter } from './Fighter';
import type { SkillDef } from './types';

/** MP price of Tenryu Ransei while its buff is up. */
const RECAST_MP = 10;

/** The skill that using `id` actually performs right now. */
export const skillToUse = (f: Fighter, id: string): SkillDef =>
  // Magic Cannon fires only once something is stored; before that it starts storing.
  // A charged skill that is already charging releases on the next use.
  SKILLS[id === 'magic_cannon' && f.charge === null ? 'cannon_charge'
    : f.charging?.id === id ? SKILLS[id].charged!.release
    : id];

/** Eternal Nightmare used again while it runs: ends it, for free. */
const endsNightmare = (f: Fighter, def: SkillDef): boolean => !!def.nightmare && f.nightmare.frames > 0;

/** Why a skill can't be used at all right now, whatever the MP. Empty when it can. */
export function skillRefusal(f: Fighter, def: SkillDef): '' | 'RECHARGING' | 'HP TOO LOW' {
  if (f.cooldowns[def.id] > 0) return 'RECHARGING';
  if (!def.nightmare || endsNightmare(f, def)) return '';
  if (f.nightmare.cooldown > 0) return 'RECHARGING';
  return f.hp <= f.def.hp * SOULS.nightmare.floor ? 'HP TOO LOW' : '';
}

/**
 * MP price before any combo tag. Combat charges this and the HUD shows it, so
 * the two cannot disagree. A combo's opener never carries a tag.
 */
export function skillCost(f: Fighter, def: SkillDef): { cost: number; discounted: boolean } {
  const recast = def.id === 'tenryu' && f.ransei.frames > 0;
  const full = endsNightmare(f, def) || (def.asura && f.asura) || (def.freeRepeat && f.freeRepeat === def.id) ? 0 : (recast ? RECAST_MP : def.mp);
  const discounted = f.halfMp && full > 0 && !def.halvesNextMp;
  return { cost: discounted ? Math.round(full / 2) : full, discounted };
}
