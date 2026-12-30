/**
 * What can be worn: ids and names only, so saved looks and menus need no drawing code.
 * Cosmetic throughout; combat never reads it.
 *
 * To add a set: list it in SETS with the slots it fills, then add its art to
 * render/body/outfits.ts. The type checker names anything missing. Menus pick it up.
 */
export const SLOTS = ['head', 'chest', 'gloves', 'legs', 'boots', 'back'] as const;
export type Slot = (typeof SLOTS)[number];

export const SLOT_NAMES: Record<Slot, string> = {
  head: 'Headwear', chest: 'Chest', gloves: 'Gloves', legs: 'Legwear', boots: 'Boots', back: 'Cape',
};

export const SET_IDS = [
  'katana', 'sword', 'twohand', 'halberd', 'mage', 'marksman', 'bowgun', 'knuckle', 'traveler', 'shinobi', 'paladin',
] as const;
export type SetId = (typeof SET_IDS)[number];

export const SETS: Record<SetId, { name: string; slots: readonly Slot[] }> = {
  katana: { name: 'Ronin', slots: ['head', 'chest', 'gloves', 'legs', 'boots', 'back'] },
  sword: { name: 'Vanguard', slots: ['chest', 'gloves', 'legs', 'boots', 'back'] },
  twohand: { name: 'Berserker', slots: ['head', 'chest', 'gloves', 'legs', 'boots', 'back'] },
  halberd: { name: 'Lancer', slots: ['head', 'chest', 'gloves', 'legs', 'boots', 'back'] },
  mage: { name: 'Arcanist', slots: ['head', 'chest', 'legs', 'boots'] },
  marksman: { name: 'Ranger', slots: ['head', 'chest', 'gloves', 'legs', 'boots'] },
  bowgun: { name: 'Quickshot', slots: ['head', 'chest', 'gloves', 'legs', 'boots'] },
  knuckle: { name: 'Brawler', slots: ['chest', 'gloves', 'legs', 'boots'] },
  traveler: { name: 'Traveler', slots: ['head', 'chest', 'gloves', 'legs', 'boots', 'back'] },
  shinobi: { name: 'Shinobi', slots: ['head', 'chest', 'gloves', 'legs', 'boots'] },
  paladin: { name: 'Paladin', slots: ['head', 'chest', 'gloves', 'legs', 'boots', 'back'] },
};

/** `class` follows the combat class; `none` leaves the slot empty. */
export type Worn = 'class' | 'none' | SetId;
export type Wardrobe = Record<Slot, Worn>;

/** Slots that can be left empty. The body always has a top, legwear and boots. */
const OPTIONAL: readonly Slot[] = ['head', 'gloves', 'back'];

export const choicesFor = (slot: Slot): Worn[] => [
  'class', ...(OPTIONAL.includes(slot) ? (['none'] as const) : []), ...SET_IDS.filter((id) => SETS[id].slots.includes(slot)),
];

export const wornName = (worn: Worn): string =>
  worn === 'class' ? 'Class default' : worn === 'none' ? 'None' : SETS[worn].name;

export const CLASS_WARDROBE: Wardrobe = {
  head: 'class', chest: 'class', gloves: 'class', legs: 'class', boots: 'class', back: 'class',
};

/** A whole set at once. Optional slots the set lacks are emptied, so it looks as designed. */
export const wearSet = (id: SetId): Wardrobe => Object.fromEntries(SLOTS.map((slot) =>
  [slot, SETS[id].slots.includes(slot) ? id : 'none'])) as Wardrobe;

export const ACCESSORIES = ['none', 'glasses', 'eyepatch', 'earring', 'scarf', 'hairpin', 'ribbon'] as const;
export const COMPLEXIONS = ['clear', 'freckles', 'blush', 'mole'] as const;

/** Dyes that override an outfit's own colors. */
export const DYES = [0xb8364f, 0x2f6fd0, 0x2f8f63, 0x7444c4, 0xc4761f, 0xd9c46a, 0x33334a, 0xe8e4dc];
