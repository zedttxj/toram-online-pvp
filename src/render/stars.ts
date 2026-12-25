import * as Phaser from 'phaser';

/** Stars circling above a stunned head. `neck` is in the rig's local space. */
export function drawStars(g: Phaser.GameObjects.Graphics, neck: { x: number; y: number }, frame: number): void {
  for (let i = 0; i < 3; i++) {
    const orbit = frame / 14 + (i * Math.PI * 2) / 3;
    const x = neck.x + Math.cos(orbit) * 25;
    const y = neck.y - 36 + Math.sin(orbit) * 7;
    const points = Array.from({ length: 10 }, (_, n) => {
      const a = (n * Math.PI) / 5 - Math.PI / 2;
      const r = n % 2 ? 2.6 : 6.5;
      return new Phaser.Math.Vector2(x + Math.cos(a) * r, y + Math.sin(a) * r);
    });
    g.fillStyle(0xffd93d).fillPoints(points, true).lineStyle(1, 0x14121c).strokePoints(points, true);
  }
}
