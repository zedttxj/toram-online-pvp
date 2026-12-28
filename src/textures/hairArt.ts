/**
 * Hair shapes on the 80x124 head canvas (neck at 40,44, face looking right), as data.
 * Front pieces must leave the eye (x 43+, y 26+) clear.
 * Because they're data, the second color and the under-a-hat versions are cut from them.
 */
import type * as Phaser from 'phaser';
import { HAIR_PARTS, type HairLayer, type HairPart } from '../data/hair';
import { INK } from '../render/body/mesh';

type G = Phaser.GameObjects.Graphics;
type Points = readonly number[];

export interface HairShape {
  /** Filled outlines, x,y pairs. */
  poly?: Points[];
  /** Round clumps, x,y,radius triples, sharing one outline. */
  blobs?: Points;
  /** Thick locks along a line: x,y pairs, then a width. */
  cords?: [Points, number][];
  /** Cords drawn as plaits. */
  plaits?: [Points, number][];
  /** Thin partings and strands. */
  lines?: Points[];
  /** Shaved hair: the skin shows through. */
  stubble?: Points[];
  /** Ties and ribbons, in ink. */
  ties?: Points;
}

/** The back and tail layers are a shade darker, as the originals were. */
export const SHADE: Record<HairLayer, number> = { front: 0xffffff, side: 0xffffff, back: 0xdddddd, tail: 0xdddddd };

const CAP = [29, 27, 31, 17, 41, 12, 51, 17, 55, 25, 46, 22, 40, 22, 35, 30];

export const HAIR_ART: { [L in HairLayer]: Record<Exclude<HairPart<L>, 'none'>, HairShape> } = {
  front: {
    // The original five, unchanged.
    crop: { poly: [[28, 28, 31, 18, 41, 13, 51, 18, 55, 25, 40, 22]] },
    spiky: { poly: [[27, 34, 20, 20, 30, 20, 28, 6, 39, 13, 47, 2, 48, 15, 61, 13, 54, 25, 46, 22, 44, 28, 38, 22, 33, 38]] },
    long: { poly: [[27, 42, 27, 19, 39, 11, 52, 16, 57, 27, 47, 22, 44, 26, 41, 21, 36, 30, 37, 50, 28, 52]] },
    shaggy: { poly: [[25, 37, 28, 17, 40, 11, 53, 16, 57, 28, 48, 22, 46, 27, 42, 21, 35, 27, 34, 42]] },
    ponytail: { poly: [[27, 34, 29, 17, 40, 12, 53, 17, 56, 27, 45, 21, 38, 24, 34, 37]] },

    hero: { poly: [[27, 36, 19, 28, 26, 26, 17, 15, 28, 16, 28, 5, 37, 11, 46, 3, 49, 12, 60, 9, 56, 18, 62, 27, 53, 23, 52, 28, 47, 20, 44, 27, 40, 21, 36, 30, 33, 38]] },
    messy: { poly: [[26, 38, 21, 31, 27, 29, 23, 19, 31, 18, 33, 9, 41, 13, 48, 8, 50, 15, 59, 19, 55, 22, 58, 30, 50, 24, 47, 28, 43, 21, 39, 27, 36, 25, 33, 40]] },
    blunt: { poly: [[27, 36, 28, 18, 40, 11, 52, 15, 57, 26, 40, 25, 35, 28, 34, 38]], lines: [[45, 17, 46, 25], [51, 19, 52, 25], [39, 16, 39, 25]] },
    sweep: { poly: [[27, 37, 28, 18, 40, 11, 53, 15, 58, 25, 57, 33, 52, 26, 46, 24, 36, 28, 34, 40]], lines: [[36, 15, 54, 26], [32, 19, 46, 24]] },
    curtain: { poly: [[27, 38, 28, 18, 40, 11, 52, 15, 57, 33, 52, 26, 47, 19, 44, 25, 37, 27, 33, 40]] },
    wavy: { poly: [[26, 40, 29, 33, 26, 26, 29, 17, 40, 11, 52, 15, 58, 24, 55, 30, 52, 24, 46, 26, 42, 20, 37, 27, 34, 31, 37, 36, 33, 42]] },
    slick: { poly: [[29, 26, 26, 19, 33, 12, 45, 9, 55, 14, 55, 22, 48, 18, 40, 19, 34, 25]], lines: [[32, 17, 46, 12], [36, 20, 51, 15]] },
    curls: { blobs: [30, 34, 5, 29, 26, 6, 32, 18, 6.5, 39, 14, 6.5, 47, 15, 6, 53, 20, 5, 44, 20, 4, 35, 24, 4] },
    coils: { blobs: [31, 28, 4, 30, 22, 4.5, 34, 17, 4.5, 40, 14, 5, 46, 15, 4.5, 51, 19, 4, 36, 23, 4, 42, 19, 4, 49, 21, 3] },
    locs: {
      poly: [CAP],
      cords: [[[36, 14, 29, 24, 30, 38], 4.5], [[41, 14, 36, 22, 35, 33], 4.5], [[45, 14, 52, 18, 55, 25], 4.5], [[40, 14, 45, 18, 47, 23], 4]],
    },
    braids: {
      poly: [CAP],
      plaits: [[[36, 15, 30, 25, 31, 39], 3.6], [[41, 14, 36, 24, 36, 34], 3.6], [[45, 14, 52, 19, 55, 26], 3.6]],
    },
    cornrows: {
      stubble: [CAP],
      plaits: [[[52, 21, 43, 13, 32, 19], 2.6], [[50, 23, 41, 18, 30, 25], 2.6], [[43, 24, 36, 23, 31, 32], 2.4]],
    },
    buzz: { stubble: [CAP] },
    fade: { stubble: [CAP], poly: [[31, 20, 34, 12, 43, 9, 52, 13, 55, 23, 46, 18, 38, 18]] },
  },
  side: {
    locks: { poly: [[36, 24, 41, 27, 40, 36, 42, 50, 37, 44, 34, 47, 34, 34]] },
    hime: { poly: [[34, 24, 42, 24, 42, 47, 34, 47]], lines: [[38, 28, 38, 46]] },
    curls: { blobs: [37, 30, 4, 35, 36, 4, 38, 42, 3.5, 35, 47, 3] },
    locs: { cords: [[[37, 24, 40, 36, 38, 50], 4.5], [[33, 26, 32, 40, 33, 54], 4.5]] },
    braids: { plaits: [[[37, 24, 40, 36, 39, 52], 3.6], [[33, 26, 31, 40, 32, 56], 3.6]] },
  },
  back: {
    ponytail: { poly: [[31, 18, 14, 20, 2, 46, 16, 36, 12, 58, 30, 30]] },
    long: { poly: [[28, 22, 44, 22, 38, 66, 29, 60, 24, 76, 17, 60]] },
    shaggy: { poly: [[30, 20, 40, 24, 36, 48, 30, 40, 22, 46]] },

    straight: { poly: [[28, 20, 44, 20, 41, 74, 21, 74, 23, 40]], lines: [[29, 34, 28, 72], [35, 34, 35, 72]] },
    flowing: { poly: [[30, 18, 44, 22, 36, 40, 38, 58, 28, 76, 4, 86, 14, 70, 2, 66, 16, 52, 12, 44, 22, 30]], lines: [[30, 30, 24, 52, 14, 66]] },
    wavy: { poly: [[29, 20, 43, 22, 38, 32, 42, 42, 36, 52, 41, 62, 33, 72, 27, 66, 18, 72, 20, 60, 15, 52, 22, 42, 18, 32]], lines: [[30, 30, 26, 42, 31, 52, 26, 64]] },
    bob: { poly: [[29, 20, 43, 20, 40, 44, 33, 49, 23, 46, 22, 32]] },
    wolf: { poly: [[29, 20, 43, 22, 37, 40, 40, 54, 31, 48, 27, 60, 23, 46, 14, 52, 21, 38, 16, 34, 24, 26]] },
    afro: { blobs: [22, 26, 10, 25, 17, 9, 35, 12, 10, 47, 12, 9, 56, 17, 7, 19, 35, 9, 26, 40, 7, 33, 24, 13, 46, 16, 9] },
    curls: { blobs: [27, 30, 7, 23, 39, 7, 28, 47, 6, 34, 40, 6, 33, 28, 7, 22, 50, 4.5] },
    locs: { cords: [[[34, 18, 22, 32, 19, 58], 5], [[36, 20, 28, 38, 28, 64], 5], [[38, 22, 36, 40, 36, 58], 5], [[32, 18, 17, 28, 12, 46], 5]] },
    braids: { plaits: [[[34, 18, 22, 32, 19, 66], 4], [[36, 20, 29, 40, 28, 72], 4], [[38, 22, 36, 40, 36, 66], 4], [[32, 18, 17, 30, 12, 52], 4]] },
  },
  tail: {
    high: { poly: [[32, 16, 26, 6, 14, 6, 4, 20, 5, 46, 11, 34, 14, 54, 20, 30, 24, 22]], ties: [29, 15, 3.5] },
    low: { poly: [[31, 32, 24, 34, 16, 46, 18, 72, 23, 58, 29, 68, 28, 48, 34, 38]], ties: [29, 36, 3] },
    sidetail: { poly: [[32, 17, 20, 18, 14, 30, 17, 44, 8, 58, 22, 52, 27, 40, 26, 30, 33, 24]], ties: [30, 20, 3] },
    // One near tail and one peeking from the far side.
    twin: {
      poly: [[32, 14, 20, 14, 12, 26, 14, 46, 6, 62, 20, 52, 24, 38, 22, 26, 33, 21],
        [52, 15, 63, 14, 69, 26, 66, 44, 72, 56, 62, 50, 59, 36, 61, 26, 53, 21]],
      ties: [30, 17, 3, 55, 17, 2.5],
    },
    bun: { blobs: [23, 17, 8.5], lines: [[18, 17, 23, 12, 29, 17, 24, 21]], ties: [29, 22, 2.5] },
    buns: { blobs: [27, 11, 7.5, 53, 11, 6.5], lines: [[24, 11, 27, 8, 31, 11], [50, 11, 53, 8, 56, 11]] },
    braid: { plaits: [[[34, 27, 23, 41, 22, 56, 25, 72], 6.5]], ties: [25, 72, 3] },
    puffs: { blobs: [19, 14, 8, 26, 8, 7, 26, 18, 7, 58, 12, 6, 63, 18, 5, 55, 19, 4] },
  },
};

/** Keeps the part of an outline on one side of a line. `keep` is positive inside. */
function clip(points: Points, keep: (x: number, y: number) => number): number[] {
  const out: number[] = [];
  for (let i = 0; i < points.length; i += 2) {
    const [ax, ay] = [points[i], points[i + 1]];
    const [bx, by] = [points[(i + 2) % points.length], points[(i + 3) % points.length]];
    const [a, b] = [keep(ax, ay), keep(bx, by)];
    if (a >= 0) out.push(ax, ay);
    if (a >= 0 !== b >= 0) out.push(ax + (bx - ax) * (a / (a - b)), ay + (by - ay) * (a / (a - b)));
  }
  return out;
}

const vectors = (p: Points) => Array.from({ length: p.length / 2 }, (_, i) => ({ x: p[i * 2], y: p[i * 2 + 1] })) as Phaser.Math.Vector2[];

function fill(g: G, color: number, points: Points, alpha = 1): void {
  if (points.length >= 6) g.fillStyle(color, alpha).fillPoints(vectors(points), true);
}

function outline(g: G, points: Points, width = 2, color = INK): void {
  if (points.length < 6) return;
  // Edge by edge: the corners this leaves are part of the original art.
  g.lineStyle(width, color);
  for (let i = 0; i < points.length; i += 2) g.lineBetween(points[i], points[i + 1], points[(i + 2) % points.length], points[(i + 3) % points.length]);
}

function path(g: G, points: Points, width: number, color: number): void {
  g.lineStyle(width, color);
  for (let i = 0; i + 3 < points.length; i += 2) g.lineBetween(points[i], points[i + 1], points[i + 2], points[i + 3]);
  g.fillStyle(color);
  for (let i = 0; i < points.length; i += 2) g.fillCircle(points[i], points[i + 1], width / 2);
}

/** Points spaced evenly along a line, for plaits and second colors. */
function along(points: Points, step: number): [number, number][] {
  const out: [number, number][] = [];
  let left = 0;
  for (let i = 0; i + 3 < points.length; i += 2) {
    const [ax, ay, bx, by] = points.slice(i, i + 4);
    const length = Math.hypot(bx - ax, by - ay);
    for (let d = left; d < length; d += step) out.push([ax + (bx - ax) * (d / length), ay + (by - ay) * (d / length)]);
    left = (left + Math.ceil(Math.max(0, length - left) / step) * step) - length;
  }
  return out;
}

export function drawHair(g: G, shape: HairShape, color: number): void {
  for (const p of shape.stubble ?? []) {
    fill(g, color, p, 0.45);
    outline(g, p, 1, 0x9a9a9a);
  }
  for (const p of shape.poly ?? []) {
    fill(g, color, p);
    outline(g, p);
  }
  const blobs = shape.blobs ?? [];
  for (let i = 0; i < blobs.length; i += 3) g.fillStyle(INK).fillCircle(blobs[i], blobs[i + 1], blobs[i + 2] + 1.2);
  for (let i = 0; i < blobs.length; i += 3) g.fillStyle(color).fillCircle(blobs[i], blobs[i + 1], blobs[i + 2] - 0.4);
  // A crescent in each clump keeps the texture readable as curls.
  for (let i = 0; i < blobs.length; i += 3) {
    g.lineStyle(1, 0x8c8c8c).beginPath().arc(blobs[i], blobs[i + 1], blobs[i + 2] * 0.55, 0.3, 2.4).strokePath();
  }
  for (const [p, width] of shape.cords ?? []) {
    path(g, p, width + 2, INK);
    path(g, p, width, color);
    for (const [x, y] of along(p, 4)) g.lineStyle(1, 0x8c8c8c).lineBetween(x - width / 3, y, x + width / 3, y + 1);
  }
  for (const [p, width] of shape.plaits ?? []) {
    path(g, p, width * 0.6 + 2, INK);
    for (const [x, y] of along(p, width * 0.8)) {
      g.fillStyle(INK).fillCircle(x, y, width / 2 + 0.9);
      g.fillStyle(color).fillCircle(x, y, width / 2);
    }
  }
  for (const p of shape.lines ?? []) {
    g.lineStyle(1, 0x8c8c8c);
    for (let i = 0; i + 3 < p.length; i += 2) g.lineBetween(p[i], p[i + 1], p[i + 2], p[i + 3]);
  }
  const ties = shape.ties ?? [];
  for (let i = 0; i < ties.length; i += 3) g.fillStyle(INK).fillCircle(ties[i], ties[i + 1], ties[i + 2]);
}

/** Every x,y of a shape, for measuring it. */
const extent = (s: HairShape): number[] => [
  ...(s.poly ?? []).flat(), ...(s.stubble ?? []).flat(), ...[...(s.cords ?? []), ...(s.plaits ?? [])].flatMap(([p]) => p),
  ...(s.blobs ?? []).filter((_, i) => i % 3 !== 2),
];

/** Draws only the second color: the lower third, or a slanted band. White, to be tinted. */
export function drawHighlight(g: G, shape: HairShape, kind: 'tips' | 'streak'): void {
  const pts = extent(shape);
  const ys = pts.filter((_, i) => i % 2);
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  const from = bottom - (bottom - top) * 0.36;
  const sides: ((x: number, y: number) => number)[] = kind === 'tips'
    ? [(_, y) => y - from]
    : [(x, y) => x + y * 0.35 - 45, (x, y) => 53 - (x + y * 0.35)];
  const inside = (x: number, y: number) => sides.every((keep) => keep(x, y) >= 0);
  for (const p of [...(shape.poly ?? []), ...(shape.stubble ?? [])]) {
    const cut = sides.reduce<number[]>((q, keep) => clip(q, keep), [...p]);
    fill(g, 0xffffff, cut, shape.stubble?.includes(p) ? 0.5 : 1);
    // The ink goes back on top of the new color.
    if (cut.length >= 6 && !shape.stubble?.includes(p)) outline(g, p);
  }
  const blobs = shape.blobs ?? [];
  for (let i = 0; i < blobs.length; i += 3) {
    if (inside(blobs[i], blobs[i + 1])) g.fillStyle(0xffffff).fillCircle(blobs[i], blobs[i + 1], blobs[i + 2] - 1.4);
  }
  for (const [p, width] of [...(shape.cords ?? []), ...(shape.plaits ?? [])]) {
    for (const [x, y] of along(p, 1.5)) if (inside(x, y)) g.fillStyle(0xffffff).fillCircle(x, y, width / 2 - 0.6);
  }
}

/** The line a helmet or hood hides hair above. */
const BRIM = 21;

/** The same hair under a covering hat: everything above the brim is gone. */
export function underHat(shape: HairShape): HairShape {
  const below = (p: Points) => clip(p, (_, y) => y - BRIM);
  const cords = (list: [Points, number][]): [Points, number][] => list.map(([p, w]) =>
    [vectors(p).flatMap(({ x, y }) => [x, Math.max(y, BRIM + w / 2)]), w]);
  const blobs = shape.blobs ?? [];
  return {
    poly: shape.poly?.map(below),
    stubble: shape.stubble?.map(below),
    blobs: blobs.filter((_, i) => blobs[i - (i % 3) + 1] >= BRIM + 3),
    cords: shape.cords && cords(shape.cords),
    plaits: shape.plaits && cords(shape.plaits),
    lines: shape.lines?.filter((p) => p.every((v, i) => i % 2 === 0 || v >= BRIM)),
    ties: shape.ties?.filter((_, i) => shape.ties![i - (i % 3) + 1] >= BRIM),
  };
}

/** Front and back pieces drawn before the split into parts keep their old texture keys. */
const PREFIX: Record<HairLayer, string> = { front: 'hair', side: 'hairside', back: 'hairback', tail: 'hairtail' };
export const hairKey = (layer: HairLayer, id: string): string => `${PREFIX[layer]}-${id}`;
/** The originals, which were worn over hats too and still are. */
export const ORIGINAL_HAIR = ['crop', 'spiky', 'long', 'shaggy', 'ponytail'];

export function createHairTextures(layer: (key: string, draw: () => void) => void, g: G): void {
  for (const part of Object.keys(HAIR_PARTS) as HairLayer[]) {
    for (const [id, shape] of Object.entries(HAIR_ART[part]) as [string, HairShape][]) {
      const original = ORIGINAL_HAIR.includes(id) && (part === 'front' || part === 'back');
      for (const [suffix, art] of original ? [['', shape] as const] : [['', shape] as const, ['~hat', underHat(shape)] as const]) {
        const key = hairKey(part, id) + suffix;
        layer(key, () => drawHair(g, art, SHADE[part]));
        for (const kind of ['tips', 'streak'] as const) layer(`${key}+${kind}`, () => drawHighlight(g, art, kind));
      }
    }
  }
}
