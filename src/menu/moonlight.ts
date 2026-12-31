import * as Phaser from 'phaser';

const KEY = 'menuMoonbeam';
const W = 256;
const H = 512;
/** Where the light lands in the texture, as a share of its size. */
const FOOT = { x: 0.42, y: 0.94 };

/** Soft shafts slanting down from the upper right to a pool on the floor. */
function paint(scene: Phaser.Scene): void {
  if (scene.textures.exists(KEY)) return;
  const texture = scene.textures.createCanvas(KEY, W, H)!;
  const g = texture.getContext();
  g.globalCompositeOperation = 'lighter';
  const fade = g.createLinearGradient(0, 0, 0, H * FOOT.y);
  fade.addColorStop(0, 'rgba(190,220,255,0)');
  fade.addColorStop(0.25, 'rgba(200,228,255,1)');
  fade.addColorStop(1, 'rgba(215,240,255,0.35)');
  g.fillStyle = fade;
  const x = W * FOOT.x;
  const y = H * FOOT.y;
  // Each shaft is stacked from narrowing strips, which softens its edges without a blur filter.
  for (const [top, bottom, width, strength] of [[196, x, 70, 1], [232, x + 48, 30, 0.6], [150, x - 46, 26, 0.5]]) {
    for (let i = 1; i <= 8; i++) {
      const w = (width * i) / 8;
      g.globalAlpha = 0.05 * strength;
      g.beginPath();
      g.moveTo(top - w * 0.22, 0);
      g.lineTo(top + w * 0.22, 0);
      g.lineTo(bottom + w, y);
      g.lineTo(bottom - w, y);
      g.fill();
    }
  }
  for (let i = 1; i <= 10; i++) {
    g.globalAlpha = 0.045;
    g.fillStyle = '#d7f0ff';
    g.beginPath();
    g.ellipse(x, y, 10 * i, 2.6 * i, 0, 0, Math.PI * 2);
    g.fill();
  }
  texture.refresh();
}

/** Moonlight falling on the character: a shaft behind, a faint one in front, and drifting dust. */
export class Moonlight {
  private readonly back: Phaser.GameObjects.Image;
  private readonly front: Phaser.GameObjects.Image;
  private readonly dust: Phaser.GameObjects.Graphics;
  private strength = 0;

  constructor(scene: Phaser.Scene) {
    paint(scene);
    const beam = (depth: number) => scene.add.image(0, 0, KEY)
      .setOrigin(FOOT.x, FOOT.y).setDepth(depth).setBlendMode(Phaser.BlendModes.ADD);
    this.back = beam(-2.5);
    this.front = beam(1.5);
    this.dust = scene.add.graphics().setDepth(1.6).setBlendMode(Phaser.BlendModes.ADD);
    this.hide();
  }

  hide(): void {
    this.strength = 0;
    for (const o of [this.back, this.front, this.dust]) o.setVisible(false);
  }

  /** `to` is 1 where the character is being looked over, less elsewhere. Returns the current level. */
  update(x: number, y: number, scale: number, to: number, time: number, dt: number, calm: boolean): number {
    this.strength += (to - this.strength) * (calm ? 1 : Math.min(1, dt / 20));
    const level = this.strength * (calm ? 1 : 0.93 + Math.sin(time * 0.9) * 0.07);
    for (const [image, alpha] of [[this.back, 0.9], [this.front, 0.22]] as const) {
      image.setVisible(true).setPosition(x, y).setDisplaySize(190 * scale, 290 * scale)
        .setAlpha(alpha * level).setAngle(calm ? 0 : Math.sin(time * 0.35) * 0.8);
    }
    this.dust.clear().setVisible(!calm);
    for (let i = 0; i < 22 && !calm; i++) {
      // Each speck sinks along the shaft and starts over at the top.
      const fall = (time * (0.035 + (i % 5) * 0.008) + i * 0.137) % 1;
      const spread = Math.sin(i * 12.9) * 30 + Math.sin(time * 0.7 + i) * 5;
      this.dust.fillStyle(0xdff2ff, Math.sin(fall * Math.PI) * 0.8 * level)
        .fillCircle(x + ((1 - fall) * 62 + spread) * scale, y - (1 - fall) * 200 * scale, (0.5 + (i % 3) * 0.3) * scale);
    }
    return level;
  }
}
