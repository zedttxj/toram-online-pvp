/**
 * Bow skill lighting. Cosmetic only: it reads the match and never changes it.
 *
 * Fighters are rim-lit from two sides, the skill's main colour against its accent.
 * The same pair pools on the ground and hangs in the air around big shots.
 */
import * as Phaser from 'phaser';
import { FLOOR_Y } from '../../config';
import { chargeLevel, type Match } from '../../core/Match';
import type { GameEvent } from '../../core/types';
import { LIGHTING, type Power, skillLight } from '../../data/lighting';
import { litSkill, lookOf } from '../fx/bowLooks';
import type { LocalLight } from './LitRig';

interface Rim {
  x: number;
  y: number;
  color: number;
  power: Power;
}

const atLeast = (skill: string | null): Power => Math.max(1, skillLight(skill).power) as Power;

/** The second rim of each burst, placed opposite the main one the light field makes. */
export function bowRims(e: GameEvent): Rim[] {
  const skill = 'src' in e ? litSkill(e.src.cls, e.src.skill) : null;
  if (!skill) return [];
  const { edge, accent } = lookOf(skill);
  const power = atLeast(skill);
  if (e.type === 'cast') return [{ x: e.x - e.dir * 120, y: e.y, color: accent, power }];
  if (e.type === 'hit' && !e.resisted) return [{ x: e.x + e.dir * 60, y: e.y - 20, color: accent, power }];
  // Arrows from the sky light whoever stands near, from both sides of the impact.
  if (e.type === 'drop') return [{ x: e.x - 50, y: e.y - 70, color: edge, power }, { x: e.x + 50, y: e.y - 40, color: accent, power }];
  if (e.type === 'level') return [{ x: e.x + 45, y: e.y - 62, color: edge, power: 2 }, { x: e.x - 55, y: e.y - 62, color: accent, power: 2 }];
  return [];
}

/** Rims that last as long as a shot is being prepared, held or waited for. */
export function bowSteady(match: Match): LocalLight[] {
  const lights: LocalLight[] = [];
  const pair = (skill: string, x: number, facing: number, y: number, amount: number) => {
    const { edge, accent } = lookOf(skill);
    lights.push({ x: x + facing * 46, y, color: edge, power: 0.75 * amount, radius: 170 });
    lights.push({ x: x - facing * 62, y: y - 14, color: accent, power: 0.6 * amount, radius: 160 });
  };
  for (const f of match.fighters) {
    if (f.def.id !== 'marksman' && f.def.id !== 'bowgun') continue;
    const a = f.action;
    const aimed = a && a.frame < a.def.startup ? litSkill(f.def.id, a.def.id) : null;
    if (a && aimed) {
      const ramp = a.frame / a.def.startup;
      // Ice white washes the archer out at full strength.
      pair(aimed, f.x, f.facing, f.y - 70, a.def.id === 'snipe' ? ramp * 0.6 : ramp);
      // The sight settles on the foe.
      const foe = match.fighters[1 - f.id];
      if (a.def.id === 'snipe') lights.push({ x: foe.x - f.facing * 40, y: foe.y - 70, color: lookOf('snipe').accent, power: 0.8 * ramp, radius: 110 });
    } else if (f.charging && litSkill(f.def.id, f.charging.id)) pair(litSkill(f.def.id, f.charging.id)!, f.x, f.facing, f.y - 66, 0.55 + chargeLevel(f) * 0.18);
  }
  for (const d of match.drops) {
    if (d.delay > d.warn) continue;
    const near = 1 - d.delay / d.warn;
    lights.push({ x: d.x, y: FLOOR_Y - 20, color: lookOf(d.def.id).edge, power: 0.25 + 0.45 * near, radius: d.radius + 80 });
  }
  for (const d of match.decoys) lights.push({ x: d.x, y: FLOOR_Y - 60, color: lookOf(d.def.id).edge, power: 0.65, radius: 150 });
  return lights;
}

/** How far a burst of each power reaches, and how many frames it lasts. */
const FLASH: [number, number][] = [[0, 0], [90, 14], [140, 22], [215, 34]];

/** Coloured light on the arena itself: pools on the floor and a haze in the air. */
export class BowGlow {
  private readonly held: Phaser.GameObjects.Image[] = [];
  private used = 0;
  /** When and where the last burst was, so that stacked strikes don't add up to white. */
  private last = { at: -1000, x: 0 };

  constructor(private readonly scene: Phaser.Scene) {}

  private glow(): Phaser.GameObjects.Image {
    return this.scene.add.image(0, 0, 'fxGlow').setBlendMode('ADD');
  }

  /** Two pools on the floor, main under the light and accent spilling to one side. */
  private floor(light: () => Phaser.GameObjects.Image, x: number, width: number, edge: number, accent: number, alpha: number, side: number): void {
    const put = (at: number, w: number, color: number, a: number) =>
      light().setPosition(at, FLOOR_Y + 8).setDepth(8).setTint(color).setScale(w / 32, w / 150).setAlpha(Math.min(1, a * LIGHTING.skill));
    put(x, width, edge, alpha);
    put(x - side * width * 0.55, width * 0.7, accent, alpha * 0.8);
  }

  /** A soft round haze behind the fighters. */
  private haze(light: () => Phaser.GameObjects.Image, x: number, y: number, radius: number, color: number, alpha: number): void {
    light().setPosition(x, y).setDepth(7).setTint(color).setScale(radius / 32).setAlpha(Math.min(1, alpha * LIGHTING.skill));
  }

  private flash(x: number, y: number, skill: string, power: Power, side: number, size = 1): void {
    const [reach, frames] = FLASH[power];
    if (!reach) return;
    const { edge, accent } = lookOf(skill);
    const made: Phaser.GameObjects.Image[] = [];
    const light = () => {
      const image = this.glow();
      made.push(image);
      return image;
    };
    const repeat = this.scene.time.now - this.last.at < 200 && Math.abs(x - this.last.x) < 60;
    this.last = { at: this.scene.time.now, x };
    const strength = LIGHTING.impact * (repeat ? 0.4 : 1);
    this.floor(light, x, reach * size * 0.8, edge, accent, 0.4 * strength, side);
    this.haze(light, x, y, reach * size * 0.9, edge, 0.22 * strength);
    if (power > 1) this.haze(light, x - side * reach * 0.45, y - 16, reach * size * 0.65, accent, 0.16 * strength);
    this.scene.tweens.add({ targets: made, alpha: 0, duration: frames * 17, ease: 'Quad.easeIn', onComplete: () => made.forEach((m) => m.destroy()) });
  }

  play(e: GameEvent): void {
    const skill = 'src' in e ? litSkill(e.src.cls, e.src.skill) : null;
    if (!skill) return;
    const power = atLeast(skill);
    if (e.type === 'cast') this.flash(e.x, e.y, skill, power, e.dir);
    if (e.type === 'hit' && !e.resisted) this.flash(e.x, e.y, skill, power, e.dir);
    if (e.type === 'drop') this.flash(e.x, e.y - 40, skill, power, 1, 1.15);
    if (e.type === 'level') this.flash(e.x, e.y - 62, skill, e.level > 2 ? 3 : 2, 1, 0.6 + e.level * 0.15);
    if (e.type === 'buff') this.flash(e.x, e.y - 55, skill, power, 1);
    if (e.type === 'vanish') this.flash(e.x, e.y - 55, skill, 2, 1);
  }

  /** Light that follows what is on screen: arrows, a drawn bow, falling marks, decoys. */
  sync(match: Match): void {
    this.used = 0;
    const light = () => (this.held[this.used++] ??= this.glow()).setVisible(true);
    for (const p of match.projectiles) {
      const cls = match.fighters[p.owner].def.id;
      const shot = cls === 'marksman' ? p.def.id : litSkill(cls, p.def.id);
      if (!shot) continue;
      const { edge, accent } = lookOf(shot);
      const power = skillLight(shot).power;
      const side = Math.sign(p.vx) || 1;
      // The higher the arrow, the wider and fainter its pool.
      const height = Math.min(1, Math.max(0, FLOOR_Y - p.y) / 320);
      this.floor(light, p.x, 46 + power * 30 + height * 30, edge, accent, (0.3 + power * 0.17) * (1 - height * 0.45), side);
      if (power > 1) this.haze(light, p.x - side * 24, p.y, 34 + power * 22, edge, 0.16 + power * 0.03);
    }
    for (const f of match.fighters) {
      if (f.def.id !== 'marksman' && f.def.id !== 'bowgun') continue;
      const a = f.action;
      const skill = litSkill(f.def.id, a && a.frame < a.def.startup ? a.def.id : f.charging?.id);
      if (!skill) continue;
      const amount = a && a.frame < a.def.startup ? a.frame / a.def.startup : 0.55 + chargeLevel(f) * 0.18;
      const { edge, accent } = lookOf(skill);
      // It breathes while held.
      const breathe = 1 + Math.sin(this.scene.time.now / 110) * 0.08;
      this.floor(light, f.x + f.facing * 18, (70 + 70 * amount) * breathe, edge, accent, 0.6 * amount, f.facing);
      this.haze(light, f.x + f.facing * 34, f.y - 70, (50 + 50 * amount) * breathe, edge, 0.24 * amount);
    }
    for (const d of match.drops) {
      if (d.delay > d.warn) continue;
      const near = 1 - d.delay / d.warn;
      const { edge, accent } = lookOf(d.def.id);
      this.floor(light, d.x, d.radius + 30 + 40 * near, edge, accent, 0.25 + 0.5 * near, 1);
      this.haze(light, d.x, FLOOR_Y - 130, 60 + 40 * near, edge, 0.14 * near);
    }
    for (const d of match.decoys) {
      const { edge, accent } = lookOf(d.def.id);
      this.floor(light, d.x, 100, edge, accent, 0.7, d.facing);
      this.haze(light, d.x, FLOOR_Y - 55, 75, edge, 0.2);
    }
    for (let i = this.used; i < this.held.length; i++) this.held[i].setVisible(false);
  }
}
