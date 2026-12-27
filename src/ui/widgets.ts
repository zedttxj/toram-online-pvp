import * as Phaser from 'phaser';

export const FONT = 'Georgia, "Times New Roman", serif';
export const GOLD = 0xd9b56a;

/** Rectangle with cut corners, optionally slanted, around (x, y) as top-left. */
export function bevel(
  g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number,
  fill: number, alpha = 1, stroke = GOLD, strokeAlpha = 0.8, cut = 10,
): void {
  const c = Math.min(cut, h / 2);
  const pts = [
    [x + c, y], [x + w - c, y], [x + w, y + c], [x + w, y + h - c],
    [x + w - c, y + h], [x + c, y + h], [x, y + h - c], [x, y + c],
  ].map(([px, py]) => new Phaser.Math.Vector2(px, py));
  g.fillStyle(fill, alpha).fillPoints(pts, true);
  g.lineStyle(2, stroke, strokeAlpha).strokePoints(pts, true);
}

export interface ButtonOptions {
  selected?: boolean;
  disabled?: boolean;
  primary?: boolean;
  fontSize?: number;
  /** Vertical offset for the label, to leave room for art above it. */
  textY?: number;
  /** Horizontal offset for the label, to leave room for an icon beside it. */
  textX?: number;
}

export function button(
  scene: Phaser.Scene, parent: Phaser.GameObjects.Container, x: number, y: number, w: number, h: number,
  label: string, onClick: () => void, opts: ButtonOptions = {},
): void {
  const g = scene.add.graphics();
  const fill = opts.disabled ? 0x1b1a24 : opts.primary ? 0x9a5a22 : opts.selected ? 0x4b3f86 : 0x252242;
  const lit = opts.selected || opts.primary;
  bevel(g, x - w / 2, y - h / 2, w, h, fill, 0.95, lit ? 0xffe3a0 : GOLD, opts.disabled ? 0.2 : lit ? 1 : 0.55);
  if (!opts.disabled) g.fillStyle(0xffffff, 0.07).fillRect(x - w / 2 + 10, y - h / 2 + 3, w - 20, 4);
  const text = scene.add.text(x + (opts.textX ?? 0), y + (opts.textY ?? 0), label, {
    fontFamily: FONT, fontSize: `${opts.fontSize ?? 16}px`, color: opts.disabled ? '#77748a' : '#fff6dd',
    align: 'center', wordWrap: { width: w - 12 - 2 * (opts.textX ?? 0) },
  }).setOrigin(0.5);
  parent.add([g, text]);
  if (!opts.disabled) {
    const hit = scene.add.rectangle(x, y, w, h, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
    hit.on('pointerdown', onClick);
    parent.add(hit);
  }
}
