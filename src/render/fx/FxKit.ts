import * as Phaser from 'phaser';
import { inked, isWebGL, paint } from '../../textures/paint';

export interface BurstShape {
  texture: string;
  /** Degrees around the facing direction. 180 sprays everywhere. */
  spread: number;
  speed: [number, number];
  life: [number, number];
  scale: number;
  gravity: number;
  additive?: boolean;
}

export const BURSTS = {
  sparks: { texture: 'fxStreak', spread: 33, speed: [220, 620], life: [140, 330], scale: 0.6, gravity: 500 },
  debris: { texture: 'fxShard', spread: 75, speed: [160, 420], life: [300, 620], scale: 1, gravity: 1100, additive: false },
  magic: { texture: 'fxStar', spread: 180, speed: [60, 260], life: [250, 500], scale: 0.8, gravity: -60 },
  splinters: { texture: 'fxStreak', spread: 55, speed: [180, 380], life: [160, 300], scale: 0.3, gravity: 700, additive: false },
  bubbles: { texture: 'fxGlow', spread: 180, speed: [10, 60], life: [500, 1000], scale: 0.28, gravity: -140 },
  puff: { texture: 'fxGlow', spread: 180, speed: [20, 90], life: [220, 420], scale: 0.45, gravity: -40, additive: false },
} satisfies Record<string, BurstShape>;

/** Primitives shared by every class: tinted images, pooled particles, common shapes. */
export class FxKit {
  private readonly emitters = new Map<string, Phaser.GameObjects.Particles.ParticleEmitter>();

  constructor(readonly scene: Phaser.Scene) {}

  image(x: number, y: number, key: string, color: number, additive = true): Phaser.GameObjects.Image {
    const img = paint(this.scene.add.image(x, y, key), key, color);
    return additive ? img.setBlendMode('ADD') : img;
  }

  fade(target: Phaser.GameObjects.GameObject, duration: number, props: Record<string, unknown> = {}): void {
    this.scene.tweens.add({ targets: target, alpha: 0, duration, ...props, onComplete: () => target.destroy() });
  }

  /** A blade trail that sweeps between two angles (degrees, mirrored by facing). */
  arc(x: number, y: number, facing: number, color: number, size: number, alpha: number, duration: number,
    delay = 0, from = -28, to = 26, flatten = 0.8): void {
    const img = this.image(x, y, 'fxArc', color).setDepth(20).setAlpha(0)
      .setScale(size * facing, size * flatten).setAngle(from * facing);
    this.fade(img, duration, {
      angle: to * facing, delay, alpha: { from: alpha, to: 0 }, scaleY: size * flatten * 0.56, ease: 'Quad.out',
    });
  }

  streak(x: number, y: number, facing: number, color: number, length: number, width: number, angle = 0, duration = 170): void {
    const img = this.image(x, y, 'fxStreak', color).setDepth(21).setScale(length * facing, width).setAngle(angle * facing);
    const push = Phaser.Math.DegToRad(angle);
    this.fade(img, duration, { scaleY: 0.1, x: x + facing * Math.cos(push) * 30, y: y + Math.sin(push) * 30 });
  }

  /** One pooled emitter per shape, color and direction. */
  burst(shape: keyof typeof BURSTS, x: number, y: number, facing: number, color: number, count: number): void {
    const key = `${shape}:${color}:${facing}`;
    let emitter = this.emitters.get(key);
    if (!emitter) {
      const s: BurstShape = BURSTS[shape];
      const gl = isWebGL(this.scene);
      const mid = facing > 0 ? -5 : 185;
      emitter = this.scene.add.particles(0, 0, gl ? s.texture : inked(this.scene, s.texture, color), {
        emitting: false,
        speed: { min: s.speed[0], max: s.speed[1] },
        angle: s.spread >= 180 ? { min: 0, max: 360 } : { min: mid - s.spread, max: mid + s.spread },
        rotate: s.texture === 'fxStreak' ? mid : { min: 0, max: 360 },
        lifespan: { min: s.life[0], max: s.life[1] },
        scale: { start: s.scale, end: 0 },
        gravityY: s.gravity,
        tint: gl ? color : 0xffffff,
        blendMode: s.additive === false ? 'NORMAL' : 'ADD',
      }).setDepth(30);
      this.emitters.set(key, emitter);
    }
    emitter.explode(count, x, y);
  }

  flare(x: number, y: number, color: number, size: number): void {
    const img = this.image(x, y, 'fxGlow', color).setDepth(29).setScale(size).setAlpha(0.7);
    this.fade(img, 180, { scale: size * 0.4 });
  }

  ring(x: number, y: number, color: number, grow = 3.4, radius = 30, width = 4): void {
    const ring = this.scene.add.circle(x, y, radius).setStrokeStyle(width, color, 0.9).setDepth(28);
    this.fade(ring, 260, { scale: grow, ease: 'Cubic.out' });
  }
}
