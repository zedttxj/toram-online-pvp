import type { ClassDef, ClassId } from '../core/types';

export const CLASSES: Record<ClassId, ClassDef> = {
  katana: {
    id: 'katana', name: 'Katana', blurb: 'Parry specialist and blink striker.', color: 0xe8566c,
    hp: 2850, hpSegments: 6, mp: 100, speed: 5.2, motionSpeedMultiplier: 1, dodgeExempt: false,
    autoGuard: null, guard: null, evasionCharges: 2, autoDamage: 29, autoRange: 105, skillU: 'zantei', skillI: 'shadowless',
  },
  sword: {
    id: 'sword', name: 'Sword', blurb: 'Balanced. Only class that can Dual Sword.', color: 0x4aa8ff,
    hp: 3150, hpSegments: 6, mp: 100, speed: 4.8, motionSpeedMultiplier: 1, dodgeExempt: false,
    autoGuard: { chance: 0.15, reduction: 0.5 }, guard: null, evasionCharges: 2, autoDamage: 26, autoRange: 100,
    skillU: 'trigger_slash', skillI: 'arcane_cross',
  },
  twohand: {
    id: 'twohand', name: 'Two-Hand Sword', blurb: 'Heavy hitter who can Block.', color: 0xf2a33c,
    hp: 3200, hpSegments: 7, mp: 90, speed: 4.0, motionSpeedMultiplier: 1, dodgeExempt: false,
    autoGuard: null, guard: { reduction: 0.9, rechargePerSecond: 12, mpRefund: 8, moveMultiplier: 0 }, evasionCharges: 1,
    autoDamage: 29, autoRange: 112, autoWindup: 14, skillU: 'cleaver', skillI: 'meteor_breaker',
    extraSkills: ['hammer_slam', 'lunar_slash', 'sonic_blade', 'storm_blaze', 'gladiate', 'soul_hunter_ths', 'eternal_nightmare'],
  },
  halberd: {
    id: 'halberd', name: 'Halberd', blurb: 'Long reach, sturdy auto-guard.', color: 0x59c98a,
    hp: 3300, hpSegments: 7, mp: 95, speed: 4.4, motionSpeedMultiplier: 1, dodgeExempt: false,
    autoGuard: { chance: 0.22, reduction: 0.4 }, guard: null, evasionCharges: 2, autoDamage: 26, autoRange: 150,
    skillU: 'crescent', skillI: 'lance',
    extraSkills: ['draconic_charge', 'dragon_tooth', 'strike_stab', 'chronos_drive', 'infinite_dimension', 'soul_hunter_hb', 'eternal_nightmare'],
    subSkills: { daggers: ['assassin_stab', 'backstep'] },
    // Sweeping Crescent and Dragon Lance also sit on U and I, so they can give up a slot.
    hotbarFirst: ['draconic_charge', 'dragon_tooth', 'strike_stab', 'assassin_stab', 'backstep', 'soul_hunter_hb', 'eternal_nightmare'],
  },
  mage: {
    id: 'mage', name: 'Mage', blurb: 'Ranged arcana, large MP pool.', color: 0xb678ff,
    hp: 2550, hpSegments: 5, mp: 140, speed: 4.3, motionSpeedMultiplier: 1, dodgeExempt: false,
    autoGuard: null, guard: null, evasionCharges: 2, autoDamage: 19, autoRange: 110, skillU: 'magic_arrows', skillI: 'magic_cannon',
    extraSkills: ['magic_lances', 'magic_impact', 'magic_storm', 'enchanted_barrier', 'maximizer'],
  },
  bowgun: {
    id: 'bowgun', name: 'Bowgun', blurb: 'Quick bolts. Sub-weapon changes the hunt.', color: 0x3fc9b5,
    hp: 2700, hpSegments: 5, mp: 110, speed: 5.2, motionSpeedMultiplier: 1, dodgeExempt: false,
    autoGuard: null, guard: null, evasionCharges: 2, autoDamage: 20, autoRange: 220, skillU: 'bg_piercing', skillI: 'hunt_arrow',
    extraSkills: ['cross_fire', 'twin_storm', 'vanquisher', 'parabola_cannon', 'quick_loader', 'kairiki_ranshin'],
  },
  // Provisional numbers (#96 is about movement and effects; not balanced).
  knuckle: {
    id: 'knuckle', name: 'Knuckles', blurb: 'Close-range martial artist. Slide in, chain strikes.', color: 0xff9a3c,
    hp: 2850, hpSegments: 6, mp: 110, speed: 5.0, motionSpeedMultiplier: 1, dodgeExempt: false,
    autoGuard: null, guard: null, evasionCharges: 3, autoDamage: 24, autoRange: 95, skillU: 'slide', skillI: 'goliath_punch',
    extraSkills: ['rush', 'triple_kick', 'shell_break', 'sonic_wave', 'floating_kick', 'geyser_kick', 'energy_control', 'chariot', 'asura_aura'],
    pursuit: 'pursuit_step', benched: ['floating_kick'],
  },
  marksman: {
    // The id stays 'marksman' so saved loadouts keep working.
    id: 'marksman', name: 'Bow', blurb: 'Charged shots, traps of falling arrows and spacing.', color: 0xd9d25a,
    hp: 2700, hpSegments: 5, mp: 110, speed: 4.9, motionSpeedMultiplier: 1, dodgeExempt: false,
    autoGuard: null, guard: null, evasionCharges: 2, autoDamage: 16, autoRange: 320, autoWindup: 14, autoShot: 'bow_arrow',
    skillU: 'pierce_shot', skillI: 'volley',
    extraSkills: ['retrograde_shot', 'bow_cross_fire', 'snipe', 'satellite_arrow', 'decoy_shot', 'vertical_air'],
  },
};
export const CLASS_IDS = Object.keys(CLASSES) as ClassId[];
