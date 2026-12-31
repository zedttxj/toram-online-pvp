import * as Phaser from 'phaser';
import { createBodyTextures } from '../render/body/textures';
import { CLASS_IDS } from '../data/classes';
import type { ClassId } from '../core/types';
import { EYE_SHAPES, type EyeShape, MARKINGS, type Marking } from '../data/face';
import { createFaceTextures, EYES, newEye } from './faceArt';
import { createHairTextures } from './hairArt';
import { ACCESSORIES, COMPLEXIONS } from '../data/cosmetics';

/** Head canvas: facing right, neck at (40, 44). */
const RIG_W = 80;
const RIG_H = 124;
const INK = 0x14121c;

type G = Phaser.GameObjects.Graphics;
const poly = (g: G, color: number, pts: number[], alpha = 1) => {
  const points = [];
  for (let i = 0; i < pts.length; i += 2) points.push(new Phaser.Math.Vector2(pts[i], pts[i + 1]));
  g.fillStyle(color, alpha).fillPoints(points, true);
};


/** A filled polygon with an ink edge. Ink stays black under any tint. */
const inkPoly = (g: G, color: number, pts: number[]) => {
  poly(g, color, pts);
  g.lineStyle(2, INK);
  for (let i = 0; i < pts.length; i += 2) g.lineBetween(pts[i], pts[i + 1], pts[(i + 2) % pts.length], pts[(i + 3) % pts.length]);
};

/** A tapered limb hanging from (x, 4). */
const limb = (g: G, x: number, length: number, top: number, bottom: number) => {
  g.fillStyle(INK).fillCircle(x, 4, top + 1).fillCircle(x, 4 + length, bottom + 1);
  poly(g, INK, [x - top - 1, 4, x + top + 1, 4, x + bottom + 1, 4 + length, x - bottom - 1, 4 + length]);
  g.fillStyle(0xffffff).fillCircle(x, 4, top).fillCircle(x, 4 + length, bottom);
  poly(g, 0xffffff, [x - top, 4, x + top, 4, x + bottom, 4 + length, x - bottom, 4 + length]);
};

/** Torso on a 44x44 canvas with the hips at (22, 38). Tinted with the cloth dye. */
function torso(g: G, id: ClassId): void {
  const w = id === 'twohand' || id === 'halberd' ? 3 : id === 'mage' || id === 'marksman' ? -1 : 0;
  inkPoly(g, 0xffffff, [11 - w, 9, 18, 5, 27, 5, 34 + w, 9, 29 + w / 2, 27, 30, 41, 14, 41, 15 - w / 2, 27]);
}

/** Belts, sashes and plates, tinted with the trim dye. */
function torsoTrim(g: G, id: ClassId): void {
  g.fillStyle(0xffffff).fillRect(14, 33, 16, 5);
  // Buckle.
  g.fillStyle(0x8f8f8f).fillRect(23, 34, 4, 3);
  if (id === 'katana') poly(g, 0xffffff, [17, 6, 22, 6, 30, 32, 25, 32]);
  if (id === 'sword') { g.fillCircle(27, 15, 6); poly(g, 0xffffff, [17, 6, 27, 6, 22, 13]); }
  if (id === 'twohand') poly(g, 0xffffff, [13, 10, 31, 10, 27, 24, 17, 24]);
  if (id === 'halberd') { g.fillRect(12, 11, 20, 6); g.fillRect(20, 17, 4, 16); }
  if (id === 'mage') { g.fillCircle(24, 18, 4); g.fillRect(20, 6, 3, 27); }
  if (id === 'marksman') poly(g, 0xffffff, [12, 10, 17, 8, 31, 33, 25, 33]);
}

/** Hangs from (24, 2). Its length is what tells robes, hakama and tabards apart. */
function skirt(g: G, id: ClassId): void {
  if (id === 'mage') inkPoly(g, 0xdddddd, [15, 2, 32, 2, 41, 40, 7, 40]);
  else if (id === 'katana') inkPoly(g, 0xdddddd, [15, 2, 32, 2, 39, 25, 26, 22, 24, 14, 21, 22, 8, 25]);
  else if (id === 'sword') inkPoly(g, 0xdddddd, [15, 2, 31, 2, 33, 18, 24, 13, 13, 18]);
  else inkPoly(g, 0xdddddd, [15, 2, 31, 2, 32, 11, 14, 11]);
  // Hems and pleats in a deeper shade of the same dye.
  if (id === 'mage') { poly(g, 0x9a9a9a, [9, 33, 39, 33, 40, 38, 8, 38]); g.fillStyle(0xa8a8a8).fillRect(23, 5, 2, 27); }
  if (id === 'katana') g.lineStyle(1.5, 0x9a9a9a).lineBetween(17, 6, 12, 21).lineBetween(21, 6, 19, 18).lineBetween(28, 6, 32, 20);
  if (id === 'sword') g.lineStyle(2.5, 0xa4a4a4).lineBetween(14, 15, 23, 11).lineBetween(25, 11, 32, 15);
}

/** Head layer, tinted with the cloth dye. */
function hat(g: G, id: ClassId): void {
  if (id === 'mage') inkPoly(g, 0xffffff, [20, 24, 62, 24, 46, 16, 32, 0, 33, 16]);
  if (id === 'marksman') inkPoly(g, 0xffffff, [22, 30, 27, 12, 46, 8, 58, 22, 44, 20, 30, 34]);
}

/** Head layer, tinted with the trim dye: headbands, horns, crests. */
function hatTrim(g: G, id: ClassId): void {
  g.fillStyle(0xffffff);
  if (id === 'katana') g.fillRect(28, 20, 25, 3);
  if (id === 'twohand') { inkPoly(g, 0xffffff, [31, 16, 20, 2, 36, 12]); inkPoly(g, 0xffffff, [49, 16, 62, 2, 44, 12]); }
  if (id === 'halberd') inkPoly(g, 0xffffff, [30, 16, 40, 0, 44, 2, 38, 16]);
  if (id === 'mage') g.fillRect(27, 20, 28, 4);
}

/** Head layers of the sets that aren't tied to a class: cloth dyed, then trim dyed. */
function setHat(g: G, id: 'traveler' | 'shinobi' | 'paladin', trim: boolean): void {
  if (id === 'traveler') {
    // A knotted headscarf.
    if (!trim) inkPoly(g, 0xffffff, [26, 24, 29, 14, 41, 9, 52, 13, 56, 21, 42, 20, 31, 26, 20, 34, 23, 24]);
    else g.fillStyle(0xffffff).fillRect(31, 19, 24, 3);
  }
  if (id === 'shinobi') {
    // Hood, and a mask below the eyes.
    if (!trim) {
      inkPoly(g, 0xffffff, [24, 40, 23, 22, 31, 12, 43, 9, 54, 15, 57, 25, 45, 21, 37, 25, 34, 38, 37, 46, 29, 46]);
      inkPoly(g, 0xdddddd, [37, 36, 46, 35, 53, 34, 49, 42, 43, 44, 38, 42]);
    } else g.lineStyle(2, 0xffffff).lineBetween(30, 17, 54, 19);
  }
  if (id === 'paladin') {
    // An open helm with a cheek guard and a plume.
    if (!trim) inkPoly(g, 0xd7deea, [27, 36, 26, 22, 32, 13, 43, 10, 53, 15, 57, 25, 47, 23, 42, 26, 40, 41, 32, 42]);
    else {
      inkPoly(g, 0xffffff, [40, 11, 34, 3, 20, 4, 10, 14, 24, 11, 32, 15]);
      g.fillStyle(0xffffff).fillRect(31, 20, 25, 2.5);
    }
  }
}

function accessory(g: G, id: Exclude<(typeof ACCESSORIES)[number], 'none'>): void {
  if (id === 'hairpin') {
    g.lineStyle(2.5, 0xd9a441).lineBetween(46, 15, 54, 20).lineBetween(45, 18, 52, 22);
    g.fillStyle(0xe8566c).fillCircle(46, 16, 2.2);
  }
  if (id === 'ribbon') {
    inkPoly(g, 0xd8405c, [27, 17, 17, 9, 18, 24]);
    inkPoly(g, 0xd8405c, [27, 17, 37, 9, 36, 24]);
    g.fillStyle(INK).fillCircle(27, 17, 3.5);
  }
  if (id === 'glasses') {
    g.lineStyle(1.5, INK).strokeRoundedRect(42, 26, 11, 10, 3).lineBetween(42, 29, 36, 31);
    g.fillStyle(0x9fd8ff, 0.25).fillRect(43, 27, 9, 8);
  }
  if (id === 'eyepatch') {
    g.lineStyle(2, INK).lineBetween(29, 22, 54, 34);
    g.fillStyle(INK).fillEllipse(48, 31, 11, 10);
    g.fillStyle(0x3a3550).fillEllipse(48, 31, 8, 7);
  }
  if (id === 'earring') {
    g.lineStyle(1.5, 0xd9a441).strokeCircle(37, 39, 2.5);
    g.fillStyle(0x6fe8ff).fillCircle(37, 43, 1.8);
  }
  if (id === 'scarf') inkPoly(g, 0xffffff, [30, 42, 40, 45, 50, 43, 52, 49, 43, 54, 31, 51]);
}

/** Skin detail on the face, translucent so it sits on any tone. */
function complexion(g: G, id: 'freckles' | 'blush' | 'mole'): void {
  if (id === 'freckles') {
    g.fillStyle(0x7a3f28, 0.7);
    for (const [x, y] of [[43, 36], [46, 37], [49, 36], [45, 39], [48, 39]]) g.fillCircle(x, y, 0.9);
  }
  if (id === 'blush') g.fillStyle(0xe0607a, 0.4).fillEllipse(46, 37, 9, 4);
  if (id === 'mole') g.fillStyle(0x3a2018).fillCircle(45, 40, 1.2);
}

/** Head and neck, drawn near-white so the skin tone is a tint. */
function face(g: G): void {
  g.fillStyle(0xe8e8e8).fillRect(37, 38, 8, 9);
  // A tapered chin rather than a plain circle.
  inkPoly(g, 0xffffff, [29, 27, 33, 19, 41, 16, 49, 19, 53, 27, 53, 34, 49, 41, 43, 43, 33, 39]);
}

function eye(g: G, shape: EyeShape): void {
  const [x, y, w, h] = EYES[shape];
  g.fillStyle(0xffffff);
  if (shape === 'sharp') poly(g, 0xffffff, [x, y + 1, x + w, y - 1, x + w - 2, y + h, x + 2, y + h]);
  else g.fillRoundedRect(x, y, w, h, shape === 'round' ? 3 : 1);
  g.lineStyle(2, INK);
  if (shape === 'sharp') g.lineBetween(x - 1, y + 1, x + w + 1, y - 2);
  else if (shape === 'gentle') g.lineBetween(x, y, x + w + 1, y + 2);
  else g.lineBetween(x, y, x + w, y);
}

function iris(g: G, shape: EyeShape): void {
  if (shape === 'closed') return;
  const [x, y, w, h] = EYES[shape];
  g.fillStyle(0xffffff).fillRect(x + w - 5, y + 1, 4, h - 1);
  g.fillStyle(INK, 0.6).fillRect(x + w - 3, y + 2, 2, Math.max(1, h - 3));
}

function marking(g: G, m: Marking): void {
  if (m === 'slash') g.lineStyle(2, 0xa8323c).lineBetween(52, 21, 43, 40);
  if (m === 'stripes') g.lineStyle(2, 0x2f4f9e).lineBetween(42, 37, 50, 36).lineBetween(42, 40, 48, 40);
  if (m === 'fang') poly(g, 0xc4364f, [45, 36, 50, 36, 47, 42]);
  if (m === 'brow') g.fillStyle(0xd9a441).fillCircle(49, 23, 2.5);
}

/** Every character and effect texture is drawn here; no asset files. */
export function createTextures(scene: Phaser.Scene): void {
  createBodyTextures(scene);
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  const bake = (key: string, w: number, h: number, draw: () => void) => {
    if (scene.textures.exists(key)) return;
    g.clear();
    draw();
    g.generateTexture(key, w, h);
  };

  const layer = (key: string, draw: () => void) => bake(key, RIG_W, RIG_H, draw);
  for (const id of CLASS_IDS) {
    bake(`torso-${id}`, 44, 44, () => torso(g, id));
    bake(`torsotrim-${id}`, 44, 44, () => torsoTrim(g, id));
    bake(`skirt-${id}`, 48, 44, () => skirt(g, id));
    layer(`hat-${id}`, () => hat(g, id));
    layer(`hattrim-${id}`, () => hatTrim(g, id));
  }
  for (const id of ['traveler', 'shinobi', 'paladin'] as const) {
    layer(`hat-${id}`, () => setHat(g, id, false));
    layer(`hattrim-${id}`, () => setHat(g, id, true));
  }
  for (const id of ACCESSORIES) if (id !== 'none') layer(`acc-${id}`, () => accessory(g, id));
  for (const id of COMPLEXIONS) if (id !== 'clear') layer(`complexion-${id}`, () => complexion(g, id));
  layer('face', () => face(g));
  for (const shape of EYE_SHAPES) {
    layer(`eye-${shape}`, () => newEye(g, shape) || eye(g, shape));
    layer(`iris-${shape}`, () => iris(g, shape));
  }
  for (const m of MARKINGS.slice(0, 5)) layer(`marking-${m}`, () => marking(g, m));
  createHairTextures(layer, g);
  createFaceTextures(layer, g);
  // Limbs pivot at y = 4, which is 0.14 of their height.
  bake('upperArm', 14, 28, () => limb(g, 7, 15, 5, 4));
  bake('forearm', 14, 28, () => { limb(g, 7, 12, 4, 4.5); g.fillStyle(INK, 0.5).fillRect(2, 14, 10, 2); });
  bake('thigh', 16, 30, () => limb(g, 8, 22, 6, 4.5));
  bake('shin', 16, 30, () => limb(g, 8, 20, 4.5, 3.5));
  bake('boot', 20, 14, () => {
    g.fillStyle(INK).fillRoundedRect(0, 0, 18, 12, 4);
    g.fillStyle(0x5a4636).fillRoundedRect(2, 2, 14, 6, 3);
    g.fillStyle(0x2c221c).fillRect(2, 9, 14, 2);
  });
  // Plates and cuffs worn over the limbs, on the same canvases so they line up.
  bake('greave', 16, 30, () => {
    inkPoly(g, 0xaeb9cc, [3, 9, 13, 9, 12, 23, 4, 23]);
    g.fillStyle(INK).fillEllipse(8, 8, 11, 7);
    g.fillStyle(0xc9d2e2).fillEllipse(8, 8, 8, 4.5);
  });
  const bracer = (color: number, band: number) => () => {
    inkPoly(g, color, [2, 9, 12, 9, 12, 17, 2, 17]);
    g.fillStyle(band).fillRect(3, 12, 8, 2);
  };
  bake('bracer-metal', 14, 28, bracer(0xaeb9cc, 0x76829a));
  bake('bracer-leather', 14, 28, bracer(0x6e4a32, 0x3f2a20));
  bake('hand', 12, 12, () => g.fillStyle(INK).fillCircle(6, 6, 5.5).fillStyle(0xffffff).fillCircle(6, 6, 4.2));
  bake('pauldron', 22, 18, () => g.fillStyle(INK).fillEllipse(11, 9, 20, 16).fillStyle(0xffffff).fillEllipse(11, 9, 17, 13));
  bake('scabbard', 66, 8, () => g.fillStyle(INK).fillRect(0, 1, 66, 6).fillStyle(0x4a2630).fillRect(1, 2, 64, 3));
  bake('hilt-katana', 22, 16, () => {
    g.fillStyle(INK).fillRect(0, 4, 22, 8).fillStyle(0x3b2030).fillRect(1, 5, 20, 6);
    g.fillStyle(0xd9a441).fillEllipse(2, 8, 4, 14);
  });
  bake('cape', 40, 70, () => {
    poly(g, 0xffffff, [26, 0, 40, 0, 34, 70, 22, 58, 10, 68, 0, 52]);
    // Hem band.
    poly(g, 0xb4b4b4, [2, 46, 10, 61, 22, 51, 34, 62, 34.5, 56, 22, 45, 11, 55, 5, 40]);
  });
  bake('shadow', 90, 20, () => {
    for (let i = 4; i > 0; i--) g.fillStyle(0x000000, 0.14).fillEllipse(45, 10, i * 22, i * 5);
  });

  // Knuckle sub-weapon, pointing right: cuff, plate, then studs over the knuckles.
  bake('sub-knuckle', 20, 16, () => {
    g.fillStyle(INK).fillRoundedRect(0, 1, 18, 14, 5).fillCircle(16, 4, 3).fillCircle(17, 8, 3).fillCircle(16, 12, 3);
    g.fillStyle(0x8a5a2e).fillRect(2, 3, 5, 10);
    g.fillStyle(0xc3ccda).fillRoundedRect(6, 3, 10, 10, 3);
    g.fillStyle(0xd9b23a).fillCircle(16, 4, 1.6).fillCircle(17, 8, 1.6).fillCircle(16, 12, 1.6);
  });

  // Dagger, pointing right, with the grip at the middle so it sits in the fist.
  bake('sub-dagger', 40, 10, () => {
    g.fillStyle(INK).fillRect(11, 2, 12, 6).fillRect(21, 0, 5, 10).fillTriangle(25, 1, 40, 5, 25, 9);
    g.fillStyle(0x6a4428).fillRect(13, 3, 9, 4);
    g.fillStyle(0xd9b23a).fillRect(22, 1, 3, 8);
    g.fillStyle(0xdfe7f2).fillTriangle(26, 3, 37, 5, 26, 7);
  });

  // Lunar Misfortune's flying crescent, facing right.
  bake('moon', 30, 44, () => {
    const horn = (t: number, bulge: number) => ({ x: 6 + Math.sin(t * Math.PI) * bulge, y: 2 + t * 40 });
    const outer = Array.from({ length: 13 }, (_, i) => horn(i / 12, 22));
    const inner = Array.from({ length: 13 }, (_, i) => horn(1 - i / 12, 10));
    g.fillStyle(0xffffff).fillPoints([...outer, ...inner] as Phaser.Math.Vector2[], true);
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
  // Knuckle gauntlet: wrist cuff, plate over the back of the hand, studs at the front.
  bake('wpn-knuckle', 22, 18, () => {
    g.fillStyle(0x2a2630).fillRoundedRect(0, 3, 10, 12, 3);
    g.fillStyle(0xd9a441).fillRect(7, 2, 3, 14);
    g.fillStyle(0xaab4c8).fillRoundedRect(9, 3, 9, 12, 4);
    g.fillStyle(0xeef6ff).fillCircle(18, 5, 2.5).fillCircle(19, 9, 2.5).fillCircle(18, 13, 2.5);
    g.fillStyle(0xff9a3c).fillCircle(13, 9, 2.5);
  });
  bake('wpn-marksman', 44, 84, () => {
    g.lineStyle(6, 0x8a5a2e).beginPath().arc(4, 42, 36, -1.25, 1.25).strokePath();
    g.lineStyle(1, 0xffffff).lineBetween(15, 8, 15, 76);
    g.fillStyle(0xd9c7a0).fillRect(6, 41, 36, 2);
  });
  // Bowgun: dark stock, brass limbs, teal sight.
  bake('wpn-bowgun', 64, 40, () => {
    g.fillStyle(0x4a2f22).fillRect(0, 17, 46, 8).fillRect(8, 23, 7, 12);
    g.fillStyle(0xc8a056).fillTriangle(42, 2, 52, 4, 46, 21).fillTriangle(42, 38, 52, 36, 46, 21);
    g.lineStyle(1, 0xffffff).lineBetween(46, 3, 26, 20).lineBetween(26, 20, 46, 37);
    g.fillStyle(0x6f7d8c).fillRect(30, 15, 34, 4);
    g.fillStyle(0x35d6c0).fillRect(22, 11, 8, 5);
  });
  bake('quarrel', 34, 10, () => {
    g.fillStyle(0x35d6c0, 0.55).fillTriangle(0, 5, 26, 2, 26, 8);
    g.fillStyle(0xe6fffb).fillTriangle(22, 0, 34, 5, 22, 10);
  });
  bake('sub-shield', 22, 36, () => {
    g.fillStyle(0xc8a056).fillRect(1, 0, 20, 28).fillTriangle(1, 28, 21, 28, 11, 36);
    g.fillStyle(0x3b4a57).fillRect(3, 2, 16, 25).fillTriangle(3, 27, 19, 27, 11, 33);
    g.fillStyle(0x35d6c0).fillRect(9, 6, 4, 14);
  });
  // Storm Blaze: a crescent of air, bulging forward.
  bake('wave', 34, 76, () => {
    poly(g, 0xffffff, [4, 0, 22, 14, 32, 38, 22, 62, 4, 76, 14, 56, 19, 38, 14, 20]);
  });
  bake('arrow', 44, 12, () => {
    g.fillStyle(0xd9c7a0).fillRect(0, 5, 34, 2);
    g.fillStyle(0xffffff).fillTriangle(32, 0, 44, 6, 32, 12);
  });
  // Cross Fire's line: a long bright head with two edges.
  bake('beam', 150, 30, () => {
    poly(g, 0xffffff, [0, 14, 96, 9, 150, 15, 96, 21, 0, 16]);
    g.fillStyle(0xffffff, 0.55).fillTriangle(40, 6, 128, 12, 76, 13).fillTriangle(40, 24, 128, 18, 76, 17);
    g.lineStyle(2, 0xffffff, 0.45).strokeEllipse(92, 15, 16, 28).strokeEllipse(56, 15, 10, 22);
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
