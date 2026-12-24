import type { ClassId } from '../core/types';

/** Dye slots. Cloth and trim are baked white, so any color here is a runtime tint. */
export interface Palette {
  cloth: number;
  trim: number;
  hair: number;
}

export const PALETTES: Record<ClassId, Palette> = {
  katana: { cloth: 0xb8364f, trim: 0xffd9a0, hair: 0x2a1f2d },
  sword: { cloth: 0x2f6fd0, trim: 0xf1e7c4, hair: 0xc9963f },
  twohand: { cloth: 0xc4761f, trim: 0x8b2f2a, hair: 0x6b3a22 },
  halberd: { cloth: 0x2f8f63, trim: 0xd9c46a, hair: 0x33424a },
  mage: { cloth: 0x7444c4, trim: 0x8ff0ff, hair: 0xd9d4ee },
  marksman: { cloth: 0x8a8a32, trim: 0x5a3b22, hair: 0x9a4a2c },
};

/** Trim for player two, so mirror matches stay readable. */
export const RIVAL_TRIM = 0x66e0ff;
