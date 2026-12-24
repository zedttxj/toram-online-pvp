import * as Phaser from 'phaser';
import { HEIGHT, WIDTH } from '../config';

export interface ButtonOptions {
  selected?: boolean;
  disabled?: boolean;
  fontSize?: number;
}

export function button(
  scene: Phaser.Scene, parent: Phaser.GameObjects.Container, x: number, y: number, w: number, h: number,
  label: string, onClick: () => void, opts: ButtonOptions = {},
): void {
  const fill = opts.disabled ? 0x23252f : opts.selected ? 0x4a63d8 : 0x2b3254;
  const box = scene.add.rectangle(x, y, w, h, fill).setStrokeStyle(2, opts.selected ? 0xffffff : 0x66709e);
  const text = scene.add.text(x, y, label, {
    fontFamily: 'monospace', fontSize: `${opts.fontSize ?? 16}px`, color: opts.disabled ? '#666a7a' : '#ffffff',
    align: 'center', wordWrap: { width: w - 8 },
  }).setOrigin(0.5);
  parent.add([box, text]);
  if (!opts.disabled) box.setInteractive({ useHandCursor: true }).on('pointerdown', onClick);
}

export function label(
  scene: Phaser.Scene, parent: Phaser.GameObjects.Container, x: number, y: number, value: string,
  size = 16, color = '#e8ecff', wrap = 900,
): Phaser.GameObjects.Text {
  const t = scene.add.text(x, y, value, {
    fontFamily: 'monospace', fontSize: `${size}px`, color, wordWrap: { width: wrap },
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
  const shade = scene.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x05060a, 0.97).setInteractive();
  const content = scene.add.container(0, 0);
  root.add([shade, content]);
  const redraw = () => {
    content.removeAll(true);
    label(scene, content, 40, 24, title, 26, '#ffd166');
    button(scene, content, WIDTH - 90, 40, 110, 40, 'CLOSE', () => {
      root.destroy(true);
      onClose();
    });
    render(content, redraw);
  };
  redraw();
}
