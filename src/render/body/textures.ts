/** Art for the refined model: heads, hands, feet and rigid armor. The classic keys are untouched. */
import * as Phaser from 'phaser';
import { createMeshTextures, INK } from './mesh';

type G = Phaser.GameObjects.Graphics;

/** A closed curve through the points, filled with an ink edge. */
export function rounded(g: G, color: number, pts: number[], line = 2): void {
  const n = pts.length / 2;
  const at = (i: number) => ({ x: pts[((i + n) % n) * 2], y: pts[((i + n) % n) * 2 + 1] });
  const out: Phaser.Math.Vector2[] = [];
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < 6; k++) {
      const t = k / 6;
      // Catmull-Rom: passes through every point.
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
      out.push(new Phaser.Math.Vector2(f(p0.x, p1.x, p2.x, p3.x), f(p0.y, p1.y, p2.y, p3.y)));
    }
  }
  g.fillStyle(color).fillPoints(out, true);
  g.lineStyle(line, INK).strokePoints(out, true, true);
}

export function createBodyTextures(scene: Phaser.Scene): void {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  createMeshTextures(scene, g);
  const bake = (key: string, w: number, h: number, draw: () => void) => {
    if (scene.textures.exists(key)) return;
    g.clear();
    draw();
    g.generateTexture(key, w, h);
  };

  // Same 80x124 head canvas as the other head layers: brow, nose, small chin, jaw and ear.
  bake('face-refined', 80, 124, () => {
    rounded(g, 0xffffff, [31, 24, 36, 18, 45, 17, 52, 22, 53.5, 30, 55, 33.5, 52.5, 35, 52, 39, 48, 43, 42, 42, 36, 39, 32, 33]);
    g.fillStyle(0xd6d6d6).fillEllipse(37, 33, 6, 8);
    g.lineStyle(1, 0x9a9a9a).beginPath().arc(37.5, 33, 2, 1.6, 4.9).strokePath();
    g.lineStyle(1.2, 0x8a6a6a).lineBetween(47, 39, 50.5, 38.6);
  });
  // Drawn pointing right from the wrist: palm, curled fingers, thumb over the grip.
  bake('hand-refined', 16, 14, () => {
    rounded(g, 0xffffff, [2, 4, 7, 2, 12, 3.5, 13.5, 7, 12, 11, 7, 12, 2.5, 10], 1.6);
    g.lineStyle(1, INK, 0.55).lineBetween(9.5, 6.5, 13, 6).lineBetween(9, 9.5, 12.5, 9);
    rounded(g, 0xffffff, [5, 2.5, 9, 3, 10, 5.5, 7, 6], 1.2);
  });
  // Ankle at (8, 6) of 24x16: cuff, heel, instep and a toe that rises slightly.
  bake('boot-refined', 24, 16, () => {
    rounded(g, 0x6a5240, [3.5, 2, 12, 2, 13, 6, 18, 7.5, 22, 10, 21, 13, 12, 13.5, 4, 13.5, 2.5, 9]);
    g.fillStyle(0x33271f).fillRect(3.5, 11.5, 18, 2);
    g.lineStyle(1, 0x3f3026).lineBetween(5, 5, 12, 5);
  });
  bake('plate-chest', 24, 24, () => {
    rounded(g, 0xc3ccda, [6, 2, 13, 3, 19, 7, 20, 13, 16, 20, 8, 21, 5, 13]);
    g.lineStyle(1.2, 0x76829a).lineBetween(7, 15, 18, 14).lineBetween(14, 4, 15, 20);
  });
  bake('pauldron-refined', 24, 22, () => {
    // Two overlapping plates, so the shoulder reads as armor rather than a ball.
    rounded(g, 0xdddddd, [5, 11, 19, 11, 20, 16, 13, 19, 4, 16], 1.6);
    rounded(g, 0xffffff, [3, 11, 5, 5, 12, 2, 19, 5, 21, 11, 12, 12.5], 1.8);
  });
  // Pivot matches the limb art: the joint sits at y = 4.
  bake('greave-refined', 16, 30, () => {
    rounded(g, 0xaeb9cc, [4, 9, 12, 9, 12.5, 15, 10.5, 23, 5.5, 23, 3.5, 15], 1.6);
    g.lineStyle(1.2, 0xe2e9f5).lineBetween(8.5, 10, 8.5, 21);
    rounded(g, 0xc9d2e2, [4, 4, 8, 1.5, 12.5, 4.5, 11, 8.5, 5, 8.5], 1.4);
  });
  const bracer = (color: number, band: number) => () => {
    rounded(g, color, [2.5, 9, 11.5, 9, 10.5, 17, 3.5, 17], 1.6);
    g.fillStyle(band).fillRect(3.5, 11, 7, 1.5).fillRect(4.5, 14.5, 5, 1.5);
  };
  bake('bracer-metal-refined', 14, 28, bracer(0xaeb9cc, 0x76829a));
  bake('bracer-leather-refined', 14, 28, bracer(0x7a5338, 0x3f2a20));
  g.destroy();
}
