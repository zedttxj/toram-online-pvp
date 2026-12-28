/** Face art on the 80x124 head canvas (neck at 40,44, looking right). */
import type * as Phaser from 'phaser';
import {
  BROWS, type Brows, EYE_SHAPES, type EyeShape, FACE_SHAPES, type FaceShape, IRIS_STYLES, type IrisStyle, LASHES,
  type Lashes, MARKINGS, type Marking, MOUTHS, type Mouth, NOSES, type Nose,
} from '../data/face';
import { INK } from '../render/body/mesh';
import { rounded } from '../render/body/textures';

type G = Phaser.GameObjects.Graphics;
type Layer = (key: string, draw: () => void) => void;

/** Forehead to nose bridge, the same for every face. */
const BROW_LINE = [31, 24, 36, 18, 45, 17, 52, 22, 53.5, 30];
const NOSE: Record<Nose, number[]> = {
  standard: [55, 33.5, 52.5, 35],
  small: [54, 33.5, 52.5, 35],
  button: [54, 32, 55.5, 34.5, 52.5, 35.5],
  strong: [55, 30.5, 57, 35, 52.5, 36],
};
/** Lips, chin and jaw, from under the nose round to the ear. */
const JAW: Record<FaceShape, number[]> = {
  standard: [52, 39, 48, 43, 42, 42, 36, 39, 32, 33],
  soft: [52.5, 39.5, 48.5, 42.5, 42, 43.5, 35, 40, 31, 33],
  sharp: [51.5, 39, 49.5, 43.8, 43, 41.5, 34.5, 37, 32.5, 32],
  square: [52.5, 40, 51, 44, 41, 44, 34.5, 41, 32, 33],
  youthful: [52.5, 38, 49, 41, 43, 42, 36, 40, 31, 34],
};

export const faceKey = (shape: FaceShape, nose: Nose): string => `face-${shape}-${nose}`;

/** The head without a mouth, which is its own layer. */
function head(g: G, shape: FaceShape, nose: Nose): void {
  rounded(g, 0xffffff, [...BROW_LINE, ...NOSE[nose], ...JAW[shape]]);
  g.fillStyle(0xd6d6d6).fillEllipse(37, 33, 6, 8);
  g.lineStyle(1, 0x9a9a9a).beginPath().arc(37.5, 33, 2, 1.6, 4.9).strokePath();
  if (shape === 'sharp') g.lineStyle(1, 0xc4c4c4).lineBetween(44, 37, 50, 35.5);
}

/** Sclera box per eye shape: [x, y, width, height]. */
export const EYES: Record<EyeShape, [number, number, number, number]> = {
  round: [44, 27, 7, 8],
  sharp: [43, 29, 9, 5],
  narrow: [44, 31, 8, 3],
  gentle: [44, 28, 7, 7],
  wide: [43, 26, 9, 10],
  upturned: [43, 28, 9, 6],
  sleepy: [44, 30, 8, 5],
  closed: [44, 30, 8, 3],
};

const line = (g: G, width: number, p: number[], color = INK) => {
  g.lineStyle(width, color);
  for (let i = 0; i + 3 < p.length; i += 2) g.lineBetween(p[i], p[i + 1], p[i + 2], p[i + 3]);
};

/** The shapes added after the first four. Those four are drawn where they always were. */
export function newEye(g: G, shape: EyeShape): boolean {
  const [x, y, w, h] = EYES[shape];
  if (shape === 'wide') {
    g.fillStyle(0xffffff).fillRoundedRect(x, y, w, h, 4);
    line(g, 2, [x - 1, y + 2, x + 2, y, x + w - 2, y, x + w, y + 2]);
  } else if (shape === 'upturned') {
    g.fillStyle(0xffffff).fillTriangle(x, y + 2, x + w, y - 1, x + w - 2, y + h).fillTriangle(x, y + 2, x + w - 2, y + h, x + 2, y + h);
    line(g, 2, [x - 1, y + 2, x + 4, y, x + w + 2, y - 2]);
  } else if (shape === 'sleepy') {
    g.fillStyle(0xffffff).fillRoundedRect(x, y, w, h, 2);
    line(g, 2.5, [x - 1, y, x + w + 1, y]);
  } else if (shape === 'closed') {
    line(g, 2, [x, y, x + 3, y + 2.5, x + w - 2, y + 2, x + w, y - 0.5]);
  } else return false;
  return true;
}

function iris(g: G, shape: EyeShape, style: Exclude<IrisStyle, 'standard'>): void {
  if (shape === 'closed') return;
  const [x, y, w, h] = EYES[shape];
  const size = { large: 5.5, small: 2.5, sparkle: 5 }[style];
  const left = x + w - size - 0.5;
  g.fillStyle(0xffffff).fillRect(left, y + 1, size, h - 1);
  g.fillStyle(INK, 0.6).fillRect(left + size * 0.35, y + 2, Math.max(1.5, size * 0.45), Math.max(1, h - 3));
  if (style === 'sparkle') g.fillStyle(0xffffff).fillCircle(left + size - 1.2, y + 2.2, 1.3).fillCircle(left + 1.2, y + h - 1.5, 0.8);
}

function lashes(g: G, shape: EyeShape, kind: Exclude<Lashes, 'none'>): void {
  const [x, y, w] = EYES[shape];
  const reach = kind === 'long' ? 4 : 2.5;
  line(g, 1.3, [x + w, y, x + w + reach, y - reach * 0.7]);
  if (kind === 'long') line(g, 1.3, [x + w - 2, y, x + w, y - 3]);
}

function brows(g: G, kind: Exclude<Brows, 'none'>): void {
  // Ear side first, nose side last.
  const path: Record<typeof kind, number[]> = {
    soft: [43, 25, 47, 23.5, 52, 24.5],
    straight: [43, 24, 52, 24],
    arched: [43, 25, 47, 21.5, 52, 24],
    angled: [43, 21.5, 48, 23.5, 52.5, 26],
    worried: [43, 26, 48, 23.5, 52, 21.5],
    thick: [43, 24.5, 48, 23, 52, 24],
  };
  line(g, kind === 'thick' ? 3.2 : kind === 'soft' ? 1.4 : 2, path[kind], 0xffffff);
}

function mouth(g: G, kind: Mouth): void {
  const lip = 0x6a3a40;
  if (kind === 'standard') line(g, 1.2, [47, 39, 50.5, 38.6], 0x8a6a6a);
  if (kind === 'smile') line(g, 1.2, [46, 38, 48.5, 39.8, 51.5, 38], lip);
  if (kind === 'grin') {
    g.fillStyle(lip).fillTriangle(45.5, 37.5, 52, 37.5, 49, 41.5);
    g.fillStyle(0xffffff).fillRect(46.5, 37.8, 4.5, 1.2);
  }
  if (kind === 'flat') line(g, 1.4, [46, 39.2, 51.5, 39.2], lip);
  if (kind === 'frown') line(g, 1.2, [46, 40.2, 48.5, 38.6, 51.5, 40], lip);
  if (kind === 'open') g.fillStyle(lip).fillEllipse(49, 39.5, 3.5, 4.5);
  if (kind === 'smirk') line(g, 1.3, [46, 39.6, 49, 39.6, 52, 37.5], lip);
  if (kind === 'tongue') {
    line(g, 1.2, [46, 38.4, 48.5, 39.4, 51.5, 38.4], lip);
    g.fillStyle(0xe0606c).fillEllipse(49.5, 40.6, 3, 3);
  }
  if (kind === 'cat') line(g, 1.2, [45.5, 38, 47, 40, 48.8, 38.4, 50.6, 40, 52, 38], lip);
}

/** The newer markings and scars. */
export function newMarking(g: G, m: Marking): void {
  if (m === 'cheekscar') line(g, 1.5, [43, 36, 50, 40], 0x9a3a3a);
  if (m === 'cheekscar') line(g, 1, [45, 39, 47, 36, 47, 40, 49, 37], 0x9a3a3a);
  if (m === 'eyescar') line(g, 1.8, [49, 20, 47, 27, 48, 34, 45, 40], 0x9a3a3a);
  if (m === 'bandage') {
    g.fillStyle(0xe8d8b8).fillRect(48, 34.5, 8, 3.5);
    line(g, 0.8, [50, 35, 50, 37.5, 53, 35, 53, 37.5], 0x9a8a6a);
  }
  if (m === 'tattoo') line(g, 1.6, [41, 36, 44, 39, 47, 37, 45, 41], 0x2a7a78);
}

export function createFaceTextures(layer: Layer, g: G): void {
  for (const shape of FACE_SHAPES) for (const nose of NOSES) layer(faceKey(shape, nose), () => head(g, shape, nose));
  for (const id of MOUTHS) layer(`mouth-${id}`, () => mouth(g, id));
  for (const id of BROWS) if (id !== 'none') layer(`brow-${id}`, () => brows(g, id));
  for (const shape of EYE_SHAPES) {
    for (const style of IRIS_STYLES) if (style !== 'standard') layer(`iris-${shape}-${style}`, () => iris(g, shape, style));
    for (const kind of LASHES) if (kind !== 'none') layer(`lash-${shape}-${kind}`, () => lashes(g, shape, kind));
  }
  for (const m of MARKINGS.slice(5)) layer(`marking-${m}`, () => newMarking(g, m));
}
