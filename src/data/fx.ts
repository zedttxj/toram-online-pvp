/** Cosmetic configuration only. Nothing here touches damage, MP or frame data. */
import type { ClassId } from '../core/types';

export interface Theme {
  edge: number;
  core: number;
}

/** How an attack is drawn. Each style is implemented once in render/fx/ClassFx. */
export type FxStyle =
  | 'katana' // thin layered crescents
  | 'blade' // straight diagonal cuts
  | 'cross' // two crossing strokes
  | 'reception' // a pillar of light and a widening burst
  | 'flurry' // small alternating cuts
  | 'thrust' // piercing streaks
  | 'lance' // one long spear line
  | 'sweep' // wide flat arc
  | 'cleave' // thick overhead arc with ground impact
  | 'fist' // punch bursts
  | 'staff' // sparkles
  | 'cast' // rune circle, for spells
  | 'bow'; // bow snap and muzzle cone

export interface ClassFxDef {
  theme: Theme;
  /** Player two's default, so mirror matches stay readable. */
  rival: Theme;
  /** Style of the auto attack. */
  auto: FxStyle;
  /** Shake for this class's great cleaves. 0 = none. */
  shake: number;
  /** Weapon glow when idle (WebGL only). */
  idleGlow: number;
}

export interface SkillFx {
  style?: FxStyle;
  theme?: Theme;
  /** Bigger effects, a pulsing windup and a windup freeze. */
  heavy?: boolean;
  /** Afterimages while the attack is active. */
  lunge?: boolean;
  /** Extra particles that linger on the target. */
  linger?: 'poison';
}

const t = (edge: number, core: number): Theme => ({ edge, core });

export const CLASS_FX: Record<ClassId, ClassFxDef> = {
  katana: { theme: t(0xff8a2a, 0xfff0d0), rival: t(0x3fb8ff, 0xe4f8ff), auto: 'katana', shake: 0, idleGlow: 1 },
  sword: { theme: t(0x3f8cff, 0xfff6d8), rival: t(0x38d6c4, 0xeafffb), auto: 'blade', shake: 0.003, idleGlow: 0 },
  twohand: { theme: t(0xff6a1f, 0xffd36b), rival: t(0xd8432f, 0xffb199), auto: 'cleave', shake: 0.007, idleGlow: 0 },
  halberd: { theme: t(0x35d07f, 0xe9ffd9), rival: t(0xa8d63a, 0xfbffdc), auto: 'thrust', shake: 0.004, idleGlow: 0 },
  mage: { theme: t(0x9b5cff, 0x9ff4ff), rival: t(0xff5cc8, 0xffe0f6), auto: 'staff', shake: 0.003, idleGlow: 2 },
  bowgun: { theme: t(0x35d6c0, 0xe6fffb), rival: t(0xff8a5c, 0xffeadf), auto: 'bow', shake: 0.002, idleGlow: 0 },
  knuckle: { theme: t(0xffa23c, 0xfff3d6), rival: t(0x4fd0ff, 0xe6f9ff), auto: 'fist', shake: 0.004, idleGlow: 0 },
  marksman: { theme: t(0xd9c63a, 0xfffbe0), rival: t(0xff9d3a, 0xffedd0), auto: 'bow', shake: 0.002, idleGlow: 0 },
};

export const SKILL_FX: Record<string, SkillFx> = {
  zantei: { style: 'katana', theme: t(0x5ce1e6, 0xffffff) },
  zantei_counter: { style: 'katana', theme: t(0x5ce1e6, 0xffffff), heavy: true, lunge: true },
  triple_thrust: { style: 'thrust', theme: t(0xff3f62, 0xffe3e8) },
  tenryu: { style: 'katana', theme: t(0xffd25a, 0xfffbe8) },
  kasumisetsu: { style: 'katana', theme: t(0xff8fc0, 0xffeef6) },
  shadowless: { style: 'katana', theme: t(0xa855f7, 0xf3e4ff), heavy: true },
  garyou: { style: 'katana', theme: t(0xff7a1a, 0xfff0d0), heavy: true },
  divine_slash: { style: 'katana', theme: t(0xc9a2ff, 0xffffff), heavy: true, lunge: true },

  trigger_slash: { style: 'blade', theme: t(0xc8dcff, 0xffffff) },
  arcane_cross: { style: 'cross', theme: t(0x7a6bff, 0xe6e0ff) },
  poison_reception: { style: 'cross', theme: t(0x5fd13a, 0xdcffb0), heavy: true, linger: 'poison' },

  cleaver: { style: 'cleave', heavy: true },
  hammer_slam: { style: 'cleave', theme: t(0xffb02a, 0xfff3c4), heavy: true },
  lunar_slash: { style: 'blade', theme: t(0x9fb4ff, 0xffffff), heavy: true },
  sonic_blade: { style: 'thrust', theme: t(0x8fd0ff, 0xffffff), lunge: true },
  storm_blaze: { style: 'sweep', theme: t(0x6fe8b0, 0xeafff4) },
  soul_hunter_ths: { heavy: true, theme: t(0xd90f35, 0xffd9e0) },
  soul_hunter_hb: { theme: t(0xd90f35, 0xffd9e0) },
  eternal_nightmare: { theme: t(0x7b35c9, 0xd9b3ff) },
  gladiate: { theme: t(0xffd36b, 0xfff6d8) },
  meteor_breaker: { style: 'cleave', theme: t(0xff3b1f, 0xfff0a0), heavy: true, lunge: true },

  draconic_charge: { style: 'lance', theme: t(0xffa126, 0xfff2c4), heavy: true },
  dragon_tooth: { style: 'thrust', theme: t(0xff5a3c, 0xffe4a0), heavy: true },
  strike_stab: { style: 'thrust', theme: t(0x49e39a, 0xffffff) },
  chronos_drive: { style: 'thrust', theme: t(0x9d86ff, 0xf0e8ff) },
  infinite_dimension: { style: 'thrust', theme: t(0x6a5cff, 0xd8f4ff) },
  assassin_stab: { style: 'thrust', theme: t(0xd8406e, 0xffd6e4) },
  backstep: { theme: t(0x7de0ff, 0xffffff) },
  crescent: { style: 'sweep' },
  lance: { style: 'lance', theme: t(0x22e0c0, 0xffffff), heavy: true, lunge: true },

  magic_arrows: { style: 'cast' },
  magic_lances: { style: 'cast', theme: t(0x6f8cff, 0xffffff), heavy: true },
  magic_impact: { style: 'cast', theme: t(0xd98cff, 0xffffff) },
  magic_storm: { style: 'cast', theme: t(0x6fe8d0, 0xeafffb), heavy: true },
  magic_cannon: { style: 'cast', theme: t(0xffa63a, 0xfff4d0), heavy: true },
  cannon_charge: { style: 'cast', theme: t(0xffa63a, 0xfff4d0) },
  enchanted_barrier: { theme: t(0x7fd4ff, 0xffffff) },
  maximizer: { theme: t(0x4a93ff, 0xd6ecff) },

  pierce_shot: { style: 'bow', theme: t(0x2fd6ff, 0xffffff) },
  volley: { style: 'bow', theme: t(0xffa51f, 0xfff0c0) },
  retrograde_shot: { style: 'bow', theme: t(0xb8ff2e, 0xf6ffd8) },
  bow_cross_fire: { theme: t(0x5dffc0, 0xffffff) },
  bow_cross_fire_release: { style: 'bow', theme: t(0x5dffc0, 0xffffff), heavy: true },
  vanquisher: { theme: t(0xffa51f, 0xfff3c4) }, cross_fire: { theme: t(0x5dffc0, 0xffffff) },
  cross_fire_release: { theme: t(0x5dffc0, 0xffffff), heavy: true }, bg_piercing_release: { theme: t(0x35e0ff, 0xffffff) },
  hunt_arrow: { theme: t(0xffd54a, 0xffffff) }, hunt_dagger: { theme: t(0xa6ff3d, 0xf6ffe0) }, hunt_shield: { theme: t(0x5aa9ff, 0xffffff) },
  parabola_cannon: { theme: t(0x4df3ff, 0xffffff) }, shield_cannon: { theme: t(0x3d6bff, 0xeaf0ff) },
  snipe: { style: 'bow', theme: t(0xdfe8ff, 0xffffff), heavy: true },
  satellite_arrow: { style: 'bow', theme: t(0xffd91f, 0xfffbe0) },
  decoy_shot: { style: 'bow', theme: t(0xc48aff, 0xf6eaff) },
  vertical_air: { style: 'bow', theme: t(0x1ff0e0, 0xeafffd) },

  knuckle_rush: { style: 'fist', theme: t(0xffb347, 0xffffff) },

  slide: { style: 'fist', theme: t(0xffd9a0, 0xffffff) },
  rush: { style: 'fist', theme: t(0xfff0d8, 0xffffff) },
  triple_kick: { style: 'fist', theme: t(0xffb040, 0xfff3d6) },
  shell_break: { style: 'fist', theme: t(0xffe07a, 0xffffff), heavy: true },
  sonic_wave: { style: 'fist', theme: t(0xc9b8ff, 0xffffff) },
  floating_kick: { style: 'fist', theme: t(0xff8fb8, 0xfff0f6) },
  geyser_kick: { style: 'fist', theme: t(0x58c8ff, 0xeafaff), heavy: true },
  goliath_punch: { style: 'fist', theme: t(0xff7a1a, 0xffe9b0), heavy: true },
  energy_control: { style: 'fist', theme: t(0x7fe6c8, 0xffffff) },
  energy_counter: { style: 'fist', theme: t(0x7fe6c8, 0xffffff), heavy: true },
  pursuit_step: { style: 'fist', theme: t(0xffd27a, 0xffffff) },
  chariot: { style: 'fist', theme: t(0xffa23c, 0xfff3d6) },
  chariot_release: { style: 'fist', theme: t(0xffc23a, 0xffffff), heavy: true },
  asura_aura: { style: 'fist', theme: t(0xff4060, 0xffd27a) },
  phantom_fist: { style: 'fist', theme: t(0xff8a3c, 0xffe9a0) },
  arrow_shot: { style: 'bow' },
  twin_blades: { style: 'flurry' },
  spinning_slash: { style: 'sweep', theme: t(0xbfe6ff, 0xffffff) },
  aerial_cut: { style: 'cleave', theme: t(0xffa63d, 0xfff1c4), heavy: true },
  phantom_slash: { style: 'flurry', theme: t(0xc9a0ff, 0xffffff) },
  shining_cross: { style: 'cross', theme: t(0xffe38a, 0xffffff), heavy: true },
  lunar_misfortune: { style: 'blade', theme: t(0xd8b8ff, 0xffffff) },
  lunar_retreat: { style: 'cast', theme: t(0xd8b8ff, 0xffffff) },
  storm_reaper: { style: 'cross', theme: t(0xff5f8a, 0xffe0ea) },
  saber_aura: { theme: t(0xffd23f, 0xfff6c8) },
  knife_combat: { theme: t(0x7de0ff, 0xe8fbff) },
  knife_flurry: { style: 'flurry', theme: t(0x7de0ff, 0xffffff) },

  throwing_knife: { style: 'blade', theme: t(0x7de0ff, 0xffffff) },
  poison_dagger: { style: 'blade', theme: t(0x5fd13a, 0xdcffb0), linger: 'poison' },
  flincher_knife: { style: 'flurry', theme: t(0xffd25a, 0xffffff), lunge: true },
  arcane_strike: { style: 'cross', theme: t(0x7de0ff, 0xfff6d8), heavy: true },

  death_reception: { style: 'reception', theme: t(0xc9d4ff, 0xffffff), heavy: true },

  shadow_step: { theme: t(0x8a6bd1, 0xd9ccff) },
  haste: { theme: t(0x66ffcc, 0xe0fff4) },
  focus: { theme: t(0x4aa8ff, 0xd6ecff) },
};

export const skillFx = (skill: string | null): SkillFx => (skill ? (SKILL_FX[skill] ?? {}) : {});

export function themeFor(cls: ClassId, player: 0 | 1, skill: string | null = null): Theme {
  return skillFx(skill).theme ?? (player === 0 ? CLASS_FX[cls].theme : CLASS_FX[cls].rival);
}
