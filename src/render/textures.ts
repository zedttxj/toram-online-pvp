import * as Phaser from 'phaser';
import { FLOOR_Y, HEIGHT, WIDTH } from '../config';
import { CLASSES, CLASS_IDS } from '../data/classes';

/** Every texture in the game is drawn here; no asset files. */
export function createTextures(scene: Phaser.Scene): void {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  const bake = (key: string, w: number, h: number, draw: () => void) => {
    g.clear();
    draw();
    g.generateTexture(key, w, h);
  };

  bake('bg', WIDTH, HEIGHT, () => {
    g.fillStyle(0x0d1020).fillRect(0, 0, WIDTH, HEIGHT);
    g.fillStyle(0x161b33);
    for (let x = 0; x < WIDTH; x += 128) g.fillRect(x + 20, 190 + ((x / 128) % 3) * 40, 70, FLOOR_Y - 190);
    g.fillStyle(0xf4e9c1, 0.9).fillCircle(820, 210, 46);
    g.fillStyle(0x232a47).fillRect(0, FLOOR_Y, WIDTH, HEIGHT - FLOOR_Y);
    g.lineStyle(3, 0x5663a0).lineBetween(0, FLOOR_Y, WIDTH, FLOOR_Y);
  });

  for (const id of CLASS_IDS) {
    const color = CLASSES[id].color;
    bake(`body-${id}`, 60, 110, () => {
      g.fillStyle(0x1a1d2b).fillRect(14, 72, 12, 38).fillRect(34, 72, 12, 38);
      g.fillStyle(color).fillRoundedRect(10, 30, 40, 48, 10);
      g.fillStyle(0xf2cfa8).fillCircle(30, 18, 15);
      g.fillStyle(color).fillRect(15, 6, 30, 8);
      g.fillStyle(0x111111).fillRect(36, 16, 6, 4);
    });
  }

  // Weapons point right; the grip sits at x = 8.
  bake('wpn-katana', 90, 16, () => {
    g.fillStyle(0x3b2a20).fillRect(0, 5, 20, 6);
    g.fillStyle(0xe9f2ff).fillTriangle(20, 5, 90, 2, 20, 10);
  });
  bake('wpn-sword', 80, 20, () => {
    g.fillStyle(0xc9a227).fillRect(16, 0, 6, 20).fillRect(0, 7, 18, 6);
    g.fillStyle(0xd7e3f4).fillRect(22, 6, 48, 8).fillTriangle(70, 6, 80, 10, 70, 14);
  });
  bake('wpn-twohand', 110, 28, () => {
    g.fillStyle(0x6b4a2b).fillRect(0, 11, 30, 6).fillRect(28, 0, 8, 28);
    g.fillStyle(0xbfc8d6).fillRect(36, 6, 62, 16).fillTriangle(98, 6, 110, 14, 98, 22);
  });
  bake('wpn-halberd', 130, 36, () => {
    g.fillStyle(0x6b4a2b).fillRect(0, 15, 110, 6);
    g.fillStyle(0xd0d8e4).fillTriangle(94, 2, 118, 18, 94, 34).fillTriangle(108, 13, 130, 18, 108, 23);
  });
  bake('wpn-mage', 80, 28, () => {
    g.fillStyle(0x6b4a2b).fillRect(0, 11, 62, 6);
    g.fillStyle(0xc79bff).fillCircle(66, 14, 13);
  });
  bake('wpn-marksman', 40, 70, () => {
    g.lineStyle(5, 0x9a6b3a).beginPath().arc(6, 35, 30, -1.3, 1.3).strokePath();
    g.lineStyle(1, 0xffffff).lineBetween(14, 6, 14, 64);
  });
  bake('arrow', 44, 12, () => {
    g.fillStyle(0xd9c7a0).fillRect(0, 5, 34, 2);
    g.fillStyle(0xffffff).fillTriangle(32, 0, 44, 6, 32, 12);
  });
  bake('bolt', 32, 32, () => {
    g.fillStyle(0x8b5cf6, 0.5).fillCircle(16, 16, 16);
    g.fillStyle(0xe9d5ff).fillCircle(16, 16, 8);
  });
  bake('spark', 12, 12, () => {
    g.fillStyle(0xffffff).fillCircle(6, 6, 6);
  });
  g.destroy();
}
