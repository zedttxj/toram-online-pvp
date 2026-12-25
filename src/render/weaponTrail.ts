import * as Phaser from 'phaser';

interface Sample { x: number; y: number; angle: number; at: number }

const LIFE = 9;

/** The ribbon a blade sweeps out. Arcs are interpolated so fast swings stay curved. */
export class WeaponTrail {
  private readonly g: Phaser.GameObjects.Graphics;
  private samples: Sample[] = [];

  constructor(scene: Phaser.Scene, private readonly inner: number, private readonly outer: number) {
    this.g = scene.add.graphics().setDepth(14).setBlendMode('ADD');
  }

  /** `hand` and `angle` are in world space; pass null when not cutting. */
  update(hand: { x: number; y: number; angle: number } | null, now: number, color: number): void {
    if (hand) {
      const last = this.samples[this.samples.length - 1];
      const joined = last && now - last.at < 3 && Math.abs(hand.x - last.x) < 60;
      if (!joined) this.samples = [];
      if (joined) {
        const turn = Phaser.Math.Angle.Wrap(hand.angle - last.angle);
        const steps = Math.ceil(Math.abs(turn) / 0.18);
        for (let i = 1; i < steps; i++) {
          const t = i / steps;
          this.samples.push({
            x: last.x + (hand.x - last.x) * t, y: last.y + (hand.y - last.y) * t,
            angle: last.angle + turn * t, at: last.at + (now - last.at) * t,
          });
        }
      }
      this.samples.push({ ...hand, at: now });
    }
    this.samples = this.samples.filter((s) => now - s.at < LIFE);
    this.g.clear();
    const at = (s: Sample, r: number) =>
      new Phaser.Math.Vector2(s.x + Math.cos(s.angle) * r, s.y + Math.sin(s.angle) * r);
    for (let i = 1; i < this.samples.length; i++) {
      const [a, b] = [this.samples[i - 1], this.samples[i]];
      const fade = 1 - (now - b.at) / LIFE;
      // The band narrows as it ages; a bright rim follows the tip.
      const band = (from: number, tint: number, alpha: number) => {
        const near = this.outer - (this.outer - from) * fade;
        this.g.fillStyle(tint, alpha * fade).fillPoints([at(a, near), at(a, this.outer), at(b, this.outer), at(b, near)], true);
      };
      band(this.inner, color, 0.55);
      band(this.outer - 8, 0xffffff, 0.7);
    }
  }
}
