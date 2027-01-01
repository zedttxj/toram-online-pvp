import type * as Phaser from 'phaser';
import { EFFECTS, type IconKind, MARKS, SKILL_ICONS, WEAPONS } from '../data/skillIcons';

/** Badge shape and colour both show the category, so it reads without colour. */
const BADGES: Record<IconKind, { fill: number; points: number[] }> = {
  melee: { fill: 0x8e2f3c, points: [-11, -13, 11, -13, 13, -11, 13, 11, 11, 13, -11, 13, -13, 11, -13, -11] },
  ranged: { fill: 0x7a5a14, points: [0, -16, 16, 0, 0, 16, -16, 0] },
  spell: { fill: 0x55308f, points: [-8, -14, 8, -14, 16, 0, 8, 14, -8, 14, -16, 0] },
  support: { fill: 0x17685f, points: [-6, -14, 6, -14, 14, -6, 14, 6, 6, 14, -6, 14, -14, 6, -14, -6] },
};

const TONES: Record<string, number> = { s: 0xb9c6dc, h: 0xffffff, g: 0xe0ac45, w: 0x6b4128 };
/** Colour of the effect's glow, by category. */
const GLOW: Record<IconKind, number> = { melee: 0xff7a4d, ranged: 0xffd34d, spell: 0xc58bff, support: 0x5fffd9 };

/** Skills with an image in public/assets/icons/<weapon>/. The rest are drawn in code. */
const FOLDERS = {
  katana: ['zantei', 'zantei_counter', 'shadowless', 'triple_thrust', 'tenryu', 'kasumisetsu', 'garyou', 'divine_slash'],
  twohand: ['cleaver', 'hammer_slam', 'lunar_slash', 'sonic_blade', 'storm_blaze', 'gladiate', 'meteor_breaker'],
  dualsword: ['twin_blades', 'spinning_slash', 'aerial_cut', 'phantom_slash', 'shining_cross', 'lunar_misfortune', 'lunar_retreat', 'storm_reaper', 'saber_aura'],
  mage: ['magic_arrows', 'magic_lances', 'magic_impact', 'magic_storm', 'enchanted_barrier', 'maximizer', 'magic_cannon', 'cannon_charge'],
  knuckle: ['slide', 'rush', 'triple_kick', 'shell_break', 'sonic_wave', 'geyser_kick', 'goliath_punch', 'energy_control',
    'floating_kick', 'pursuit_step', 'chariot', 'chariot_release', 'asura_aura', 'energy_counter', 'knuckle_rush'],
  sword: ['trigger_slash', 'arcane_cross', 'poison_reception'],
  soul: ['soul_hunter_ths', 'soul_hunter_hb', 'eternal_nightmare'],
  halberd: ['crescent', 'lance', 'draconic_charge', 'dragon_tooth', 'strike_stab', 'chronos_drive', 'infinite_dimension', 'assassin_stab', 'backstep'],
  bow: ['pierce_shot', 'volley', 'retrograde_shot', 'bow_cross_fire', 'bow_cross_fire_release', 'snipe', 'satellite_arrow', 'decoy_shot', 'vertical_air', 'bow_arrow', 'arrow_shot'],
  bowgun: ['hunt_arrow', 'hunt_dagger', 'hunt_shield', 'cross_fire', 'cross_fire_release', 'bg_piercing', 'bg_piercing_release', 'twin_storm',
    'quick_loader', 'parabola_cannon', 'vanquisher', 'kairiki_ranshin', 'shield_cannon'],
  dagger: ['knife_combat', 'throwing_knife', 'poison_dagger', 'flincher_knife', 'arcane_strike', 'death_reception', 'knife_flurry'],
  support: ['shadow_step', 'haste', 'focus'],
};
export const ICON_FILES: Record<string, string> = Object.fromEntries(
  Object.entries(FOLDERS).flatMap(([folder, ids]) => ids.map((id) => [id, `assets/icons/${folder}/${id}.png`])),
);

export function loadSkillIcons(scene: Phaser.Scene): void {
  for (const [id, path] of Object.entries(ICON_FILES)) scene.load.image(`icon-${id}`, path);
}

/** Adds the skill's image, or the code-drawn icon if it has none or the file failed to load. */
export function addSkillIcon(scene: Phaser.Scene, skill: string, x: number, y: number, size: number) {
  const key = `icon-${skill}`;
  if (scene.textures.exists(key)) return scene.add.image(x, y, key).setDisplaySize(size, size);
  const g = scene.add.graphics();
  drawSkillIcon(g, skill, x, y, size);
  return g;
}

/** Draws `skill`'s icon centred on (x, y), `size` pixels across. Unknown skills draw nothing. */
export function drawSkillIcon(g: Phaser.GameObjects.Graphics, skill: string, x: number, y: number, size: number): void {
  const icon = SKILL_ICONS[skill];
  if (!icon) return;
  const [kind, weapon, effect, mark] = icon;
  const s = size / 32;
  const { fill, points } = BADGES[kind];
  const badge = [];
  for (let i = 0; i < points.length; i += 2) badge.push({ x: x + points[i] * s, y: y + points[i + 1] * s } as Phaser.Math.Vector2);
  g.fillStyle(fill).fillPoints(badge, true);
  g.lineStyle(1, 0xffe3a0, 0.8).strokePoints(badge, true);

  // A soft light in the middle gives the badge some depth.
  g.fillStyle(GLOW[kind], 0.22).fillCircle(x, y, 10 * s);

  const at = (n: number[], i: number) => ({ x: x + n[i] * s, y: y + n[i + 1] * s }) as Phaser.Math.Vector2;
  const stroke = (art: string, width: number, color: number, alpha = 1) => {
    g.lineStyle(Math.max(1, width * s), color, alpha);
    for (const line of art.split(';')) {
      if (line.startsWith('o ')) {
        const [cx, cy, r] = line.slice(2).split(' ').map(Number);
        g.strokeCircle(x + cx * s, y + cy * s, r * s);
      } else {
        const n = line.split(' ').map(Number);
        g.strokePoints(Array.from({ length: n.length / 2 }, (_, i) => at(n, i * 2)), false);
      }
    }
  };
  // Effect: a wide faint glow, a bright band, then a white-hot core.
  stroke(EFFECTS[effect], 5, GLOW[kind], 0.35);
  stroke(EFFECTS[effect], 2.4, GLOW[kind]);
  stroke(EFFECTS[effect], 0.9, 0xffffff, 0.9);
  for (const shape of WEAPONS[weapon].split(';')) {
    const [tone, ...rest] = shape.split(' ');
    const n = rest.map(Number);
    const outline = Array.from({ length: n.length / 2 }, (_, i) => at(n, i * 2));
    g.fillStyle(TONES[tone]).fillPoints(outline, true);
    if (tone !== 'h') g.lineStyle(Math.max(1, s), 0x14121c).strokePoints(outline, true);
  }
  if (mark) stroke(MARKS[mark], 2.2, 0x8ff0ff);
}
