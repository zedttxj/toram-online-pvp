import * as Phaser from 'phaser';
import { CLASS_IDS } from '../data/classes';
import type { ClassId } from '../core/types';

/** Rig canvas: facing right, feet on the bottom edge, hip-centered. */
export const RIG_W = 80;
export const RIG_H = 124;
const INK = 0x14121c;

type G = Phaser.GameObjects.Graphics;
const poly = (g: G, color: number, pts: number[], alpha = 1) => {
  const points = [];
  for (let i = 0; i < pts.length; i += 2) points.push(new Phaser.Math.Vector2(pts[i], pts[i + 1]));
  g.fillStyle(color, alpha).fillPoints(points, true);
};

/** Tinted layer: torso, sleeves, hats. Drawn in white and light grey. */
function cloth(g: G, id: ClassId): void {
  const heavy = id === 'twohand' || id === 'halberd';
  const robe = id === 'mage';
  poly(g, 0xffffff, heavy ? [20, 46, 58, 46, 54, 86, 26, 86] : [27, 48, 53, 48, 50, 84, 30, 84]);
  if (robe) poly(g, 0xdddddd, [30, 80, 50, 80, 62, 116, 18, 116]);
  if (id === 'katana') poly(g, 0xdddddd, [29, 80, 51, 80, 58, 102, 22, 102]); // hakama
  if (id === 'mage') poly(g, 0xffffff, [20, 24, 62, 24, 46, 16, 32, 0, 33, 16]); // pointed hat
  if (id === 'marksman') poly(g, 0xffffff, [22, 30, 27, 12, 46, 8, 58, 22, 44, 20, 30, 34]); // hood
  if (id === 'sword') poly(g, 0xdddddd, [29, 82, 51, 82, 54, 94, 26, 94]); // tabard
}

/** Tinted layer: belts, plates, crests. */
function trim(g: G, id: ClassId): void {
  g.fillStyle(0xffffff).fillRect(29, 74, 22, 5);
  if (id === 'katana') { poly(g, 0xffffff, [31, 48, 36, 48, 46, 73, 41, 73]); g.fillRect(28, 20, 24, 4); }
  if (id === 'sword') { g.fillCircle(52, 52, 8); poly(g, 0xffffff, [37, 82, 43, 82, 40, 93]); }
  if (id === 'twohand') { g.fillCircle(22, 50, 11).fillCircle(57, 50, 11); poly(g, 0xffffff, [31, 14, 20, 2, 36, 10]); poly(g, 0xffffff, [49, 14, 62, 2, 44, 10]); }
  if (id === 'halberd') { poly(g, 0xffffff, [30, 16, 40, 0, 44, 2, 38, 16]); g.fillRect(24, 46, 32, 7); }
  if (id === 'mage') { g.fillRect(27, 20, 28, 4).fillCircle(40, 62, 5); }
  if (id === 'marksman') { poly(g, 0xffffff, [24, 46, 30, 46, 50, 80, 44, 80]); g.fillRect(16, 40, 7, 30); }
}

/** Untinted layer: face, neck, hands, rim light. */
function base(g: G, id: ClassId): void {
  g.fillStyle(0xf0c9a0).fillRect(36, 40, 9, 9);
  g.fillStyle(0xf6d3ab).fillCircle(41, 30, 13);
  g.fillStyle(INK).fillRect(46, 28, 4, 5);
  g.lineStyle(2, 0xffffff, 0.55).lineBetween(52, 50, 49, 72);
  g.fillStyle(0xf0c9a0).fillCircle(52, 70, 5);
  if (id === 'katana') g.fillStyle(0x2b1c1c).fillRect(18, 74, 22, 4); // scabbard
}

/** Tinted layer: hair, drawn white. */
function hair(g: G, id: ClassId): void {
  g.fillStyle(0xffffff);
  if (id === 'mage') { poly(g, 0xffffff, [29, 24, 40, 24, 30, 56, 22, 50]); return; }
  if (id === 'marksman') { poly(g, 0xffffff, [32, 20, 50, 20, 52, 27, 34, 26]); return; }
  poly(g, 0xffffff, [27, 34, 29, 18, 40, 14, 52, 18, 55, 27, 42, 23, 34, 28, 33, 40]);
  if (id === 'katana') poly(g, 0xffffff, [29, 18, 8, 26, 2, 44, 16, 32, 28, 28]); // long tail
}

/** Every character and effect texture is drawn here; no asset files. */
export function createTextures(scene: Phaser.Scene): void {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  const bake = (key: string, w: number, h: number, draw: () => void) => {
    if (scene.textures.exists(key)) return;
    g.clear();
    draw();
    g.generateTexture(key, w, h);
  };

  for (const id of CLASS_IDS) {
    bake(`cloth-${id}`, RIG_W, RIG_H, () => cloth(g, id));
    bake(`trim-${id}`, RIG_W, RIG_H, () => trim(g, id));
    bake(`base-${id}`, RIG_W, RIG_H, () => base(g, id));
    bake(`hair-${id}`, RIG_W, RIG_H, () => hair(g, id));
  }
  bake('leg', 16, 42, () => {
    g.fillStyle(0x2b2a3c).fillRect(3, 0, 10, 34);
    g.fillStyle(INK).fillRoundedRect(2, 30, 14, 12, 3);
  });
  bake('cape', 40, 70, () => poly(g, 0xffffff, [26, 0, 40, 0, 34, 70, 22, 58, 10, 68, 0, 52]));
  bake('shadow', 90, 20, () => {
    for (let i = 4; i > 0; i--) g.fillStyle(0x000000, 0.14).fillEllipse(45, 10, i * 22, i * 5);
  });

  // Weapons point right; the grip is at the left end.
  bake('wpn-katana', 96, 20, () => {
    g.fillStyle(0x3b2030).fillRect(0, 8, 20, 6);
    g.fillStyle(0xd9a441).fillEllipse(22, 11, 6, 16);
    poly(g, 0xeef6ff, [24, 8, 62, 7, 96, 0, 84, 9, 60, 13, 24, 13]);
  });
  bake('wpn-sword', 82, 24, () => {
    g.fillStyle(0x6b4a2b).fillRect(2, 9, 16, 6);
    g.fillStyle(0xd9b23a).fillRect(17, 1, 6, 22).fillCircle(3, 12, 4);
    poly(g, 0xdbe7f8, [23, 6, 68, 7, 82, 12, 68, 17, 23, 18]);
    g.fillStyle(0x8fa4c4).fillRect(24, 11, 46, 2);
  });
  bake('wpn-twohand', 124, 36, () => {
    g.fillStyle(0x4a2f1f).fillRect(0, 15, 30, 7);
    g.fillStyle(0x9a9fae).fillRect(28, 2, 9, 32);
    poly(g, 0xc3ccda, [37, 6, 104, 4, 124, 18, 104, 32, 37, 30]);
    g.fillStyle(0x7d889c).fillRect(42, 16, 62, 4);
  });
  bake('wpn-halberd', 142, 46, () => {
    g.fillStyle(0x6b4a2b).fillRect(0, 21, 122, 5);
    poly(g, 0xd5dde9, [100, 22, 96, 2, 112, 8, 120, 22]);
    poly(g, 0xd5dde9, [118, 19, 142, 23, 118, 28]);
    poly(g, 0xaab5c6, [104, 26, 112, 26, 100, 40]);
  });
  bake('wpn-mage', 90, 34, () => {
    g.fillStyle(0x5b3f2a).fillRect(0, 15, 66, 5);
    g.lineStyle(4, 0xd9b23a).beginPath().arc(72, 17, 14, 0.7, 5.6).strokePath();
    g.fillStyle(0x8ff0ff, 0.45).fillCircle(72, 17, 11);
    g.fillStyle(0xffffff).fillCircle(72, 17, 5);
  });
  bake('wpn-marksman', 44, 84, () => {
    g.lineStyle(6, 0x8a5a2e).beginPath().arc(4, 42, 36, -1.25, 1.25).strokePath();
    g.lineStyle(1, 0xffffff).lineBetween(15, 8, 15, 76);
    g.fillStyle(0xd9c7a0).fillRect(6, 41, 36, 2);
  });
  bake('arrow', 44, 12, () => {
    g.fillStyle(0xd9c7a0).fillRect(0, 5, 34, 2);
    g.fillStyle(0xffffff).fillTriangle(32, 0, 44, 6, 32, 12);
  });
  bake('bolt', 32, 32, () => {
    g.fillStyle(0x8b5cf6, 0.5).fillCircle(16, 16, 16);
    g.fillStyle(0xe9d5ff).fillCircle(16, 16, 8);
  });
  bake('spark', 12, 12, () => g.fillStyle(0xffffff).fillCircle(6, 6, 6));
  // Shared effect shapes, all white so themes can tint them.
  bake('fxArc', 200, 200, () => {
    const pts: number[] = [];
    const steps = 24;
    const at = (i: number) => -1.35 + (2.5 * i) / steps;
    for (let i = 0; i <= steps; i++) pts.push(100 + Math.cos(at(i)) * 98, 100 + Math.sin(at(i)) * 98);
    // The inner edge tapers to a point at both ends.
    for (let i = steps; i >= 0; i--) {
      const r = 98 - Math.sin((Math.PI * i) / steps) * 26;
      pts.push(100 + Math.cos(at(i)) * r, 100 + Math.sin(at(i)) * r);
    }
    poly(g, 0xffffff, pts);
  });
  bake('fxStreak', 64, 8, () => poly(g, 0xffffff, [0, 4, 44, 1, 64, 4, 44, 7]));
  bake('fxGlow', 64, 64, () => {
    for (let r = 32; r > 0; r -= 4) g.fillStyle(0xffffff, 0.12).fillCircle(32, 32, r);
  });
  bake('fxShard', 14, 14, () => g.fillStyle(0xffffff).fillTriangle(0, 12, 7, 0, 14, 9));
  bake('fxStar', 24, 24, () => poly(g, 0xffffff, [12, 0, 15, 9, 24, 12, 15, 15, 12, 24, 9, 15, 0, 12, 9, 9]));
  bake('fxRune', 128, 128, () => {
    g.lineStyle(4, 0xffffff).strokeCircle(64, 64, 58);
    g.lineStyle(2, 0xffffff).strokeCircle(64, 64, 42);
    for (const turn of [0, Math.PI]) {
      const at = (i: number) => turn - Math.PI / 2 + (i * Math.PI * 2) / 3;
      for (let i = 0; i < 3; i++) g.lineBetween(64 + Math.cos(at(i)) * 42, 64 + Math.sin(at(i)) * 42, 64 + Math.cos(at(i + 1)) * 42, 64 + Math.sin(at(i + 1)) * 42);
    }
    for (let i = 0; i < 12; i++) g.fillStyle(0xffffff).fillCircle(64 + Math.cos((i * Math.PI) / 6) * 50, 64 + Math.sin((i * Math.PI) / 6) * 50, 3);
  });
  bake('fxShield', 90, 104, () => {
    const hex = [45, 2, 86, 26, 86, 78, 45, 102, 4, 78, 4, 26];
    poly(g, 0xffffff, hex, 0.25);
    g.lineStyle(5, 0xffffff);
    for (let i = 0; i < hex.length; i += 2) g.lineBetween(hex[i], hex[i + 1], hex[(i + 2) % 12], hex[(i + 3) % 12]);
  });
  bake('fxCrack', 180, 24, () => {
    g.lineStyle(3, 0xffffff);
    for (const dir of [-1, 1]) {
      g.lineBetween(90, 4, 90 + dir * 30, 12).lineBetween(90 + dir * 30, 12, 90 + dir * 52, 6).lineBetween(90 + dir * 52, 6, 90 + dir * 88, 14);
      g.lineBetween(90 + dir * 30, 12, 90 + dir * 44, 22);
    }
  });
  g.destroy();
}
