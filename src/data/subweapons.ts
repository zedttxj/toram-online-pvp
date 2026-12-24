import type { SubDef, SubId } from '../core/types';

export const SUBS: Record<SubId, SubDef> = {
  knuckles: {
    id: 'knuckles', name: 'Knuckles', blurb: 'Stun, armor break, posture spikes.',
    allowed: 'any', skill: 'knuckle_rush', autoDamageMultiplier: 1, autoHits: 1,
  },
  arrows: {
    id: 'arrows', name: 'Arrows', blurb: 'Ranged piercing. Sword + Arrows unlocks Poison.',
    allowed: 'any', skill: 'arrow_shot', autoDamageMultiplier: 1, autoHits: 1,
  },
  dualsword: {
    id: 'dualsword', name: 'Sword (Dual Sword)', blurb: 'Sword only. Double autos and Twin Blades.',
    allowed: ['sword'], skill: 'twin_blades', autoDamageMultiplier: 0.65, autoHits: 2,
  },
  daggers: {
    id: 'daggers', name: 'Daggers', blurb: 'Very low damage. L toggles MP Recovery: autos restore MP.',
    allowed: 'any', skill: null, autoDamageMultiplier: 0.3, autoHits: 1,
  },
};
export const SUB_IDS = Object.keys(SUBS) as SubId[];
