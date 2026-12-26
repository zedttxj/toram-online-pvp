import type { ClassDef, ClassId, Equipment } from '../core/types';

export const CLASSES: Record<ClassId, ClassDef> = {
  katana: {
    id: 'katana', name: 'Katana', blurb: 'Parry specialist and blink striker.', color: 0xe8566c,
    hp: 950, mp: 100, speed: 5.2, motionSpeedMultiplier: 1, dodgeExempt: false,
    autoGuard: null, shield: null, autoDamage: 26, autoRange: 105, skillU: 'zantei', skillI: 'shadowless',
  },
  sword: {
    id: 'sword', name: 'Sword', blurb: 'Balanced. Only class that can Dual Sword.', color: 0x4aa8ff,
    hp: 1050, mp: 100, speed: 4.8, motionSpeedMultiplier: 1, dodgeExempt: false,
    autoGuard: { chance: 0.15, reduction: 0.5 }, shield: null, autoDamage: 24, autoRange: 100,
    skillU: 'trigger_slash', skillI: 'arcane_cross',
  },
  twohand: {
    id: 'twohand', name: 'Two-Hand Sword', blurb: 'Heavy hitter with a Shield HP block.', color: 0xf2a33c,
    hp: 1150, mp: 90, speed: 4.0, motionSpeedMultiplier: 1, dodgeExempt: false,
    autoGuard: null, shield: { max: 300, regenPerFrame: 0.45, reduction: 0.9, mpRefund: 8 },
    autoDamage: 36, autoRange: 112, autoWindup: 14, skillU: 'cleaver', skillI: 'meteor_breaker',
    extraSkills: ['hammer_slam', 'lunar_slash', 'sonic_blade', 'storm_blaze', 'gladiate'],
  },
  halberd: {
    id: 'halberd', name: 'Halberd', blurb: 'Long reach, sturdy auto-guard.', color: 0x59c98a,
    hp: 1100, mp: 95, speed: 4.4, motionSpeedMultiplier: 1, dodgeExempt: false,
    autoGuard: { chance: 0.22, reduction: 0.4 }, shield: null, autoDamage: 28, autoRange: 150,
    skillU: 'crescent', skillI: 'lance',
  },
  mage: {
    id: 'mage', name: 'Mage', blurb: 'Ranged arcana, large MP pool.', color: 0xb678ff,
    hp: 850, mp: 140, speed: 4.3, motionSpeedMultiplier: 1, dodgeExempt: false,
    autoGuard: null, shield: null, autoDamage: 18, autoRange: 110, skillU: 'magic_arrows', skillI: 'magic_cannon',
    extraSkills: ['magic_lances', 'magic_impact', 'magic_storm', 'enchanted_barrier', 'maximizer'],
  },
  marksman: {
    id: 'marksman', name: 'Marksman', blurb: 'Piercing shots and spacing.', color: 0xd9d25a,
    hp: 900, mp: 110, speed: 4.9, motionSpeedMultiplier: 1, dodgeExempt: false,
    autoGuard: null, shield: null, autoDamage: 20, autoRange: 110, skillU: 'pierce_shot', skillI: 'volley',
  },
};
export const CLASS_IDS = Object.keys(CLASSES) as ClassId[];

export const NO_EQUIPMENT: Equipment = {
  id: 'none', name: 'None', motionSpeedMultiplier: 1,
  guard: { autoGuardChanceBonus: 0, blockReductionBonus: 0, shieldMaxBonus: 0, blockMoveMultiplier: 0 },
};
