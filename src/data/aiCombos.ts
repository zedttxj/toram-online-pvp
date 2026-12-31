/**
 * The AI's combos. Edit freely: the same budget, tags and rules as a player's apply,
 * and skills a kit can't use are dropped. Openers must differ within a class.
 * Entry format: 'skill' or 'skill:tag'. 'SUB' is the sub-weapon's skill.
 */
import type { ClassId, ComboRole } from '../core/types';

export const AI_COMBOS: Record<ClassId, { role: ComboRole; slots: string[] }[]> = {
  katana: [
    { role: 'damage', slots: ['tenryu', 'kasumisetsu:consecutive', 'shadowless:smite', 'garyou'] },
    { role: 'gapClose', slots: ['triple_thrust', 'tenryu:swift', 'shadowless:consecutive'] },
    { role: 'punish', slots: ['shadowless', 'garyou:smite', 'tenryu:consecutive'] },
    { role: 'resource', slots: ['SUB', 'tenryu:consecutive', 'triple_thrust:save', 'zantei'] },
    { role: 'defense', slots: ['zantei', 'tenryu:tough', 'kasumisetsu:consecutive'] },
    { role: 'resource', slots: ['poison_dagger', 'tenryu:consecutive', 'kasumisetsu:consecutive'] },
  ],
  // A preset whose opener the sub-weapon doesn't grant is simply dropped.
  sword: [
    { role: 'damage', slots: ['trigger_slash', 'arcane_cross:smite'] },
    { role: 'gapClose', slots: ['phantom_slash', 'twin_blades:swift', 'shining_cross:consecutive'] },
    { role: 'punish', slots: ['arcane_cross', 'trigger_slash:smite'] },
    { role: 'punish', slots: ['poison_reception', 'trigger_slash:smite'] },
    // Arrows: poison first, then cash it in; Arrow Shot covers distance.
    { role: 'damage', slots: ['trigger_slash', 'poison_reception:smite'] },
    { role: 'gapClose', slots: ['arrow_shot', 'trigger_slash:consecutive'] },
    { role: 'resource', slots: ['SUB', 'arcane_cross:consecutive'] },
    { role: 'defense', slots: ['spinning_slash', 'trigger_slash:tough'] },
    { role: 'defense', slots: ['poison_dagger', 'trigger_slash:tough', 'arcane_cross:bloodsucker'] },
  ],
  twohand: [
    { role: 'damage', slots: ['cleaver', 'hammer_slam:smite', 'lunar_slash:consecutive'] },
    { role: 'gapClose', slots: ['sonic_blade', 'cleaver:consecutive', 'hammer_slam:mindseye'] },
    { role: 'punish', slots: ['hammer_slam', 'meteor_breaker:smite'] },
    { role: 'resource', slots: ['storm_blaze', 'sonic_blade:consecutive', 'cleaver:consecutive'] },
    { role: 'defense', slots: ['lunar_slash', 'hammer_slam:tough', 'cleaver:bloodsucker'] },
  ],
  halberd: [
    { role: 'damage', slots: ['crescent', 'lance:smite', 'crescent:consecutive'] },
    { role: 'punish', slots: ['lance', 'crescent:smite'] },
    { role: 'resource', slots: ['SUB', 'crescent:save', 'lance:consecutive'] },
    { role: 'defense', slots: ['poison_dagger', 'crescent:tough', 'lance:bloodsucker'] },
  ],
  mage: [
    { role: 'damage', slots: ['magic_lances', 'magic_storm:consecutive', 'magic_arrows:smite'] },
    { role: 'gapClose', slots: ['magic_arrows', 'magic_lances:consecutive'] },
    { role: 'punish', slots: ['magic_storm', 'magic_lances:smite'] },
    { role: 'resource', slots: ['magic_impact', 'magic_storm:consecutive', 'maximizer'] },
    { role: 'defense', slots: ['enchanted_barrier', 'maximizer:swift'] },
    // One per sub-weapon; only the matching one can be opened.
    { role: 'punish', slots: ['knuckle_rush', 'magic_impact:consecutive', 'magic_lances:smite'] },
    { role: 'gapClose', slots: ['arrow_shot', 'magic_lances:consecutive', 'magic_storm:consecutive'] },
    { role: 'punish', slots: ['flincher_knife', 'magic_lances:smite', 'magic_arrows:consecutive'] },
  ],
  knuckle: [
    { role: 'gapClose', slots: ['slide', 'rush:consecutive', 'geyser_kick', 'goliath_punch'] },
    { role: 'damage', slots: ['shell_break', 'triple_kick:smite'] },
    { role: 'punish', slots: ['rush', 'geyser_kick:smite'] },
    { role: 'defense', slots: ['energy_control', 'sonic_wave'] },
  ],
  bowgun: [
    { role: 'damage', slots: ['bg_piercing', 'bg_piercing:consecutive'] },
    { role: 'damage', slots: ['hunt_arrow', 'bg_piercing:consecutive'] },
    { role: 'gapClose', slots: ['hunt_dagger', 'bg_piercing:consecutive'] },
    { role: 'damage', slots: ['hunt_shield', 'bg_piercing:consecutive'] },
  ],
  marksman: [
    // Cross Fire is free once charged; the Smite on it is the payoff.
    { role: 'damage', slots: ['snipe', 'bow_cross_fire:smite'] },
    { role: 'punish', slots: ['pierce_shot', 'retrograde_shot:consecutive'] },
    { role: 'defense', slots: ['vertical_air', 'retrograde_shot:consecutive'] },
    { role: 'resource', slots: ['decoy_shot', 'volley:consecutive', 'satellite_arrow:consecutive'] },
    { role: 'gapClose', slots: ['arrow_shot', 'pierce_shot:consecutive', 'volley:consecutive'] },
    { role: 'resource', slots: ['SUB', 'satellite_arrow:consecutive'] },
  ],
};
