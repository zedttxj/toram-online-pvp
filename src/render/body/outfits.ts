/**
 * What can be worn, as data over one shared body. A new set is a new entry:
 * cloth and leather bend with the body, armor pieces stay rigid on a single bone.
 */
import type { Appearance } from '../../core/appearance';
import type { ClassId } from '../../core/types';
import { type SetId, type Slot, SLOTS } from '../../data/cosmetics';
import { type Palette, PALETTES } from '../../textures/palettes';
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

export type Dye = 'cloth' | 'trim' | number;

export interface Sleeve {
  from: number;
  to: number;
  dye: Dye;
  material: 'cloth' | 'leather';
  /** Room between skin and cloth. */
  pad: number;
  flare?: number;
}

export type ChestPatch = [lower: [number, number][], upper: [number, number][]];

export interface Chest {
  /** Widens or narrows the whole trunk. */
  bulk: number;
  sleeve: Sleeve | null;
  skirt: { length: number; flare: number; dye: Dye; hem: readonly number[] } | null;
  /** Cloth worn flat on the chest, trim dyed. */
  trim: ChestPatch[];
  belt: Dye;
  /** A rigid breastplate and its color. */
  plate: Dye | null;
  pauldron: boolean;
}
export interface Gloves {
  /** A rigid piece on the forearm. */
  bracer: 'metal' | 'leather' | null;
  /** Hand color, or null for bare hands. */
  glove: number | null;
}
export interface Legs { pants: Sleeve; greaves: boolean }
export interface Boots { boots: Sleeve }
export interface Back { cape: { length: number; dye: Dye } | null }

export interface Head {
  /** A hood or helmet: hair above its brim is hidden. */
  covers?: boolean;
}

export interface SlotArt {
  head: Head;
  chest: Chest;
  gloves: Gloves;
  legs: Legs;
  boots: Boots;
  back: Back;
}

export interface SetArt extends Partial<SlotArt> {
  palette: Palette;
  /** Which class's flat art stands in for this set on the classic and Canvas model. */
  classic: ClassId;
  chest: Chest;
  legs: Legs;
  boots: Boots;
}

const PANTS: Sleeve = { from: 0, to: 2, dye: 0x5c5988, material: 'cloth', pad: 0.5 };
const BOOTS: Sleeve = { from: 1.42, to: 2, dye: 0x5a4636, material: 'leather', pad: 1.1 };
const EVEN = [1, 1, 1, 1, 1] as const;
const LEATHER = 0x6b4a32;

const sleeve = (to: number, pad: number, flare?: number): Sleeve =>
  ({ from: 0, to, dye: 'cloth', material: 'cloth', pad, flare });

/** Art for every set in data/cosmetics.ts. A head piece's textures are `hat-<set>` and `hattrim-<set>`. */
export const SET_ART: Record<SetId, SetArt> = {
  katana: {
    palette: PALETTES.katana, classic: 'katana', head: {},
    chest: {
      bulk: 1, sleeve: sleeve(1.12, 1, 2.8),
      skirt: { length: 19, flare: 4.5, dye: 'cloth', hem: [1, 0.86, 0.62, 0.9, 1] },
      trim: [[[[0.3, 0.55], [0.62, 0.2], [0.96, -0.2]], [[0.3, 0.98], [0.62, 0.7], [0.96, 0.35]]]],
      belt: LEATHER, plate: null, pauldron: false,
    },
    gloves: { bracer: 'leather', glove: null },
    legs: { pants: { from: 0, to: 1.8, dye: 0x5c5988, material: 'cloth', pad: 1, flare: 1.6 }, greaves: false },
    boots: { boots: BOOTS },
    back: { cape: { length: 34, dye: 'trim' } },
  },
  sword: {
    palette: PALETTES.sword, classic: 'sword',
    chest: {
      bulk: 1, sleeve: sleeve(0.92, 0.9),
      skirt: { length: 11, flare: 3, dye: 'cloth', hem: [1, 1, 0.66, 1, 0.9] },
      trim: [[[[0.76, -0.1], [0.96, -0.3]], [[0.76, 0.55], [0.96, 0.8]]]],
      belt: LEATHER, plate: 0xffffff, pauldron: false,
    },
    gloves: { bracer: 'metal', glove: 0x936848 },
    legs: { pants: PANTS, greaves: true },
    boots: { boots: BOOTS },
    back: { cape: { length: 52, dye: 'trim' } },
  },
  twohand: {
    palette: PALETTES.twohand, classic: 'twohand', head: {},
    chest: {
      bulk: 1.14, sleeve: sleeve(0.95, 1),
      skirt: { length: 10, flare: 3, dye: 'trim', hem: [1, 1, 0.72, 1, 1] },
      trim: [], belt: LEATHER, plate: 'trim', pauldron: true,
    },
    gloves: { bracer: 'metal', glove: 0x80604a },
    legs: { pants: { ...PANTS, pad: 0.9 }, greaves: true },
    boots: { boots: { ...BOOTS, pad: 1.5 } },
    back: { cape: { length: 54, dye: 'trim' } },
  },
  halberd: {
    palette: PALETTES.halberd, classic: 'halberd', head: {},
    chest: {
      bulk: 1.1, sleeve: sleeve(1.9, 0.8),
      skirt: { length: 11, flare: 2.5, dye: 'trim', hem: EVEN },
      trim: [[[[0.2, 0.15], [0.9, 0.0]], [[0.2, 0.55], [0.9, 0.4]]]],
      belt: LEATHER, plate: 'trim', pauldron: true,
    },
    gloves: { bracer: 'metal', glove: 0x80604a },
    legs: { pants: PANTS, greaves: true },
    boots: { boots: { ...BOOTS, pad: 1.4 } },
    back: { cape: { length: 52, dye: 'cloth' } },
  },
  mage: {
    palette: PALETTES.mage, classic: 'mage', head: { covers: true },
    chest: {
      bulk: 0.94, sleeve: sleeve(1.75, 0.9, 3.6),
      skirt: { length: 39, flare: 5.5, dye: 'cloth', hem: EVEN },
      trim: [[[[0.18, 0.5], [0.6, 0.45], [0.95, 0.3]], [[0.18, 0.95], [0.6, 0.85], [0.95, 0.7]]]],
      belt: 'trim', plate: null, pauldron: false,
    },
    legs: { pants: PANTS, greaves: false },
    boots: { boots: BOOTS },
  },
  // A short slate vest with a single brass strap, sleeves cut back to work the bowgun.
  bowgun: {
    palette: PALETTES.bowgun, classic: 'marksman', head: { covers: true },
    chest: {
      bulk: 0.92, sleeve: sleeve(0.45, 0.9),
      skirt: { length: 6, flare: 2, dye: 'cloth', hem: [1, 0.85, 0.7, 0.85, 1] },
      trim: [[[[0.2, -0.7], [0.55, 0.0], [0.95, 0.7]], [[0.2, -0.45], [0.55, 0.25], [0.95, 0.9]]]],
      belt: LEATHER, plate: null, pauldron: false,
    },
    gloves: { bracer: 'leather', glove: 0x3b3f46 },
    legs: { pants: PANTS, greaves: false },
    boots: { boots: BOOTS },
  },
  // Short fitted jacket, heavy gloves and light shoes: nothing that hides a kick.
  knuckle: {
    palette: PALETTES.knuckle, classic: 'sword', head: {},
    chest: {
      bulk: 0.96, sleeve: sleeve(1.85, 0.8),
      skirt: { length: 9, flare: 3, dye: 'trim', hem: EVEN },
      trim: [[[[0.18, 0.15], [0.6, 0.35], [0.96, 0.6]], [[0.18, 0.55], [0.6, 0.75], [0.96, 0.95]]]],
      belt: 'trim', plate: null, pauldron: false,
    },
    gloves: { bracer: 'metal', glove: 0x2a2630 },
    legs: { pants: { from: 0, to: 0.9, dye: 0x2a2c3a, material: 'cloth', pad: 0.3 }, greaves: false },
    boots: { boots: { ...BOOTS, from: 1.6 } },
  },
  marksman: {
    palette: PALETTES.marksman, classic: 'marksman', head: { covers: true },
    chest: {
      bulk: 0.95, sleeve: sleeve(0.72, 0.9),
      skirt: { length: 8, flare: 2.5, dye: 'cloth', hem: [1, 1, 0.8, 1, 1] },
      trim: [[[[0.22, 0.75], [0.6, 0.0], [0.94, -0.75]], [[0.22, 1.0], [0.6, 0.45], [0.94, -0.25]]]],
      belt: LEATHER, plate: null, pauldron: false,
    },
    gloves: { bracer: 'leather', glove: 0x936848 },
    legs: { pants: PANTS, greaves: false },
    boots: { boots: { ...BOOTS, from: 1.2 } },
  },
  // Soft, loose cloth: short sleeves, knee breeches, a short mantle.
  traveler: {
    palette: { cloth: 0xd8c9a3, trim: 0x3f7d86 }, classic: 'marksman', head: { covers: true },
    chest: {
      bulk: 1, sleeve: sleeve(0.62, 1.4, 1.8),
      skirt: { length: 15, flare: 4, dye: 'cloth', hem: [0.9, 1, 1, 1, 0.9] },
      trim: [[[[0.16, -0.3], [0.6, -0.25], [0.96, -0.2]], [[0.16, 0.35], [0.6, 0.3], [0.96, 0.15]]]],
      belt: 'trim', plate: null, pauldron: false,
    },
    gloves: { bracer: null, glove: 0x8a6040 },
    legs: { pants: { from: 0, to: 1.12, dye: 0x7b6650, material: 'cloth', pad: 1.3, flare: 0.8 }, greaves: false },
    boots: { boots: { ...BOOTS, from: 1.55, dye: 0x6e4a32 } },
    back: { cape: { length: 28, dye: 'trim' } },
  },
  // Fitted and dark: close sleeves, wrapped shins.
  shinobi: {
    palette: { cloth: 0x2e3148, trim: 0xa8323c }, classic: 'katana', head: { covers: true },
    chest: {
      bulk: 0.95, sleeve: sleeve(2, 0.35),
      skirt: { length: 9, flare: 1.5, dye: 'trim', hem: [1, 0.5, 0.4, 1, 0.9] },
      trim: [[[[0.24, 0.9], [0.6, 0.15], [0.94, -0.55]], [[0.24, 1.0], [0.6, 0.5], [0.94, -0.1]]]],
      belt: 'trim', plate: null, pauldron: false,
    },
    gloves: { bracer: 'leather', glove: 0x2a2630 },
    legs: { pants: { from: 0, to: 2, dye: 0x34364c, material: 'cloth', pad: 0.4 }, greaves: false },
    boots: { boots: { from: 1.15, to: 2, dye: 0x3a2f3a, material: 'leather', pad: 0.7 } },
  },
  // Full plate over a long tabard.
  paladin: {
    palette: { cloth: 0xe8e4dc, trim: 0xd9b23a }, classic: 'halberd', head: { covers: true },
    chest: {
      bulk: 1.12, sleeve: sleeve(1.95, 1.1),
      skirt: { length: 26, flare: 2, dye: 'cloth', hem: [0.55, 0.8, 1, 1, 0.55] },
      trim: [[[[0.1, 0.2], [0.55, 0.2]], [[0.1, 0.6], [0.55, 0.6]]]],
      belt: 'trim', plate: 0xffffff, pauldron: true,
    },
    gloves: { bracer: 'metal', glove: 0x8b93a6 },
    legs: { pants: { ...PANTS, dye: 0x6a7186, pad: 0.9 }, greaves: true },
    boots: { boots: { from: 1.3, to: 2, dye: 0x7d869c, material: 'leather', pad: 1.6 } },
    back: { cape: { length: 58, dye: 'trim' } },
  },
};

export interface Piece<S extends Slot> {
  set: SetId;
  art: SlotArt[S];
  palette: Palette;
}
export type Dressed = { [S in Slot]: Piece<S> | null };

/**
 * What a look puts on each slot. `classPalette` colors the slots that follow the class,
 * so player two's trim still reads; a chosen set brings its own colors. Dyes win over both.
 */
export function dress(cls: ClassId, look: Appearance, classPalette: Palette): Dressed {
  return Object.fromEntries(SLOTS.map((slot) => {
    const worn = look.wear[slot];
    if (worn === 'none') return [slot, null];
    const set: SetId = worn === 'class' ? cls : worn;
    const art = SET_ART[set][slot];
    if (!art) return [slot, null];
    const base = worn === 'class' ? classPalette : SET_ART[set].palette;
    return [slot, { set, art, palette: { cloth: look.clothDye ?? base.cloth, trim: look.trimDye ?? base.trim } }];
  })) as Dressed;
}
