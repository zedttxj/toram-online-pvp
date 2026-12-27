/** Cosmetic only: nothing here is read by combat code, so looks never change hitboxes. */
import {
  ACCESSORIES, choicesFor, CLASS_WARDROBE, COMPLEXIONS, DYES, SLOTS, type Wardrobe,
} from '../data/cosmetics';
import type { ClassId } from './types';

export const EYE_SHAPES = ['round', 'sharp', 'narrow', 'gentle'] as const;
export const MARKINGS = ['none', 'slash', 'stripes', 'fang', 'brow'] as const;
export const HAIR_STYLES = ['shaggy', 'ponytail', 'long', 'crop', 'spiky'] as const;
export const EYE_COLORS = [0x2a2438, 0x2f7fe0, 0x2f9e5a, 0xc9821f, 0xc4364f, 0x8a4fd0];
export const HAIR_COLORS = [0x2a1f2d, 0x6b3a22, 0xc9963f, 0x9a4a2c, 0x33424a, 0xd9d4ee, 0x3a62b8, 0xd4608a];
/** Light to deep, then olive, rose and two fantasy tones. New tones go at the end or anywhere: saves store the color. */
export const SKIN_TONES = [
  0xffe2c8, 0xf6d3ab, 0xe0ac7e, 0xb97a50, 0x8a5536, 0x5c3826,
  0xfff0e4, 0xd9b384, 0xf0b9a0, 0x3f271c, 0xb8c2d8, 0x9fbf94,
];
export const HEIGHT_SCALES = [0.9, 0.95, 1, 1.05, 1.1];
export const BULK_SCALES = [0.85, 0.92, 1, 1.1, 1.2];

export interface Appearance {
  eyeShape: (typeof EYE_SHAPES)[number];
  eyeColor: number;
  marking: (typeof MARKINGS)[number];
  hairStyle: (typeof HAIR_STYLES)[number];
  hairColor: number;
  skin: number;
  /** Index into HEIGHT_SCALES. */
  height: number;
  /** Index into BULK_SCALES. */
  bulk: number;
  complexion: (typeof COMPLEXIONS)[number];
  accessory: (typeof ACCESSORIES)[number];
  wear: Wardrobe;
  /** Null keeps each piece's own colors. */
  clothDye: number | null;
  trimDye: number | null;
}

const look = (hairStyle: Appearance['hairStyle'], hairColor: number): Appearance => ({
  eyeShape: 'round', eyeColor: EYE_COLORS[0], marking: 'none',
  hairStyle, hairColor, skin: SKIN_TONES[1], height: 2, bulk: 2,
  complexion: 'clear', accessory: 'none', wear: CLASS_WARDROBE, clothDye: null, trimDye: null,
});

/** What each class looks like until the player customizes their character. */
export const CLASS_LOOKS: Record<ClassId, Appearance> = {
  katana: look('ponytail', 0x2a1f2d),
  sword: look('shaggy', 0xc9963f),
  twohand: look('shaggy', 0x6b3a22),
  halberd: look('shaggy', 0x33424a),
  mage: look('long', 0xd9d4ee),
  marksman: look('crop', 0x9a4a2c),
};

/** Repairs saved data: any unknown or missing field falls back to the default. */
export function sanitizeAppearance(input: unknown): Appearance {
  const v = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>;
  const d = CLASS_LOOKS.sword;
  const pick = <T>(list: readonly T[], value: unknown, fallback: T): T =>
    list.includes(value as T) ? (value as T) : fallback;
  const index = (list: number[], value: unknown): number =>
    Number.isInteger(value) && (value as number) >= 0 && (value as number) < list.length ? (value as number) : 2;
  const worn = (typeof v.wear === 'object' && v.wear !== null ? v.wear : {}) as Record<string, unknown>;
  const dye = (value: unknown): number | null => (DYES.includes(value as number) ? (value as number) : null);
  return {
    complexion: pick(COMPLEXIONS, v.complexion, d.complexion),
    accessory: pick(ACCESSORIES, v.accessory, d.accessory),
    wear: Object.fromEntries(SLOTS.map((slot) => [slot, pick(choicesFor(slot), worn[slot], 'class')])) as Wardrobe,
    clothDye: dye(v.clothDye),
    trimDye: dye(v.trimDye),
    eyeShape: pick(EYE_SHAPES, v.eyeShape, d.eyeShape),
    eyeColor: pick(EYE_COLORS, v.eyeColor, d.eyeColor),
    marking: pick(MARKINGS, v.marking, d.marking),
    hairStyle: pick(HAIR_STYLES, v.hairStyle, d.hairStyle),
    hairColor: pick(HAIR_COLORS, v.hairColor, d.hairColor),
    skin: pick(SKIN_TONES, v.skin, d.skin),
    height: index(HEIGHT_SCALES, v.height),
    bulk: index(BULK_SCALES, v.bulk),
  };
}
