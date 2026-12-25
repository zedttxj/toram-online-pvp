import * as Phaser from 'phaser';
import type { GameEvent } from '../core/types';
import { inked, isWebGL, paint } from '../textures/paint';
import { katanaTheme, type KatanaTheme } from './katanaThemes';

type Slash = Extract<GameEvent, { type: 'slash' }>;
type Hit = Extract<GameEvent, { type: 'hit' }>;
type Deflect = Extract<GameEvent, { type: 'deflect' }>;

/** Layered slashes, directional sparks and shockwaves for the Katana. */
export class KatanaFx {
  private readonly emitters = new Map<string, Phaser.GameObjects.Particles.ParticleEmitter>();

  constructor(private readonly scene: Phaser.Scene) {}

  slash(e: Slash): void {
    const theme = katanaTheme(e.src.id, e.src.skill);
    if (e.src.skill === 'triple_thrust') {
      this.thrust(e, theme);
      return;
    }
    const big = e.src.smite || e.src.skill === 'iai';
    // Keep the arc's edge at about the skill's real reach.
    const size = e.range / 120;
    // Outer motion blur, main blade, then the bright inner edge.
    this.arc(e, theme.edge, size * 1.1, 0.2, 210, 0);
    this.arc(e, theme.edge, size, 0.6, 160, 0);
    this.arc(e, theme.core, size * 0.92, 0.75, 110, 0);
    if (big) this.arc(e, theme.edge, size * 1.25, 0.25, 260, 60);
    if (e.src.skill === 'iai') this.streak(e.x + e.facing * e.range * 0.5, e.y, e.facing, theme.core, e.range / 50, 1.4);
  }

  private arc(e: Slash, color: number, size: number, alpha: number, duration: number, delay: number): void {
    const img = this.image(e.x, e.y, 'katanaArc', color)
      .setDepth(20).setBlendMode('ADD').setAlpha(0)
      .setScale(size * e.facing, size * 0.8).setAngle(-28 * e.facing);
    this.scene.tweens.add({
      targets: img, angle: 26 * e.facing, delay, duration,
      alpha: { from: alpha, to: 0 }, scaleY: size * 0.45, ease: 'Quad.out',
      onComplete: () => img.destroy(),
    });
  }

  private thrust(e: Slash, theme: KatanaTheme): void {
    // Each of the three hits lands at a different height.
    const y = e.y + [-18, 10, -4][e.hit % 3];
    const x = e.x + e.facing * e.range * 0.55;
    this.streak(x, y, e.facing, theme.edge, e.range / 45, 2.6);
    this.streak(x, y, e.facing, theme.core, e.range / 60, 1.1);
    this.burst(e.x + e.facing * e.range, y, e.facing, theme.edge, 5);
  }

  private streak(x: number, y: number, facing: number, color: number, length: number, width: number): void {
    const img = this.image(x, y, 'katanaStreak', color)
      .setDepth(21).setBlendMode('ADD').setScale(length * facing, width);
    this.scene.tweens.add({ targets: img, alpha: 0, scaleY: 0.1, x: x + facing * 30, duration: 170, onComplete: () => img.destroy() });
  }

  private image(x: number, y: number, key: string, color: number): Phaser.GameObjects.Image {
    return paint(this.scene.add.image(x, y, key), key, color);
  }

  /** One pooled emitter per color and direction. */
  private burst(x: number, y: number, facing: number, color: number, count: number): void {
    const key = `${color}:${facing}`;
    let emitter = this.emitters.get(key);
    if (!emitter) {
      const texture = isWebGL(this.scene) ? 'katanaStreak' : inked(this.scene, 'katanaStreak', color);
      emitter = this.scene.add.particles(0, 0, texture, {
        emitting: false,
        speed: { min: 220, max: 620 },
        angle: facing > 0 ? { min: -38, max: 28 } : { min: 152, max: 218 },
        rotate: facing > 0 ? -5 : 185,
        lifespan: { min: 140, max: 330 },
        scale: { start: 0.6, end: 0 },
        gravityY: 500,
        tint: isWebGL(this.scene) ? color : 0xffffff,
        blendMode: 'ADD',
      }).setDepth(30);
      this.emitters.set(key, emitter);
    }
    emitter.explode(count, x, y);
  }

  hit(e: Hit, facing: number): void {
    const theme = katanaTheme(e.src.id, e.src.skill);
    const big = e.heavy || e.src.smite;
    this.burst(e.x, e.y, facing, theme.edge, big ? 22 : 10);
    this.burst(e.x, e.y, facing, theme.core, big ? 8 : 4);
    this.flare(e.x, e.y, theme.edge, big ? 1.5 : 0.9);
    if (big) this.shockwave(e.x, e.y, theme.edge);
  }

  deflect(e: Deflect): void {
    const theme = katanaTheme(e.src.id, e.src.skill);
    this.flare(e.x, e.y, theme.core, 1.7);
    this.shockwave(e.x, e.y, theme.core);
    this.burst(e.x, e.y, 1, theme.edge, 12);
    this.burst(e.x, e.y, -1, theme.edge, 12);
  }

  private flare(x: number, y: number, color: number, size: number): void {
    const img = this.image(x, y, 'katanaGlow', color).setDepth(29).setBlendMode('ADD').setScale(size).setAlpha(0.7);
    this.scene.tweens.add({ targets: img, alpha: 0, scale: size * 0.4, duration: 180, onComplete: () => img.destroy() });
  }

  private shockwave(x: number, y: number, color: number): void {
    const ring = this.scene.add.circle(x, y, 30).setStrokeStyle(4, color, 0.9).setDepth(28);
    this.scene.tweens.add({ targets: ring, alpha: 0, scale: 3.4, duration: 260, ease: 'Cubic.out', onComplete: () => ring.destroy() });
  }
}
