/**
 * Hair as parts that can be mixed: what a style is made of. Ids and names only; the shapes
 * are in textures/hairArt.ts. Cosmetic throughout; combat never reads it.
 *
 * To add a part: list its id here and draw it in hairArt.ts (the type checker names what's
 * missing). To add a style: give it a combination of parts below.
 */
export const HAIR_LAYERS = ['front', 'side', 'back', 'tail'] as const;
export type HairLayer = (typeof HAIR_LAYERS)[number];

export const LAYER_NAMES: Record<HairLayer, string> = {
  front: 'Bangs / top', side: 'Sides', back: 'Back', tail: 'Tied',
};

export const HAIR_PARTS = {
  front: ['crop', 'spiky', 'long', 'shaggy', 'ponytail', 'hero', 'messy', 'blunt', 'sweep', 'curtain', 'wavy',
    'slick', 'curls', 'coils', 'locs', 'braids', 'cornrows', 'buzz', 'fade'],
  side: ['none', 'locks', 'hime', 'curls', 'locs', 'braids'],
  back: ['none', 'ponytail', 'long', 'shaggy', 'straight', 'flowing', 'wavy', 'bob', 'wolf', 'afro', 'curls', 'locs',
    'braids'],
  tail: ['none', 'high', 'low', 'sidetail', 'twin', 'bun', 'buns', 'braid', 'puffs'],
} as const;

export type HairPart<L extends HairLayer> = (typeof HAIR_PARTS)[L][number];
export type HairSet = { [L in HairLayer]: HairPart<L> };
/** A part chosen by hand, or `style` to follow the style. */
export type HairChoice = { [L in HairLayer]: 'style' | HairPart<L> };

export const STYLE_HAIR: HairChoice = { front: 'style', side: 'style', back: 'style', tail: 'style' };

const hair = (
  front: HairPart<'front'>, side: HairPart<'side'> = 'none', back: HairPart<'back'> = 'none', tail: HairPart<'tail'> = 'none',
): HairSet => ({ front, side, back, tail });

/** The first five are the original styles, drawn exactly as before. */
export const STYLES = {
  shaggy: { name: 'Shaggy', group: 'Short & layered', parts: hair('shaggy', 'none', 'shaggy') },
  ponytail: { name: 'Ponytail', group: 'Tied', parts: hair('ponytail', 'none', 'ponytail') },
  long: { name: 'Long', group: 'Long', parts: hair('long', 'none', 'long') },
  crop: { name: 'Crop', group: 'Short & layered', parts: hair('crop') },
  spiky: { name: 'Spiky', group: 'Short & layered', parts: hair('spiky') },

  hero: { name: 'Hero layers', group: 'Short & layered', parts: hair('hero', 'none', 'wolf') },
  messy: { name: 'Messy medium', group: 'Short & layered', parts: hair('messy', 'locks', 'bob') },
  wolf: { name: 'Wolf cut', group: 'Short & layered', parts: hair('curtain', 'locks', 'wolf') },
  bob: { name: 'Bob', group: 'Short & layered', parts: hair('blunt', 'locks', 'bob') },
  sweep: { name: 'Side-swept', group: 'Short & layered', parts: hair('sweep', 'none', 'bob') },

  straight: { name: 'Long straight', group: 'Long', parts: hair('blunt', 'locks', 'straight') },
  hime: { name: 'Hime cut', group: 'Long', parts: hair('blunt', 'hime', 'straight') },
  flowing: { name: 'Flowing', group: 'Long', parts: hair('sweep', 'locks', 'flowing') },
  waves: { name: 'Long waves', group: 'Long', parts: hair('wavy', 'curls', 'wavy') },
  edgy: { name: 'Edgy sweep', group: 'Short & layered', parts: hair('sweep', 'hime') },

  hightail: { name: 'High ponytail', group: 'Tied', parts: hair('curtain', 'locks', 'none', 'high') },
  lowtail: { name: 'Low tail', group: 'Tied', parts: hair('curtain', 'none', 'none', 'low') },
  sidetail: { name: 'Side tail', group: 'Tied', parts: hair('sweep', 'none', 'none', 'sidetail') },
  twintails: { name: 'Twin tails', group: 'Tied', parts: hair('blunt', 'locks', 'none', 'twin') },
  braided: { name: 'Single braid', group: 'Tied', parts: hair('curtain', 'locks', 'none', 'braid') },
  bun: { name: 'Bun', group: 'Tied', parts: hair('sweep', 'locks', 'none', 'bun') },
  twinbuns: { name: 'Twin buns', group: 'Tied', parts: hair('blunt', 'locks', 'none', 'buns') },

  curly: { name: 'Curly', group: 'Textured', parts: hair('curls', 'curls', 'curls') },
  afro: { name: 'Afro', group: 'Textured', parts: hair('coils', 'none', 'afro') },
  puffs: { name: 'Afro puffs', group: 'Textured', parts: hair('coils', 'none', 'none', 'puffs') },
  locs: { name: 'Locs', group: 'Textured', parts: hair('locs', 'locs', 'locs') },
  boxbraids: { name: 'Box braids', group: 'Textured', parts: hair('braids', 'braids', 'braids') },
  cornrows: { name: 'Cornrows', group: 'Textured', parts: hair('cornrows') },

  buzz: { name: 'Buzz cut', group: 'Shaved', parts: hair('buzz') },
  fade: { name: 'Fade', group: 'Shaved', parts: hair('fade') },
  undercut: { name: 'Undercut', group: 'Shaved', parts: hair('slick', 'none', 'none', 'low') },
} as const satisfies Record<string, { name: string; group: string; parts: HairSet }>;

export type HairStyle = keyof typeof STYLES;
export const HAIR_STYLES = Object.keys(STYLES) as HairStyle[];
export const HAIR_GROUPS = ['Short & layered', 'Long', 'Tied', 'Textured', 'Shaved'] as const;

/** The parts a look actually wears. */
export const hairOf = (style: HairStyle, choice: HairChoice): HairSet => Object.fromEntries(HAIR_LAYERS.map((layer) =>
  [layer, choice[layer] === 'style' ? STYLES[style].parts[layer] : choice[layer]])) as HairSet;

/** A second color: at the ends, as a streak through it, or the hair behind. */
export const HIGHLIGHTS = ['none', 'tips', 'streak', 'inner'] as const;
export type Highlight = (typeof HIGHLIGHTS)[number];
