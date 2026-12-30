/**
 * Phantom Slash's escape slide: the body carries the last cut's momentum into a low glide,
 * plants, and rises. `ahead` is true when sliding toward the way the fighter faces.
 */
import type Phaser from 'phaser';
import type { Fighter } from '../core/Fighter';
import type { Target } from './animation';
import type { Pose } from './skeleton';

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
const mix = (a: Pose, b: Partial<Pose>, k: number): Pose => {
  const out = { ...a };
  for (const key of Object.keys(b) as (keyof Pose)[]) out[key] = a[key] + (b[key]! - a[key]) * k;
  return out;
};

/** Leading leg reaching into the glide, blades streaming behind the body. */
const AHEAD = { lean: 0.55, head: -0.25, sway: 7, thighF: 1.35, kneeF: 0.35, thighB: -0.7, kneeB: 1.5, shoulder: -0.6, elbow: 0.3, blade: 2.8, shoulderB: -1.25, elbowB: 0.2, bladeB: 3.15 };
/** Backing out: weight thrown over the rear leg, blades left forward as a guard. */
const BACK = { lean: -0.3, head: 0.15, sway: -8, thighF: 0.95, kneeF: 0.15, thighB: -0.95, kneeB: 1.25, shoulder: 1.25, elbow: 0.35, blade: 0.2, shoulderB: 0.75, elbowB: 0.5, bladeB: -0.35 };
/** Feet catch and the weight settles before rising. */
const PLANT = { lean: 0.3, sway: 0, thighF: 0.9, kneeF: 1.2, thighB: -0.6, kneeB: 0.9 };

export function phantomSlide(t: number, travel: number, frames: number, ahead: boolean, ready: Pose): Target {
  const glide = mix(ready, ahead ? AHEAD : BACK, smooth(t / 5));
  const rest = frames - travel;
  const settle = (t - travel) / rest;
  if (settle <= 0) return { pose: glide, snap: 0.6, cutting: false };
  const planted = mix(glide, PLANT, smooth(settle / 0.4));
  return { pose: mix(planted, ready, smooth((settle - 0.4) / 0.6)), snap: 0.55, cutting: false };
}

/** Violet afterimage streaks trailing the slide, and dust from the feet. */
export class PhantomSlideFx {
  private readonly g: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene) {
    this.g = scene.add.graphics().setDepth(9.5);
  }

  draw(f: Fighter): void {
    this.g.clear();
    const slide = f.action?.sliding;
    if (!slide || f.hp <= 0) return;
    const { travel, frames } = f.action!.def.slide!;
    const fade = 1 - clamp((slide.t - travel * 0.6) / (frames - travel * 0.6));
    const back = -slide.dir;
    const speed = Math.max(0.2, 1 - slide.t / travel);
    for (let i = 0; i < 7; i++) {
      const y = f.y - 14 - i * 13;
      const from = f.x + back * (14 + (i % 3) * 8);
      const length = (50 + (i % 3) * 28) * speed;
      this.g.fillStyle(i % 3 === 0 ? 0xffffff : 0xa56bff, 0.6 * fade)
        .fillTriangle(from, y - 2.5, from, y + 2.5, from + back * length, y);
    }
    for (let i = 0; i < 8; i++) {
      const age = slide.t - i * 2;
      if (age < 0 || age > 12) continue;
      this.g.fillStyle(0xcfc6e0, 0.5 * (1 - age / 12))
        .fillCircle(f.x + back * (10 + age * 4 + i * 5), f.y - 3 - age * 0.7, 2 + age * 0.45);
    }
  }
}
