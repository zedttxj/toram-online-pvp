import {
  type Appearance, BULK_SCALES, CLASS_LOOKS, EYE_COLORS, EYE_SHAPES, HAIR_COLORS, HAIR_STYLES, HEIGHT_SCALES,
  MARKINGS, SKIN_TONES,
} from '../../core/appearance';
import { session } from '../../core/session';
import {
  ACCESSORIES, CLASS_WARDROBE, choicesFor, COMPLEXIONS, DYES, SET_IDS, SETS, SLOT_NAMES, SLOTS,
  type Wardrobe, wearSet, wornName,
} from '../../data/cosmetics';
import type { Menu, View } from '../context';
import { actor, button, h, panel } from '../dom';
import { hex } from './common';
import { finishAppearance } from './main';

const TABS = ['Body', 'Face & Hair', 'Outfit', 'Equipment'] as const;
const title = (s: string) => s[0].toUpperCase() + s.slice(1);
const field = (name: string, ...content: Node[]) => h('div', { class: 'field' }, h('span', { class: 'name' }, name), h('div', {}, content));

export function appearance(m: Menu): View {
  const { cls, sub } = session.player;
  const look = m.ui.draft ?? CLASS_LOOKS[cls];
  const set = (patch: Partial<Appearance>) => {
    m.ui.draft = { ...look, ...patch };
    m.redraw();
  };

  const cycle = <T>(id: string, name: string, list: readonly T[], current: T, text: string, pick: (v: T) => void) => {
    const at = list.indexOf(current);
    const go = (d: number) => pick(list[(at + d + list.length) % list.length]);
    return field(name,
      button('‹', { key: `${id}-prev`, label: `Previous ${name}`, onClick: () => go(-1) }),
      h('span', { class: 'value' }, text),
      button('›', { key: `${id}-next`, label: `Next ${name}`, onClick: () => go(1) }));
  };
  const swatch = (key: string, name: string, color: number, current: number | null, pick: () => void) =>
    h('button', {
      type: 'button', class: `swatch${color === current ? ' sel' : ''}`, 'data-k': key, style: `background:${hex(color)}`,
      'aria-label': name, 'aria-pressed': String(color === current), click: pick,
    });
  const swatches = (id: string, name: string, colors: number[], current: number, pick: (c: number) => void) =>
    field(name, ...colors.map((c, i) => swatch(`${id}-${i}`, `${name} ${i + 1}`, c, current, () => pick(c))));
  const size = (id: string, name: string, scales: number[], current: number, pick: (v: number) => void) =>
    field(name, ...scales.map((s, i) => button(`${Math.round(s * 100)}%`, { key: `${id}-${i}`, selected: i === current, onClick: () => pick(i) })));

  const rows = (): Node[] => {
    if (m.ui.lookTab === 'Body') {
      return [
        swatches('skin', 'Skin tone', SKIN_TONES, look.skin, (skin) => set({ skin })),
        cycle('complexion', 'Complexion', COMPLEXIONS, look.complexion, title(look.complexion), (complexion) => set({ complexion })),
        size('height', 'Height', HEIGHT_SCALES, look.height, (height) => set({ height })),
        size('bulk', 'Build', BULK_SCALES, look.bulk, (bulk) => set({ bulk })),
      ];
    }
    if (m.ui.lookTab === 'Face & Hair') {
      return [
        cycle('hair', 'Hairstyle', HAIR_STYLES, look.hairStyle, title(look.hairStyle), (hairStyle) => set({ hairStyle })),
        swatches('haircolor', 'Hair color', HAIR_COLORS, look.hairColor, (hairColor) => set({ hairColor })),
        cycle('eyes', 'Eye shape', EYE_SHAPES, look.eyeShape, title(look.eyeShape), (eyeShape) => set({ eyeShape })),
        swatches('eyecolor', 'Eye color', EYE_COLORS, look.eyeColor, (eyeColor) => set({ eyeColor })),
        cycle('marking', 'Marking', MARKINGS, look.marking, title(look.marking), (marking) => set({ marking })),
      ];
    }
    if (m.ui.lookTab === 'Equipment') {
      return [
        ...SLOTS.map((slot) => cycle(slot, SLOT_NAMES[slot], choicesFor(slot), look.wear[slot], wornName(look.wear[slot]),
          (worn) => set({ wear: { ...look.wear, [slot]: worn } }))),
        cycle('accessory', 'Accessory', ACCESSORIES, look.accessory, title(look.accessory), (accessory) => set({ accessory })),
      ];
    }
    const same = (a: Wardrobe, b: Wardrobe) => SLOTS.every((slot) => a[slot] === b[slot]);
    const choices = [{ name: 'Class default', wear: CLASS_WARDROBE }, ...SET_IDS.map((id) => ({ name: SETS[id].name, wear: wearSet(id) }))];
    const dyes = (id: 'clothDye' | 'trimDye', name: string) => field(name,
      button('Original', { key: `${id}-none`, selected: look[id] === null, onClick: () => set({ [id]: null }) }),
      ...DYES.map((c, i) => swatch(`${id}-${i}`, `${name} ${i + 1}`, c, look[id], () => set({ [id]: c }))));
    return [
      h('div', { class: 'outfits' }, choices.map((choice, i) => h('button', {
        type: 'button', class: `tile${same(look.wear, choice.wear) ? ' sel' : ''}`, 'data-k': `outfit-${i}`,
        'aria-pressed': String(same(look.wear, choice.wear)), click: () => set({ wear: choice.wear }),
      }, actor({ cls, sub: 'none', look: { ...look, wear: choice.wear, height: 2, bulk: 2 }, anim: 'still', bare: true }),
      h('span', {}, choice.name)))),
      dyes('clothDye', 'Cloth dye'),
      dyes('trimDye', 'Trim dye'),
      h('p', { class: 'note' }, 'Pick a set here, then swap single pieces under Equipment.'),
    ];
  };

  const react = (kind: 'flinch' | 'stun' | 'tumble') => button(title(kind), {
    key: kind,
    onClick: () => {
      m.ui.react = { kind, nonce: (m.ui.react?.nonce ?? 0) + 1 };
      m.redraw();
    },
  });

  return {
    title: 'APPEARANCE',
    layout: 'look',
    body: [
      h('div', { class: 'l' }, actor({ cls, sub, look, anim: 'demo', react: m.ui.react }),
        h('div', { class: 'bar' }, react('flinch'), react('stun'), react('tumble'))),
      h('div', { class: 'm' },
        h('div', { class: 'presets' }, TABS.map((tab) => button(tab, {
          key: `look-${tab}`, selected: tab === m.ui.lookTab,
          onClick: () => {
            m.ui.lookTab = tab;
            m.redraw();
          },
        }))),
        // The outfit tiles are see-through, so this tab has no solid panel.
        h('div', { class: 'scroll', 'data-scroll': `look-${m.ui.lookTab}` }, m.ui.lookTab === 'Outfit'
          ? h('div', {}, rows())
          : panel(null, h('p', { class: 'note' }, 'Cosmetic only. Your class, weapon and skills stay the same.'), rows())),
        h('div', { class: 'bar end' },
          button('Use class default', {
            key: 'look-default',
            onClick: () => {
              m.ui.draft = null;
              m.redraw();
            },
          }),
          button('Cancel (Esc)', { key: 'look-cancel', onClick: () => finishAppearance(m, false) }),
          button('Confirm (Enter)', { key: 'done', primary: true, onClick: () => finishAppearance(m, true) }))),
    ],
  };
}
