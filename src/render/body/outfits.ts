/**
 * What each class wears, as data over one shared body. A new outfit is a new entry:
 * cloth and leather bend with the body, armor pieces stay rigid on a single bone.
 */
import type { ClassId } from '../../core/types';
import type { Profile } from './geometry';

/** Positions along a limb: 0 root, 1 elbow or knee, 2 wrist or ankle. */
export const ARM: Profile = [
  [0, 5.2, 5.0], [0.3, 5.0, 4.6], [0.65, 4.4, 4.2], [1, 3.6, 3.9],
  [1.3, 4.5, 4.4], [1.65, 3.6, 3.4], [2, 2.7, 2.7],
];
export const LEG: Profile = [
  [0, 6.6, 7.0], [0.35, 6.4, 6.0], [0.75, 4.9, 4.4], [1, 4.6, 3.8],
  [1.3, 3.9, 5.6], [1.65, 3.4, 3.8], [2, 3.1, 3.0],
];
/** Hips to neck: 0 pelvis, 1 base of the neck. Front is the chest side. */
export const TORSO: Profile = [
  [0, 7.0, 8.0], [0.12, 6.6, 7.2], [0.34, 5.6, 5.8], [0.56, 8.2, 6.6],
  [0.72, 9.2, 7.6], [0.86, 7.8, 8.0], [0.95, 5.0, 6.0], [1, 3.4, 3.8],
];
export const NECK: Profile = [[0, 3.6, 3.8], [1, 2.9, 3.0]];

type Dye = 'cloth' | 'trim' | number;

export interface Sleeve {
  from: number;
  to: number;
  dye: Dye;
  material: 'cloth' | 'leather';
  /** Room between skin and cloth. */
  pad: number;
  flare?: number;
}

export interface Outfit {
  /** Widens or narrows the whole trunk. */
  bulk: number;
  sleeve: Sleeve;
  pants: Sleeve;
  boots: Sleeve;
  /** A rigid piece on the forearm. */
  bracer: 'metal' | 'leather' | null;
  glove: number | null;
  skirt: { length: number; flare: number; dye: Dye; hem: readonly number[] };
  cape: { length: number; dye: Dye } | null;
  plate: boolean;
  pauldron: boolean;
  greaves: boolean;
}

const PANTS: Sleeve = { from: 0, to: 2, dye: 0x5c5988, material: 'cloth', pad: 0.5 };
const BOOTS: Sleeve = { from: 1.42, to: 2, dye: 0x5a4636, material: 'leather', pad: 1.1 };
const EVEN = [1, 1, 1, 1, 1] as const;

export const OUTFITS: Record<ClassId, Outfit> = {
  katana: {
    bulk: 1, sleeve: { from: 0, to: 1.12, dye: 'cloth', material: 'cloth', pad: 1, flare: 2.8 },
    pants: { from: 0, to: 1.8, dye: 0x5c5988, material: 'cloth', pad: 1, flare: 1.6 }, boots: BOOTS,
    bracer: 'leather', glove: null,
    skirt: { length: 19, flare: 4.5, dye: 'cloth', hem: [1, 0.86, 0.62, 0.9, 1] },
    cape: { length: 34, dye: 'trim' }, plate: false, pauldron: false, greaves: false,
  },
  sword: {
    bulk: 1, sleeve: { from: 0, to: 0.92, dye: 'cloth', material: 'cloth', pad: 0.9 },
    pants: PANTS, boots: BOOTS, bracer: 'metal', glove: 0x936848,
    skirt: { length: 11, flare: 3, dye: 'cloth', hem: [1, 1, 0.66, 1, 0.9] },
    cape: { length: 52, dye: 'trim' }, plate: true, pauldron: false, greaves: true,
  },
  twohand: {
    bulk: 1.14, sleeve: { from: 0, to: 0.95, dye: 'cloth', material: 'cloth', pad: 1 },
    pants: { ...PANTS, pad: 0.9 }, boots: { ...BOOTS, pad: 1.5 }, bracer: 'metal', glove: 0x80604a,
    skirt: { length: 10, flare: 3, dye: 'trim', hem: [1, 1, 0.72, 1, 1] },
    cape: { length: 54, dye: 'trim' }, plate: true, pauldron: true, greaves: true,
  },
  halberd: {
    bulk: 1.1, sleeve: { from: 0, to: 1.9, dye: 'cloth', material: 'cloth', pad: 0.8 },
    pants: PANTS, boots: { ...BOOTS, pad: 1.4 }, bracer: 'metal', glove: 0x80604a,
    skirt: { length: 11, flare: 2.5, dye: 'trim', hem: EVEN },
    cape: { length: 52, dye: 'cloth' }, plate: true, pauldron: true, greaves: true,
  },
  mage: {
    bulk: 0.94, sleeve: { from: 0, to: 1.75, dye: 'cloth', material: 'cloth', pad: 0.9, flare: 3.6 },
    pants: PANTS, boots: BOOTS, bracer: null, glove: null,
    skirt: { length: 39, flare: 5.5, dye: 'cloth', hem: EVEN },
    cape: null, plate: false, pauldron: false, greaves: false,
  },
  marksman: {
    bulk: 0.95, sleeve: { from: 0, to: 0.72, dye: 'cloth', material: 'cloth', pad: 0.9 },
    pants: PANTS, boots: { ...BOOTS, from: 1.2 }, bracer: 'leather', glove: 0x936848,
    skirt: { length: 8, flare: 2.5, dye: 'cloth', hem: [1, 1, 0.8, 1, 1] },
    cape: null, plate: false, pauldron: false, greaves: false,
  },
};

/** Cloth worn flat on the chest: two edges of [height, depth] corners. Trim dyed. */
export const CHEST_TRIM: Record<ClassId, [lower: [number, number][], upper: [number, number][]][]> = {
  katana: [[[[0.3, 0.55], [0.62, 0.2], [0.96, -0.2]], [[0.3, 0.98], [0.62, 0.7], [0.96, 0.35]]]],
  sword: [[[[0.76, -0.1], [0.96, -0.3]], [[0.76, 0.55], [0.96, 0.8]]]],
  twohand: [],
  halberd: [[[[0.2, 0.15], [0.9, 0.0]], [[0.2, 0.55], [0.9, 0.4]]]],
  mage: [[[[0.18, 0.5], [0.6, 0.45], [0.95, 0.3]], [[0.18, 0.95], [0.6, 0.85], [0.95, 0.7]]]],
  marksman: [[[[0.22, 0.75], [0.6, 0.0], [0.94, -0.75]], [[0.22, 1.0], [0.6, 0.45], [0.94, -0.25]]]],
};
