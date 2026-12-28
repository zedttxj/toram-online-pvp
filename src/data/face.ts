/** Face options: ids and names only. The art is in textures/faceArt.ts. Cosmetic throughout. */
export const EYE_SHAPES = ['round', 'sharp', 'narrow', 'gentle', 'wide', 'upturned', 'sleepy', 'closed'] as const;
export const IRIS_STYLES = ['standard', 'large', 'small', 'sparkle'] as const;
export const LASHES = ['none', 'soft', 'long'] as const;
export const FACE_SHAPES = ['standard', 'soft', 'sharp', 'square', 'youthful'] as const;
export const NOSES = ['standard', 'small', 'button', 'strong'] as const;
export const BROWS = ['none', 'soft', 'straight', 'arched', 'angled', 'worried', 'thick'] as const;
export const MOUTHS = ['standard', 'smile', 'grin', 'flat', 'frown', 'open', 'smirk', 'tongue', 'cat'] as const;
export const MARKINGS = ['none', 'slash', 'stripes', 'fang', 'brow', 'cheekscar', 'eyescar', 'bandage', 'tattoo'] as const;

export type EyeShape = (typeof EYE_SHAPES)[number];
export type IrisStyle = (typeof IRIS_STYLES)[number];
export type Lashes = (typeof LASHES)[number];
export type FaceShape = (typeof FACE_SHAPES)[number];
export type Nose = (typeof NOSES)[number];
export type Brows = (typeof BROWS)[number];
export type Mouth = (typeof MOUTHS)[number];
export type Marking = (typeof MARKINGS)[number];

/** A brows and mouth pair. A still face: nothing changes it during a fight. */
export const EXPRESSIONS: { name: string; brows: Brows; mouth: Mouth; stylized?: boolean }[] = [
  { name: 'Neutral', brows: 'none', mouth: 'standard' },
  { name: 'Happy', brows: 'soft', mouth: 'smile' },
  { name: 'Confident', brows: 'straight', mouth: 'grin' },
  { name: 'Determined', brows: 'angled', mouth: 'flat' },
  { name: 'Angry', brows: 'angled', mouth: 'frown' },
  { name: 'Sad', brows: 'worried', mouth: 'frown' },
  { name: 'Surprised', brows: 'arched', mouth: 'open' },
  { name: 'Smirk', brows: 'arched', mouth: 'smirk' },
  { name: 'Playful', brows: 'arched', mouth: 'tongue', stylized: true },
  { name: 'Cat smile', brows: 'soft', mouth: 'cat', stylized: true },
];

export interface FaceFeatures {
  faceShape: FaceShape;
  nose: Nose;
  eyeShape: EyeShape;
  irisStyle: IrisStyle;
  lashes: Lashes;
  brows: Brows;
  mouth: Mouth;
}

/** Whole-face directions to compare. `Current` is the game's face today and stays the default. */
export const FACE_DIRECTIONS: { id: string; name: string; face: FaceFeatures }[] = [
  { id: 'current', name: 'Current', face: { faceShape: 'standard', nose: 'standard', eyeShape: 'round', irisStyle: 'standard', lashes: 'none', brows: 'none', mouth: 'standard' } },
  { id: 'heroic', name: 'A: Heroic', face: { faceShape: 'sharp', nose: 'strong', eyeShape: 'upturned', irisStyle: 'small', lashes: 'none', brows: 'angled', mouth: 'flat' } },
  { id: 'soft', name: 'B: Soft', face: { faceShape: 'soft', nose: 'button', eyeShape: 'round', irisStyle: 'sparkle', lashes: 'long', brows: 'arched', mouth: 'smile' } },
  { id: 'youthful', name: 'C: Bright', face: { faceShape: 'youthful', nose: 'small', eyeShape: 'wide', irisStyle: 'large', lashes: 'soft', brows: 'soft', mouth: 'grin' } },
];
