import type { SkillDef } from '../core/types';

const base = { mp: 0, startup: 10, active: 6, recovery: 18, damage: 0, hits: 1, range: 120, posture: 15, knockback: 6, stun: 14 };
const skill = (s: Partial<SkillDef> & Pick<SkillDef, 'id' | 'name' | 'desc' | 'comboOpener'>): SkillDef => ({ ...base, ...s });

const LIST: SkillDef[] = [
  // Katana
  skill({ id: 'zante', name: 'Zante', comboOpener: 'allowed', desc: 'Frames 1-30 (0.5s): deflect + heavy counter. Then a slash.',
    mp: 18, startup: 31, active: 5, recovery: 22, damage: 70, range: 130, deflect: { from: 0, to: 30, counterDamage: 180 } }),
  skill({ id: 'triple_thrust', name: 'Triple Thrust', comboOpener: 'allowed', desc: 'Blink behind on f18, 3 thrusts from f26. Long 30f endlag.',
    mp: 30, startup: 26, active: 18, recovery: 30, damage: 38, hits: 3, range: 110, teleportAt: 18 }),
  skill({ id: 'iai', name: 'Iai Flash', comboOpener: 'allowed', desc: 'Arcane quick-draw with long reach.',
    mp: 32, startup: 16, active: 4, recovery: 28, damage: 140, range: 200, posture: 30, knockback: 12, stun: 22 }),
  // Sword
  skill({ id: 'riposte', name: 'Riposte', comboOpener: 'allowed', desc: 'Frames 1-12: deflect + counter. Then a cut.',
    mp: 14, startup: 14, active: 5, recovery: 18, damage: 65, deflect: { from: 0, to: 12, counterDamage: 110 } }),
  skill({ id: 'arcane_cross', name: 'Arcane Cross', comboOpener: 'allowed', desc: 'Two-hit arcane strike.',
    mp: 30, startup: 14, active: 14, recovery: 24, damage: 65, hits: 2, range: 135 }),
  skill({ id: 'poison_reception', name: 'Poison Death Reception', comboOpener: 'allowed',
    desc: 'Sword + Arrows. Arcane strike that poisons: 14 dmg every 0.5s for 6s.',
    mp: 34, startup: 16, active: 6, recovery: 26, damage: 80, range: 140, dot: { frames: 360, interval: 30, damage: 14 } }),
  // Two-Hand Sword
  skill({ id: 'cleaver', name: 'Earth Cleaver', comboOpener: 'allowed', desc: 'Slow overhead with big posture damage.',
    mp: 20, startup: 20, active: 6, recovery: 26, damage: 125, range: 140, posture: 40, stun: 22 }),
  skill({ id: 'titan', name: 'Titan Smash', comboOpener: 'allowed', desc: 'Arcane finisher. Breaks armor.',
    mp: 38, startup: 30, active: 8, recovery: 34, damage: 200, range: 160, posture: 55, knockback: 14, stun: 30, armorBreak: 240 }),
  // Halberd
  skill({ id: 'crescent', name: 'Sweeping Crescent', comboOpener: 'allowed', desc: 'Wide two-hit sweep.',
    mp: 18, startup: 14, active: 14, recovery: 22, damage: 45, hits: 2, range: 175 }),
  skill({ id: 'lance', name: 'Dragon Lance', comboOpener: 'allowed', desc: 'Arcane thrust, very long reach.',
    mp: 32, startup: 20, active: 6, recovery: 30, damage: 150, range: 240, posture: 30, knockback: 14, stun: 22 }),
  // Mage
  skill({ id: 'arc_bolt', name: 'Arc Bolt', comboOpener: 'allowed', desc: 'Fast arcane projectile.',
    mp: 18, startup: 14, active: 2, recovery: 18, damage: 70,
    projectile: { speed: 11, count: 1, spacing: 1, pierce: false, texture: 'bolt' } }),
  skill({ id: 'nova', name: 'Arcane Nova', comboOpener: 'allowed', desc: 'Three piercing orbs.',
    mp: 45, startup: 24, active: 24, recovery: 28, damage: 70,
    projectile: { speed: 9, count: 3, spacing: 9, pierce: true, texture: 'bolt' } }),
  // Marksman
  skill({ id: 'pierce_shot', name: 'Piercing Shot', comboOpener: 'allowed', desc: 'Piercing arrow. Ignores auto-guard.',
    mp: 16, startup: 14, active: 2, recovery: 18, damage: 75,
    projectile: { speed: 15, count: 1, spacing: 1, pierce: true, texture: 'arrow' } }),
  skill({ id: 'volley', name: 'Rain Volley', comboOpener: 'allowed', desc: 'Four rapid arrows.',
    mp: 36, startup: 18, active: 28, recovery: 26, damage: 42,
    projectile: { speed: 13, count: 4, spacing: 7, pierce: false, texture: 'arrow' } }),
  // Sub-weapons
  skill({ id: 'knuckle_rush', name: 'Knuckle Rush', comboOpener: 'allowed', desc: 'Fast. Long stun, armor break, posture spike.',
    mp: 16, startup: 7, active: 10, recovery: 18, damage: 20, hits: 2, range: 90, posture: 35, stun: 30, armorBreak: 180 }),
  skill({ id: 'arrow_shot', name: 'Arrow Shot', comboOpener: 'allowed', desc: 'Piercing sidearm arrow.',
    mp: 12, startup: 12, active: 2, recovery: 18, damage: 55,
    projectile: { speed: 14, count: 1, spacing: 1, pierce: true, texture: 'arrow' } }),
  skill({ id: 'twin_blades', name: 'Twin Blades', comboOpener: 'allowed', desc: 'Dual Sword flurry, 4 hits.',
    mp: 24, startup: 10, active: 24, recovery: 24, damage: 32, hits: 4, range: 115, knockback: 2 }),
  // Support (any class)
  skill({ id: 'shadow_step', name: 'Shadow Step', comboOpener: 'allowed', desc: 'Blink behind on f16. 20f recovery, no attack.',
    mp: 20, startup: 18, active: 1, recovery: 20, teleportAt: 16 }),
  skill({ id: 'haste', name: 'Haste Stance', comboOpener: 'allowed', desc: '+35% move speed for 6s.',
    mp: 18, startup: 12, active: 1, recovery: 12, buff: { frames: 360, speedMultiplier: 1.35 } }),
  skill({ id: 'focus', name: 'Focus Stance', comboOpener: 'allowed', desc: 'For 8s, each auto hit restores 14 MP.',
    mp: 10, startup: 12, active: 1, recovery: 12, buff: { frames: 480, mpOnAutoHit: 14 } }),
];

export const SKILLS: Record<string, SkillDef> = Object.fromEntries(LIST.map((s) => [s.id, s]));
export const SUPPORT_SKILLS = ['shadow_step', 'haste', 'focus'];
