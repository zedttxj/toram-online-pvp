import { CLASSES } from '../data/classes';
import { SKILLS, SUPPORT_SKILLS } from '../data/skills';
import { SUBS, SUB_IDS } from '../data/subweapons';
import type { ClassId, Combo, Loadout, SubId } from './types';

export const canEquip = (cls: ClassId, sub: SubId): boolean => {
  const allowed = SUBS[sub].allowed;
  return allowed === 'any' || allowed.includes(cls);
};

export const hasPoisonSynergy = (cls: ClassId, sub: SubId): boolean => cls === 'sword' && sub === 'arrows';

/** The I skill, after synergies. */
export const specialSkill = (cls: ClassId, sub: SubId): string =>
  hasPoisonSynergy(cls, sub) ? 'poison_reception' : CLASSES[cls].skillI;

export function skillPool(cls: ClassId, sub: SubId): string[] {
  const subSkill = SUBS[sub].skill;
  const ids = [CLASSES[cls].skillU, specialSkill(cls, sub), ...(subSkill ? [subSkill] : []), ...SUPPORT_SKILLS];
  if (cls === 'katana') ids.splice(1, 0, 'triple_thrust');
  return ids.filter((id) => id in SKILLS);
}

export function defaultCombos(cls: ClassId, sub: SubId): [Combo, Combo] {
  const u = CLASSES[cls].skillU;
  const special = specialSkill(cls, sub);
  const subSkill = SUBS[sub].skill;
  return [
    [{ skill: u, tag: 'none' }, { skill: special, tag: 'consecutive' }, { skill: subSkill ?? u, tag: 'smite' }],
    [{ skill: subSkill ?? 'shadow_step', tag: 'none' }, { skill: u, tag: 'blood' }],
  ];
}

/** Enforces every loadout rule. Run on each edit and again at match start. */
export function sanitize(input: Loadout): Loadout {
  const cls = input.cls;
  const sub = canEquip(cls, input.sub) ? input.sub : SUB_IDS.find((s) => canEquip(cls, s))!;
  const pool = skillPool(cls, sub);
  const fix = (combo: Combo): Combo =>
    combo
      .filter((slot) => pool.includes(slot.skill))
      .slice(0, 3)
      .map((slot, i) => ({ skill: slot.skill, tag: i === 0 ? 'none' : slot.tag }));
  const fallback = defaultCombos(cls, sub);
  const combos = input.combos.map((c, i) => {
    const fixed = fix(c);
    return fixed.length ? fixed : fallback[i];
  }) as [Combo, Combo];
  return { cls, sub, combos };
}

export const makeLoadout = (cls: ClassId, sub: SubId): Loadout =>
  sanitize({ cls, sub, combos: defaultCombos(cls, canEquip(cls, sub) ? sub : 'knuckles') });
