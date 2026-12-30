/** Small DOM helpers for the menus. No Phaser, so menus can be tested on their own. */
export type Child = Node | string | number | null | undefined | false | Child[];
type Attrs = Record<string, string | number | boolean | null | undefined | ((e: Event) => void)>;

export function h(tag: string, attrs: Attrs = {}, ...children: Child[]): HTMLElement {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (typeof value === 'function') el.addEventListener(name, value);
    else if (value !== false && value != null) el.setAttribute(name, value === true ? '' : String(value));
  }
  const add = (child: Child): void => {
    if (Array.isArray(child)) child.forEach(add);
    else if (child || child === 0) el.append(child instanceof Node ? child : String(child));
  };
  children.forEach(add);
  return el;
}

export interface ButtonOptions {
  /** Identifies the button across redraws, so keyboard focus stays on it. */
  key: string;
  onClick: () => void;
  sub?: string;
  icon?: Node;
  selected?: boolean;
  disabled?: boolean;
  primary?: boolean;
  cls?: string;
  label?: string;
}

export function button(text: Child, o: ButtonOptions): HTMLElement {
  const cls = ['btn', o.selected && 'sel', o.primary && 'primary', o.cls].filter(Boolean).join(' ');
  return h('button', {
    type: 'button', class: cls, 'data-k': o.key, disabled: o.disabled, click: o.onClick,
    'aria-pressed': o.selected === undefined ? null : String(o.selected), 'aria-label': o.label,
  }, o.icon, h('span', {}, text, o.sub ? h('span', { class: 'sub' }, o.sub) : null));
}

export const panel = (title: string | null, ...body: Child[]): HTMLElement =>
  h('section', { class: 'panel' }, h('div', { class: 'in' }, title ? h('h2', {}, title) : null, body));

export const row = (name: string, value: Child): HTMLElement =>
  h('div', { class: 'row' }, h('span', {}, name), h('span', {}, value));

/** A value with a bar showing how it compares. */
export const stat = (name: string, value: number, share: number): HTMLElement =>
  h('div', { class: 'stat' }, h('span', {}, name), h('b', {}, value), h('i', { style: `--v:${Math.min(1, share)}` }));

/** A character the canvas behind the menu draws inside this element. */
export interface Actor {
  cls: string;
  sub: string;
  look: unknown;
  /** idle breathes, demo also runs, attacks and jumps, still is drawn once. */
  anim: 'idle' | 'demo' | 'still';
  flip?: boolean;
  dim?: boolean;
  /** Hides weapons, for outfit tiles. */
  bare?: boolean;
  /** Only the head, or closer still only the face, drawn large for comparing. */
  portrait?: 'head' | 'face';
  /** Plays a reaction each time `nonce` changes. */
  react?: { kind: 'flinch' | 'stun' | 'tumble'; nonce: number };
  /** Plays these skills each time `nonce` changes. An empty name is a plain attack. */
  perform?: { skills: string[]; nonce: number };
  /** The player's own character, which stays on screen and walks between sections. */
  hero?: boolean;
}

export const actor = (a: Actor, cls = 'stage'): HTMLElement => h('div', { class: cls, 'data-actor': JSON.stringify(a) });
