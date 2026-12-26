import * as Phaser from 'phaser';
import { HEIGHT, WIDTH } from '../config';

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

export function panel(
  scene: Phaser.Scene, parent: Phaser.GameObjects.Container, x: number, y: number, w: number, h: number, alpha = 0.85,
): void {
  const g = scene.add.graphics();
  bevel(g, x, y, w, h, 0x141226, alpha, GOLD, 0.6, 14);
  parent.add(g);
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

export function label(
  scene: Phaser.Scene, parent: Phaser.GameObjects.Container, x: number, y: number, value: string,
  size = 16, color = '#eee8ff', wrap = 900,
): Phaser.GameObjects.Text {
  const t = scene.add.text(x, y, value, {
    fontFamily: FONT, fontSize: `${size}px`, color, wordWrap: { width: wrap },
  });
  parent.add(t);
  return t;
}

/** A full-screen modal. `render` may be called again to redraw its contents. */
export function openModal(
  scene: Phaser.Scene, title: string,
  render: (content: Phaser.GameObjects.Container, redraw: () => void) => void, onClose: () => void,
): void {
  const root = scene.add.container(0, 0).setDepth(100);
  // The interactive backdrop stops clicks reaching the screen underneath.
  const shade = scene.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x07060f, 0.98).setInteractive();
  const content = scene.add.container(0, 0);
  root.add([shade, content]);
  const redraw = () => {
    content.removeAll(true);
    panel(scene, content, 16, 12, WIDTH - 32, HEIGHT - 24, 0.6);
    label(scene, content, 40, 24, title, 28, '#ffd98a');
    button(scene, content, WIDTH - 90, 44, 110, 40, 'CLOSE', () => {
      root.destroy(true);
      onClose();
    });
    render(content, redraw);
  };
  redraw();
}
