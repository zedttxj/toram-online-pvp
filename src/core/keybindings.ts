import { HOTBAR_SIZE } from './loadout';
import type { Action, SlotAction } from './types';

/**
 * Which physical key (KeyboardEvent.code) drives each control. Hotbar keys are
 * the player's choice; everything else is fixed. Combat logic only sees actions.
 */
export type Control = Action | 'left' | 'right' | 'block';
export type Bindings = Record<string, Control>;
/** One key per slot: index 0 is `slot0`. */
export type HotbarKeys = readonly string[];

export const FIXED_BINDINGS: Readonly<Bindings> = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyW: 'jump', ArrowUp: 'jump',
  KeyL: 'sub', KeyU: 'skill', KeyI: 'special', KeyB: 'block', KeyV: 'auto', KeyG: 'toggleAuto',
  ShiftLeft: 'dodge', ShiftRight: 'dodge', Tab: 'toggleChain',
};

export const DEFAULT_HOTBAR_KEYS: HotbarKeys = [
  'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0',
];

const PUNCTUATION: Record<string, string> = {
  Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\',
  Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Space: 'Space',
};
const NUMPAD: Record<string, string> = {
  NumpadAdd: '+', NumpadSubtract: '-', NumpadMultiply: '*', NumpadDivide: '/', NumpadDecimal: '.',
};

/** Short name for a key, using US-layout positions. */
export function keyLabel(code: string): string {
  const match = /^(?:Key([A-Z])|Digit(\d)|Numpad(\d))$/.exec(code);
  if (match) return match[1] ?? match[2] ?? `Num ${match[3]}`;
  if (code in NUMPAD) return `Num ${NUMPAD[code]}`;
  return PUNCTUATION[code] ?? code;
}

/** Letters, digits, numpad, punctuation and Space. Excludes Escape, Enter and browser keys. */
const isAssignable = (code: unknown): code is string =>
  typeof code === 'string' &&
  (/^(Key[A-Z]|Digit\d|Numpad\d)$/.test(code) || Object.hasOwn(PUNCTUATION, code) || Object.hasOwn(NUMPAD, code));

const CONTROL_NAMES: Partial<Record<Control, string>> = {
  left: 'Move left', right: 'Move right', jump: 'Jump', sub: 'Sub-weapon', skill: 'Skill (U)',
  special: 'Special (I)', block: 'Block', dodge: 'Dodge', toggleChain: 'Chain ON/OFF', auto: 'Attack', toggleAuto: 'Auto attack ON/OFF',
};

/** Why `code` can't go on `slot`, or null if it can. */
export function keyConflict(keys: HotbarKeys, slot: number, code: string): string | null {
  const fixed = Object.hasOwn(FIXED_BINDINGS, code) ? FIXED_BINDINGS[code] : null;
  if (fixed) return `${keyLabel(code)} is already used by ${CONTROL_NAMES[fixed]}.`;
  if (!isAssignable(code)) return `${keyLabel(code)} can't be used for a hotbar slot.`;
  const other = keys.indexOf(code);
  if (other >= 0 && other !== slot) return `${keyLabel(code)} is already used by Slot ${other + 1}.`;
  return null;
}

/**
 * Turns saved data into a valid set of keys. A missing or unusable entry gets
 * its default; if that default is taken, the whole hotbar returns to defaults.
 */
export function sanitizeHotbarKeys(saved: unknown): HotbarKeys {
  const list: unknown[] = Array.isArray(saved) ? saved : [];
  const keys: (string | null)[] = Array(HOTBAR_SIZE).fill(null);
  keys.forEach((_, i) => {
    const code = list[i];
    if (isAssignable(code) && !Object.hasOwn(FIXED_BINDINGS, code) && !keys.includes(code)) keys[i] = code;
  });
  for (let i = 0; i < HOTBAR_SIZE; i++) {
    if (keys[i]) continue;
    if (keys.includes(DEFAULT_HOTBAR_KEYS[i])) return [...DEFAULT_HOTBAR_KEYS];
    keys[i] = DEFAULT_HOTBAR_KEYS[i];
  }
  return keys as string[];
}

export function bindingsFor(keys: HotbarKeys): Bindings {
  const slots = keys.map((code, i): [string, SlotAction] => [code, `slot${i}`]);
  return { ...Object.fromEntries(slots), ...FIXED_BINDINGS };
}
