/** Cosmetic only: how characters are shaded and how skills light them. */

/** What a part is made of. The number is written into the id pass the shader reads. */
export const MATERIAL = { cloth: 0, skin: 1, hair: 2, metal: 3, leather: 4, flat: 5, weapon: 6 } as const;
export type Material = keyof typeof MATERIAL;

/** Overall strengths. `?lighting=off` in the address bar turns the whole pass off. */
export const LIGHTING = {
  /** Texture pixels per screen pixel. 2 is smoother and costs more; 1 is cheapest, with jagged edges. */
  supersample: 1.5,
  /** Cool edge light from behind, tinted by the arena. 0 removes it. */
  rim: 0.55,
  /** Colored light from skills. */
  skill: 1,
  /** White-hot flash and ring where a strong attack lands. Lower it for less flashing. */
  impact: 1,
  /** A short shudder in bands on the heaviest hits, in pixels. 0 removes it. */
  jitter: 1.2,
};

/** How the energy moves over a character who is winding up. */
export const ELEMENT = { force: 0, fire: 1, electric: 2, arcane: 3, wind: 4 } as const;
export type Element = keyof typeof ELEMENT;

/**
 * 1: a short light where it lands. 2: the caster charges up and the target reacts.
 * 3: the same, wider and brighter. Skills not listed, and normal attacks, light nothing.
 */
export type Power = 0 | 1 | 2 | 3;

export interface SkillLight {
  power: Power;
  element: Element;
}

const s = (power: Power, element: Element = 'force'): SkillLight => ({ power, element });

export const SKILL_LIGHT: Record<string, SkillLight> = {
  zantei: s(1), zantei_counter: s(2, 'electric'), triple_thrust: s(1, 'fire'), tenryu: s(1, 'wind'),
  kasumisetsu: s(1, 'wind'), shadowless: s(2, 'arcane'), garyou: s(3, 'fire'), divine_slash: s(3, 'arcane'),
  trigger_slash: s(1), arcane_cross: s(2, 'arcane'), poison_reception: s(2, 'arcane'),
  cleaver: s(2), hammer_slam: s(2, 'fire'), lunar_slash: s(2, 'arcane'), sonic_blade: s(2, 'wind'),
  soul_hunter_ths: s(3), soul_hunter_hb: s(3), eternal_nightmare: s(1),
  storm_blaze: s(2, 'wind'), gladiate: s(1), meteor_breaker: s(3, 'fire'),
  draconic_charge: s(2, 'fire'), dragon_tooth: s(2, 'fire'), strike_stab: s(1), chronos_drive: s(1, 'arcane'), infinite_dimension: s(2, 'arcane'),
  crescent: s(1), lance: s(2, 'electric'),
  magic_arrows: s(1, 'arcane'), magic_lances: s(2, 'arcane'), magic_impact: s(2, 'arcane'),
  magic_storm: s(2, 'wind'), magic_cannon: s(3, 'fire'), cannon_charge: s(1, 'fire'),
  enchanted_barrier: s(1, 'electric'), maximizer: s(1, 'arcane'),
  vanquisher: s(3, 'fire'), cross_fire: s(2, 'wind'), cross_fire_release: s(3, 'wind'), bg_piercing_release: s(2, 'electric'),
  hunt_arrow: s(2, 'fire'), hunt_dagger: s(2, 'arcane'), hunt_shield: s(2, 'electric'), parabola_cannon: s(3, 'wind'), shield_cannon: s(2, 'force'),
  // The Bow also lights each of these from two sides: see render/lighting/bowLight.ts.
  pierce_shot: s(2, 'electric'), retrograde_shot: s(2, 'wind'), bow_cross_fire: s(2, 'wind'), bow_cross_fire_release: s(3, 'wind'),
  snipe: s(2, 'electric'), volley: s(2, 'fire'), satellite_arrow: s(3, 'arcane'), decoy_shot: s(1, 'arcane'), vertical_air: s(2, 'wind'),
  knuckle_rush: s(1, 'fire'), spinning_slash: s(1, 'wind'), aerial_cut: s(2, 'fire'),
  phantom_slash: s(2, 'arcane'), shining_cross: s(2), lunar_misfortune: s(2, 'arcane'),
  storm_reaper: s(2, 'electric'), saber_aura: s(2), arcane_strike: s(2, 'arcane'),
  death_reception: s(3, 'arcane'), shadow_step: s(1, 'arcane'), haste: s(1, 'wind'), focus: s(1, 'arcane'),
  flincher_knife: s(1), poison_dagger: s(1),
  // Knuckles. Kept low: only the big commitments reach the floor (2) or flare wide (3).
  slide: s(1, 'wind'), rush: s(1, 'fire'), triple_kick: s(1, 'wind'), shell_break: s(2), sonic_wave: s(1, 'arcane'),
  floating_kick: s(1), geyser_kick: s(2, 'wind'), goliath_punch: s(3, 'fire'), energy_control: s(1, 'arcane'),
  energy_counter: s(2, 'arcane'), pursuit_step: s(1), chariot: s(2, 'fire'), chariot_release: s(3, 'fire'),
  asura_aura: s(2, 'fire'), asura_release: s(2, 'arcane'), abstract_step: s(1, 'arcane'),
};

/** Skills that leave the floor glowing and split for a moment where they land. */
export const GROUND_SCAR: Record<string, number> = { goliath_punch: 1, chariot_release: 0.6, geyser_kick: 0.6, asura_aura: 0.8 };

export function skillLight(skill: string | null, smite = false): SkillLight {
  const base = (skill && SKILL_LIGHT[skill]) || s(0);
  return smite ? { ...base, power: Math.min(3, base.power + 1) as Power } : base;
}
