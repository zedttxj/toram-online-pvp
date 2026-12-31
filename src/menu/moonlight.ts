import * as Phaser from 'phaser';

const KEY = 'menuMoonbeam';
const POOL = 'menuMoonpool';
const W = 256;
const H = 512;
/** Where the light lands in the beam texture, as a share of its height. */
const FOOT = 0.94;

/** Soft shafts running straight down; the image is turned to point at the moon. */
function paint(scene: Phaser.Scene): void {
  if (scene.textures.exists(KEY)) return;
  const texture = scene.textures.createCanvas(KEY, W, H)!;
  const g = texture.getContext();
  g.globalCompositeOperation = 'lighter';
  const y = H * FOOT;
  const fade = g.createLinearGradient(0, 0, 0, y);
  fade.addColorStop(0, 'rgba(195,224,255,0)');
  fade.addColorStop(0.2, 'rgba(200,228,255,1)');
  fade.addColorStop(0.85, 'rgba(215,240,255,0.45)');
  fade.addColorStop(1, 'rgba(215,240,255,0)');
  g.fillStyle = fade;
  // Each shaft is stacked from narrowing strips, which softens its edges without a blur filter.
  for (const [lean, width, strength] of [[0, 70, 1], [34, 24, 0.6], [-40, 22, 0.5]]) {
    for (let i = 1; i <= 8; i++) {
      const w = (width * i) / 8;
      g.globalAlpha = 0.045 * strength;
      g.beginPath();
      g.moveTo(W / 2 + lean * 0.2 - w * 0.3, 0);
      g.lineTo(W / 2 + lean * 0.2 + w * 0.3, 0);
      g.lineTo(W / 2 + lean + w, y);
      g.lineTo(W / 2 + lean - w, y);
      g.fill();
    }
  }
  texture.refresh();

  const pool = scene.textures.createCanvas(POOL, 256, 64)!;
  const p = pool.getContext();
  p.scale(1, 0.25);
  const light = p.createRadialGradient(128, 128, 0, 128, 128, 128);
  light.addColorStop(0, 'rgba(215,240,255,0.55)');
  light.addColorStop(1, 'rgba(215,240,255,0)');
  p.fillStyle = light;
  p.fillRect(0, 0, 256, 256);
  pool.refresh();
}

/** Moonlight falling from the moon onto the character: a shaft behind, a faint one in front, a pool and dust. */
export class Moonlight {
  private readonly back: Phaser.GameObjects.Image;
  private readonly front: Phaser.GameObjects.Image;
  private readonly pool: Phaser.GameObjects.Image;
  private readonly dust: Phaser.GameObjects.Graphics;
  private strength = 0;

  constructor(scene: Phaser.Scene) {
    paint(scene);
    const add = (key: string, depth: number) => scene.add.image(0, 0, key).setDepth(depth).setBlendMode(Phaser.BlendModes.ADD);
    this.back = add(KEY, -2.5).setOrigin(0.5, FOOT);
    this.front = add(KEY, 1.5).setOrigin(0.5, FOOT);
    this.pool = add(POOL, -2.4);
    this.dust = scene.add.graphics().setDepth(1.6).setBlendMode(Phaser.BlendModes.ADD);
    this.hide();
  }

  hide(): void {
    this.strength = 0;
    for (const o of [this.back, this.front, this.pool, this.dust]) o.setVisible(false);
  }

  /**
   * `moon` is where the light comes from; `to` is 1 where the character is being looked
   * over, less elsewhere. Returns the current level.
   */
  update(x: number, y: number, scale: number, moon: { x: number; y: number }, to: number, time: number, dt: number, calm: boolean): number {
    this.strength += (to - this.strength) * (calm ? 1 : Math.min(1, dt / 20));
    const level = this.strength * (calm ? 1 : 0.93 + Math.sin(time * 0.9) * 0.07);
    const tilt = Math.atan2(moon.x - x, y - moon.y);
    const reach = Math.hypot(moon.x - x, y - moon.y);
    for (const [image, alpha] of [[this.back, 0.85], [this.front, 0.2]] as const) {
      image.setVisible(true).setPosition(x, y).setDisplaySize(180 * scale, reach / FOOT)
        .setAlpha(alpha * level).setRotation(tilt + (calm ? 0 : Math.sin(time * 0.35) * 0.012));
    }
    this.pool.setVisible(true).setPosition(x, y).setDisplaySize(190 * scale, 48 * scale).setAlpha(level);
    this.dust.clear().setVisible(!calm);
    for (let i = 0; i < 22 && !calm; i++) {
      // Each speck sinks along the shaft and starts over at the top.
      const fall = (time * (0.035 + (i % 5) * 0.008) + i * 0.137) % 1;
      const along = (1 - fall) * 210 * scale;
      const spread = (Math.sin(i * 12.9) * 30 + Math.sin(time * 0.7 + i) * 5) * scale;
      this.dust.fillStyle(0xdff2ff, Math.sin(fall * Math.PI) * 0.8 * level).fillCircle(
        x + Math.sin(tilt) * along + Math.cos(tilt) * spread,
        y - Math.cos(tilt) * along + Math.sin(tilt) * spread,
        (0.5 + (i % 3) * 0.3) * scale,
      );
    }
    return level;
  }
}
