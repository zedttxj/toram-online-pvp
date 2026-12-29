import type { SubDef, SubId } from '../core/types';

export const AUTO_SWING_FRAMES = 12;

export const SUBS: Record<SubId, SubDef> = {
  knuckles: {
    id: 'knuckles', name: 'Knuckles', blurb: 'Stun, armor break, posture spikes.',
    skill: 'knuckle_rush', autoDamageMultiplier: 1, autoHits: 1,
    // Our own rule: Toram grants Evasion to Knuckles only as a main weapon.
    defense: { evasionCharges: 1 },
  },
  arrows: {
    id: 'arrows', name: 'Arrows', blurb: 'Ranged piercing. Sword + Arrows unlocks Poison.',
    skill: 'arrow_shot', autoDamageMultiplier: 1, autoHits: 1,
  },
  dualsword: {
    id: 'dualsword', name: 'Sword (Dual Sword)', blurb: 'Sword only. Double autos and a full set of twin blade skills.',
    skill: 'twin_blades', autoDamageMultiplier: 0.65, autoHits: 2,
    autoSwingFrames: 24, amprMultiplier: 2,
    defense: { evasionRecharge: -0.25 },
    extraSkills: ['spinning_slash', 'phantom_slash', 'shining_cross', 'lunar_misfortune', 'storm_reaper', 'saber_aura'],
  },
  daggers: {
    id: 'daggers', name: 'Daggers', blurb: 'Weak autos, dagger skills. Knife Combat (hotbar skill): long flurries, fast MP.',
    defense: { evasionCharges: 1, evasionRecharge: 0.25 },
    skill: null, extraSkills: ['throwing_knife', 'poison_dagger', 'flincher_knife', 'arcane_strike', 'death_reception'], autoDamageMultiplier: 0.3, autoHits: 1, knifeCombat: true,
  },
  shield: {
    id: 'shield', name: 'Shield', blurb: 'Bowgun only. Multiple Hunt fires from behind cover.',
    defense: { grantsGuard: { reduction: 0.5, rechargePerSecond: 8, mpRefund: 0, moveMultiplier: 0.3 } },
    skill: 'shield_cannon', autoDamageMultiplier: 1, autoHits: 1,
  },
  /** For classes that can't equip anything. */
  none: {
    id: 'none', name: 'No sub-weapon', blurb: 'Both hands hold the main weapon.',
    skill: null, autoDamageMultiplier: 1, autoHits: 1,
  },
};
/** The equippable sub-weapons, in UI order. */
export const SUB_IDS = (Object.keys(SUBS) as SubId[]).filter((id) => id !== 'none');
