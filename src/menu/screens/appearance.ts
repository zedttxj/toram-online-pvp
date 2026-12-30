import {
  type Appearance, BULK_SCALES, CLASS_LOOKS, EYE_COLORS, HAIR_COLORS, HEIGHT_SCALES, SKIN_TONES,
} from '../../core/appearance';
import { session } from '../../core/session';
import {
  ACCESSORIES, CLASS_WARDROBE, choicesFor, COMPLEXIONS, DYES, SET_IDS, SETS, SLOT_NAMES, SLOTS,
  type Wardrobe, wearSet, wornName,
} from '../../data/cosmetics';
import {
  BROWS, EXPRESSIONS, EYE_SHAPES, FACE_DIRECTIONS, FACE_SHAPES, IRIS_STYLES, LASHES, MARKINGS, MOUTHS, NOSES,
} from '../../data/face';
import {
  HAIR_GROUPS, HAIR_LAYERS, HAIR_PARTS, HAIR_STYLES, HIGHLIGHTS, LAYER_NAMES, STYLE_HAIR, STYLES,
} from '../../data/hair';
import type { Menu, View } from '../context';
import { actor, button, h, panel } from '../dom';
import { hex } from './common';
import { finishAppearance } from './main';

const TABS = ['Body', 'Hair', 'Face', 'Outfit', 'Equipment'] as const;
/** Tabs made of see-through tiles, so the canvas can draw characters in them. */
const TILED: (typeof TABS)[number][] = ['Hair', 'Face', 'Outfit'];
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

  /** Portraits leave the hat off, so hair and face can be compared. */
  const headOnly = (patch: Partial<Appearance> = {}): Appearance =>
    ({ ...look, ...patch, height: 2, bulk: 2, wear: { ...look.wear, head: 'none' } });
  const head = (kind: 'head' | 'face', patch: Partial<Appearance> = {}) => actor({
    cls, sub: 'none', anim: 'still', bare: true, portrait: kind,
    // Faces are shown under short hair, so long styles don't hide what's being compared.
    look: headOnly(kind === 'face' ? { ...patch, hairStyle: 'crop', hairParts: STYLE_HAIR } : patch),
  });
  /** A tile showing the player's own head with a change applied. */
  const tile = (key: string, name: string, patch: Partial<Appearance>, selected: boolean, close = false) => h('button', {
    type: 'button', class: `tile head${selected ? ' sel' : ''}`, 'data-k': key, 'aria-pressed': String(selected),
    click: () => set(patch),
  }, head(close ? 'face' : 'head', patch),
  h('span', {}, name));
  const solid = (...content: Node[]) => h('div', { class: 'solid' }, content);
  const portrait = () => h('div', { class: 'portrait' }, head('face'));

  const hairRows = (): Node[] => [
    ...HAIR_GROUPS.flatMap((group) => [
      h('h2', { class: 'strip' }, group),
      h('div', { class: 'heads' }, HAIR_STYLES.filter((id) => STYLES[id].group === group).map((id) =>
        // Choosing a style puts its own parts back.
        tile(`hair-${id}`, STYLES[id].name, { hairStyle: id, hairParts: STYLE_HAIR }, look.hairStyle === id))),
    ]),
    h('h2', { class: 'strip' }, 'Mix the parts'),
    solid(
      ...HAIR_LAYERS.map((layer) => cycle(`part-${layer}`, LAYER_NAMES[layer], ['style', ...HAIR_PARTS[layer]] as const,
        look.hairParts[layer], look.hairParts[layer] === 'style' ? 'From style' : title(look.hairParts[layer]),
        (part) => set({ hairParts: { ...look.hairParts, [layer]: part } }))),
      swatches('haircolor', 'Hair color', HAIR_COLORS, look.hairColor, (hairColor) => set({ hairColor })),
      cycle('highlight', 'Highlights', HIGHLIGHTS, look.highlight, title(look.highlight), (highlight) => set({ highlight })),
      swatches('highlightcolor', 'Second color', HAIR_COLORS, look.highlightColor, (highlightColor) => set({ highlightColor })),
    ),
  ];

  const faceRows = (): Node[] => [
    portrait(),
    h('h2', { class: 'strip' }, 'Art directions to compare'),
    h('div', { class: 'heads' }, FACE_DIRECTIONS.map(({ id, name, face }) => tile(`face-${id}`, name, face,
      (Object.keys(face) as (keyof typeof face)[]).every((k) => look[k] === face[k]), true))),
    h('h2', { class: 'strip' }, 'Expression'),
    solid(h('div', { class: 'bar' }, EXPRESSIONS.map((e) => button(e.stylized ? `${e.name} *` : e.name, {
      key: `expr-${e.name}`, selected: look.brows === e.brows && look.mouth === e.mouth,
      onClick: () => set({ brows: e.brows, mouth: e.mouth }),
    }))), h('p', { class: 'note' }, '* stylized. A look, not a mood: it stays the same in a fight.')),
    h('h2', { class: 'strip' }, 'Features'),
    solid(
      cycle('faceshape', 'Face shape', FACE_SHAPES, look.faceShape, title(look.faceShape), (faceShape) => set({ faceShape })),
      cycle('nose', 'Nose', NOSES, look.nose, title(look.nose), (nose) => set({ nose })),
      cycle('eyes', 'Eye shape', EYE_SHAPES, look.eyeShape, title(look.eyeShape), (eyeShape) => set({ eyeShape })),
      cycle('iris', 'Iris', IRIS_STYLES, look.irisStyle, title(look.irisStyle), (irisStyle) => set({ irisStyle })),
      cycle('lashes', 'Lashes', LASHES, look.lashes, title(look.lashes), (lashes) => set({ lashes })),
      cycle('brows', 'Eyebrows', BROWS, look.brows, title(look.brows), (brows) => set({ brows })),
      cycle('mouth', 'Mouth', MOUTHS, look.mouth, title(look.mouth), (mouth) => set({ mouth })),
      swatches('eyecolor', 'Eye color', EYE_COLORS, look.eyeColor, (eyeColor) => set({ eyeColor })),
      cycle('marking', 'Marking', MARKINGS, look.marking, title(look.marking), (marking) => set({ marking })),
    ),
  ];

  const rows = (): Node[] => {
    if (m.ui.lookTab === 'Body') {
      return [
        swatches('skin', 'Skin tone', SKIN_TONES, look.skin, (skin) => set({ skin })),
        cycle('complexion', 'Complexion', COMPLEXIONS, look.complexion, title(look.complexion), (complexion) => set({ complexion })),
        size('height', 'Height', HEIGHT_SCALES, look.height, (height) => set({ height })),
        size('bulk', 'Build', BULK_SCALES, look.bulk, (bulk) => set({ bulk })),
      ];
    }
    if (m.ui.lookTab === 'Hair') return hairRows();
    if (m.ui.lookTab === 'Face') return faceRows();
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
    title: 'Appearance',
    layout: 'look',
    body: [
      h('div', { class: 'l' }, actor({ cls, sub, look, anim: 'demo', react: m.ui.react, hero: true }),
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
        h('div', { class: 'scroll', 'data-scroll': `look-${m.ui.lookTab}` }, TILED.includes(m.ui.lookTab)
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
