/** Skill icon art, on a grid from -16 to 16. */
export type IconKind = 'melee' | 'ranged' | 'spell' | 'support';

/**
 * Weapons, pointing up and to the right. Shapes are split by ';', each "tone x y x y ...":
 * s steel, h highlight, g gold, w wood.
 */
export const WEAPONS = {
  katana: 's -5 4 -1 -3 5 -9 11 -12 8 -6 2 1 -3 6;h -3 3 1 -3 6 -8 10 -11 0 0;g -7 3 -3 7 -4 8 -8 4;w -7 6 -6 7 -10 12 -12 10',
  sword: 's -5 3 7 -10 11 -11 10 -7 -3 5;h -4 4 10 -10 7 -10 -5 3;g -8 0 0 8 -2 9 -9 2;w -6 5 -5 6 -9 11 -11 9',
  twin: 's -9 3 8 -12 11 -12 11 -9 -6 6;s 9 3 -8 -12 -11 -12 -11 -9 6 6;g -10 2 -5 8 -8 10 -12 5;g 10 2 5 8 8 10 12 5',
  knife: 's -3 2 4 -8 9 -10 8 -4 1 5;h -2 3 8 -9 4 -7;g -5 0 3 8 1 9 -6 2;w -4 5 -3 6 -7 11 -9 9',
  hammer: 'w -10 9 1 -3 3 -1 -8 11;s -3 -8 3 -12 12 -3 7 2;h -3 -8 3 -12 5 -10 -1 -6',
  spear: 'w -12 11 3 -5 5 -3 -10 13;s 2 -6 12 -12 6 -2;h 3 -6 12 -12 5 -5;g 1 -5 3 -7 7 -3 5 -1',
  arrow: 'w -11 10 5 -7 7 -5 -9 12;s 3 -9 12 -12 9 -3;g -12 5 -7 7 -9 10;g -5 12 -7 7 -10 9',
  fist: 'g -9 2 -4 -3 2 6 -3 11;s -5 -4 3 -10 10 -5 10 2 3 7;h -3 -4 3 -8 5 -6 -1 -2',
  shield: 'g -9 -10 9 -10 9 2 0 11 -9 2;s -6 -7 6 -7 6 1 0 7 -6 1;h -6 -7 0 -7 0 7 -6 1',
  orb: 'g 0 -9 8 -4 8 4 0 9 -8 4 -8 -4;h -4 -5 2 -6 -1 -1 -5 1',
};

/** Glowing strokes drawn behind the weapon: "x y x y ..." split by ';'. */
export const EFFECTS = {
  slash: '-12 -4 -4 -11 6 -10 12 -2 13 7',
  cross: '-13 -13 13 13;13 -13 -13 13',
  parry: '-13 -6 13 6;4 -12 6 -5 13 -6 8 0 12 5',
  dash: '-14 -6 -2 -6;-14 1 -5 1;-14 8 -8 8',
  thrust: '-4 -13 12 -13 12 3;-12 0 0 -12;0 12 12 0',
  spin: '-11 -5 -4 -12 6 -11 12 -3 10 8 1 13 -8 10 -12 2',
  crescent: '-10 -12 4 -9 11 1 10 13 5 3 -2 -5 -10 -12',
  impact: '-13 11 -5 7 0 13 5 7 13 11;0 7 0 13;-9 3 -13 0;9 3 13 0',
  volley: '-13 -4 -3 -13;-4 13 13 -4;-9 2 1 -9',
  bolt: '6 -14 -2 -2 5 -3 -8 14',
  wave: '-13 -8 -3 -6 5 2 8 13;-8 -13 4 -9 11 -1 13 9',
  burst: '0 -14 0 -9;0 9 0 14;-14 0 -9 0;9 0 14 0;-10 -10 -7 -7;7 7 10 10;-10 10 -7 7;7 -7 10 -10',
  rise: '-12 0 -8 -8 -4 0;4 0 8 -8 12 0;-12 11 -8 3 -4 11;4 11 8 3 12 11',
};

/** A small corner mark tells apart skills that share a glyph. */
export const MARKS = {
  drop: '6 2 3 7 6 9 9 7 6 2',
  moon: '8 2 4 4 4 7 8 9',
  plus: '6 3 6 9;3 6 9 6',
  back: '9 6 3 6;5 3 3 6 5 9',
  dot: 'o 6 6 2',
};

type Icon = [IconKind, keyof typeof WEAPONS, keyof typeof EFFECTS, (keyof typeof MARKS)?];

export const SKILL_ICONS: Record<string, Icon> = {
  bg_piercing: ['ranged', 'arrow', 'thrust', 'moon'], hunt_arrow: ['ranged', 'arrow', 'impact', 'plus'],
  hunt_dagger: ['ranged', 'knife', 'dash', 'back'], hunt_shield: ['ranged', 'shield', 'volley', 'dot'],
  cross_fire: ['ranged', 'arrow', 'cross', 'plus'], parabola_cannon: ['ranged', 'arrow', 'crescent', 'dot'],
  vanquisher: ['ranged', 'arrow', 'burst', 'plus'], kairiki_ranshin: ['support', 'fist', 'burst', 'plus'],
  shield_cannon: ['ranged', 'shield', 'thrust', 'dot'],
  twin_storm: ['support', 'twin', 'spin', 'dot'], quick_loader: ['support', 'arrow', 'rise', 'plus'],
  cross_fire_release: ['ranged', 'arrow', 'cross', 'plus'], bg_piercing_release: ['ranged', 'arrow', 'thrust', 'moon'],
  zantei: ['melee', 'katana', 'parry'],
  zantei_counter: ['melee', 'katana', 'cross', 'back'],
  shadowless: ['melee', 'katana', 'dash'],
  triple_thrust: ['melee', 'katana', 'thrust', 'plus'],
  tenryu: ['melee', 'katana', 'spin', 'dot'],
  kasumisetsu: ['melee', 'katana', 'crescent', 'dot'],
  garyou: ['melee', 'katana', 'impact', 'dot'],
  divine_slash: ['melee', 'katana', 'burst', 'plus'],
  trigger_slash: ['melee', 'sword', 'slash'],
  arcane_cross: ['melee', 'sword', 'cross'],
  poison_reception: ['melee', 'sword', 'cross', 'drop'],
  cleaver: ['melee', 'sword', 'impact'],
  hammer_slam: ['melee', 'hammer', 'impact'],
  lunar_slash: ['melee', 'sword', 'crescent', 'moon'],
  sonic_blade: ['ranged', 'sword', 'wave'],
  storm_blaze: ['ranged', 'sword', 'bolt'],
  gladiate: ['support', 'shield', 'parry', 'back'],
  meteor_breaker: ['melee', 'hammer', 'burst', 'dot'],
  crescent: ['melee', 'spear', 'crescent'],
  lance: ['melee', 'spear', 'thrust'],
  magic_arrows: ['spell', 'arrow', 'volley'],
  magic_lances: ['spell', 'spear', 'volley'],
  magic_impact: ['spell', 'orb', 'impact'],
  magic_storm: ['spell', 'orb', 'bolt'],
  magic_cannon: ['spell', 'orb', 'thrust', 'dot'],
  cannon_charge: ['spell', 'orb', 'spin', 'plus'],
  enchanted_barrier: ['spell', 'shield', 'spin'],
  maximizer: ['spell', 'orb', 'rise'],
  pierce_shot: ['ranged', 'arrow', 'thrust', 'dot'],
  volley: ['ranged', 'arrow', 'volley'],
  knuckle_rush: ['melee', 'fist', 'volley'],
  arrow_shot: ['ranged', 'arrow', 'dash'],
  twin_blades: ['melee', 'twin', 'slash'],
  spinning_slash: ['melee', 'twin', 'spin'],
  aerial_cut: ['melee', 'twin', 'rise', 'dot'],
  phantom_slash: ['melee', 'twin', 'dash'],
  shining_cross: ['ranged', 'twin', 'cross', 'plus'],
  lunar_misfortune: ['melee', 'twin', 'crescent', 'moon'],
  lunar_retreat: ['ranged', 'arrow', 'crescent', 'back'],
  storm_reaper: ['melee', 'twin', 'bolt', 'plus'],
  soul_hunter_ths: ['melee', 'sword', 'spin'],
  soul_hunter_hb: ['melee', 'sword', 'spin'],
  eternal_nightmare: ['support', 'orb', 'rise'],
  saber_aura: ['support', 'sword', 'rise', 'plus'],
  shadow_step: ['support', 'knife', 'dash'],
  haste: ['support', 'fist', 'rise'],
  focus: ['support', 'orb', 'burst'],
  knife_combat: ['support', 'knife', 'spin'],
  throwing_knife: ['ranged', 'knife', 'dash'],
  poison_dagger: ['ranged', 'knife', 'slash', 'drop'],
  flincher_knife: ['melee', 'knife', 'burst', 'dot'],
  arcane_strike: ['melee', 'knife', 'cross', 'plus'],
  death_reception: ['melee', 'knife', 'crescent', 'moon'],
  knife_flurry: ['melee', 'knife', 'volley'],
};
