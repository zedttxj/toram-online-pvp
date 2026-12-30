import type { ClassId } from '../core/types';

/** Dye slots. Cloth and trim are baked white, so any color here is a runtime tint. */
export interface Palette {
  cloth: number;
  trim: number;
}

export const PALETTES: Record<ClassId, Palette> = {
  katana: { cloth: 0xb8364f, trim: 0xffd9a0 },
  sword: { cloth: 0x2f6fd0, trim: 0xf1e7c4 },
  twohand: { cloth: 0xc4761f, trim: 0x8b2f2a },
  halberd: { cloth: 0x2f8f63, trim: 0xd9c46a },
  mage: { cloth: 0x7444c4, trim: 0x8ff0ff },
  bowgun: { cloth: 0x2f5d63, trim: 0xc8a056 },
  knuckle: { cloth: 0x2b3a6b, trim: 0x46d6c8 },
  marksman: { cloth: 0x8a8a32, trim: 0x5a3b22 },
};

/** Trim for player two, so mirror matches stay readable. */
export const RIVAL_TRIM = 0x66e0ff;
