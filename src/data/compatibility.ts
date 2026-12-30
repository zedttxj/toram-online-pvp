import type { ClassId, SubId } from '../core/types';

/**
 * Which sub-weapons each class may equip. This is the only place the rules live.
 * Listed per class, so a new sub-weapon is unavailable to everyone until added here,
 * and a new class won't compile without an entry. The first entry is the fallback
 * when a loadout asks for something the class can't use.
 * Sources and class mappings: docs/subweapon-compatibility.md
 */
export const COMPATIBLE_SUBS: Record<ClassId, readonly Exclude<SubId, 'none'>[]> = {
  sword: ['knuckles', 'arrows', 'dualsword', 'daggers'],
  twohand: [], // both hands hold the main weapon
  halberd: ['arrows', 'daggers'],
  katana: ['daggers'],
  mage: ['knuckles', 'arrows', 'daggers'], // mapped to Staff (provisional)
  bowgun: ['arrows', 'daggers', 'shield'],
  knuckle: ['arrows', 'daggers'], // Toram also allows a shield, which here is Bowgun-only
  marksman: ['arrows'], // mapped to Bow, not Bowgun (provisional)
};
