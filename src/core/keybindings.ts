import { HOTBAR_SIZE } from './loadout';
import type { Action, SlotAction } from './types';

/**
 * Which physical key (KeyboardEvent.code) drives each control. Hotbar keys and
 * Toggle Auto Attack are the player's choice; everything else is fixed. Combat
 * logic only sees actions. `sub` has no key: only the AI presses it.
 */
export type Control = Action | 'left' | 'right' | 'block';
export type Bindings = Record<string, Control>;
/** One key per slot: index 0 is `slot0`. */
export type HotbarKeys = readonly string[];
/** Everything the player can rebind. */
export interface KeyConfig {
  readonly hotbar: HotbarKeys;
  readonly toggleAuto: string;
}
/** A hotbar slot index, or the Toggle Auto Attack action. */
export type KeyTarget = number | 'toggleAuto';

export const FIXED_BINDINGS: Readonly<Bindings> = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyW: 'jump', ArrowUp: 'jump',
  KeyU: 'skill', KeyI: 'special', KeyB: 'block', KeyV: 'auto',
  ShiftLeft: 'dodge', ShiftRight: 'dodge', Tab: 'toggleChain',
};

export const DEFAULT_HOTBAR_KEYS: HotbarKeys = [
  'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0',
];
export const DEFAULT_KEYS: KeyConfig = { hotbar: DEFAULT_HOTBAR_KEYS, toggleAuto: 'KeyG' };

const PUNCTUATION: Record<string, string> = {
  Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\',
  Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Space: 'Space',
};
const NUMPAD: Record<string, string> = {
  NumpadAdd: '+', NumpadSubtract: '-', NumpadMultiply: '*', NumpadDivide: '/', NumpadDecimal: '.',
};

const NAMED: Record<string, string> = {
  ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ShiftLeft: 'Shift', ShiftRight: 'Shift',
};

/** Short name for a key, using US-layout positions. */
export function keyLabel(code: string): string {
  const match = /^(?:Key([A-Z])|Digit(\d)|Numpad(\d))$/.exec(code);
  if (match) return match[1] ?? match[2] ?? `Num ${match[3]}`;
  if (code in NUMPAD) return `Num ${NUMPAD[code]}`;
  return PUNCTUATION[code] ?? NAMED[code] ?? code;
}

/** Letters, digits, numpad, punctuation and Space. Excludes Escape, Enter and browser keys. */
const isAssignable = (code: unknown): code is string =>
  typeof code === 'string' &&
  (/^(Key[A-Z]|Digit\d|Numpad\d)$/.test(code) || Object.hasOwn(PUNCTUATION, code) || Object.hasOwn(NUMPAD, code));

export const CONTROL_NAMES: Partial<Record<Control, string>> = {
  left: 'Move left', right: 'Move right', jump: 'Jump', skill: 'Skill (U)',
  special: 'Special (I)', block: 'Block', dodge: 'Dodge', toggleChain: 'Chain ON/OFF', auto: 'Attack', toggleAuto: 'Auto attack ON/OFF',
};

/** Why `code` can't go on `target`, or null if it can. */
export function keyConflict(keys: KeyConfig, target: KeyTarget, code: string): string | null {
  const fixed = Object.hasOwn(FIXED_BINDINGS, code) ? FIXED_BINDINGS[code] : null;
  if (fixed) return `${keyLabel(code)} is already used by ${CONTROL_NAMES[fixed]}.`;
  if (!isAssignable(code)) return `${keyLabel(code)} can't be assigned.`;
  const slot = keys.hotbar.indexOf(code);
  if (slot >= 0 && slot !== target) return `${keyLabel(code)} is already used by Slot ${slot + 1}.`;
  if (keys.toggleAuto === code && target !== 'toggleAuto') {
    return `${keyLabel(code)} is already used by ${CONTROL_NAMES.toggleAuto}.`;
  }
  return null;
}

/**
 * Turns saved data ({ hotbars: [keys], toggleAuto }) into a valid set of keys.
 * A missing or unusable entry gets its default; if a slot's default is taken,
 * every key returns to its default.
 */
export function sanitizeKeys(saved: unknown): KeyConfig {
  const data = (saved ?? {}) as { hotbars?: unknown[]; toggleAuto?: unknown };
  const usable = (code: unknown): code is string => isAssignable(code) && !Object.hasOwn(FIXED_BINDINGS, code);
  const toggleAuto = usable(data.toggleAuto) ? data.toggleAuto : DEFAULT_KEYS.toggleAuto;
  const first = data.hotbars?.[0];
  const list: unknown[] = Array.isArray(first) ? first : [];
  const hotbar: (string | null)[] = Array(HOTBAR_SIZE).fill(null);
  const taken = (code: string) => code === toggleAuto || hotbar.includes(code);
  hotbar.forEach((_, i) => {
    const code = list[i];
    if (usable(code) && !taken(code)) hotbar[i] = code;
  });
  for (let i = 0; i < HOTBAR_SIZE; i++) {
    if (hotbar[i]) continue;
    if (taken(DEFAULT_HOTBAR_KEYS[i])) return DEFAULT_KEYS;
    hotbar[i] = DEFAULT_HOTBAR_KEYS[i];
  }
  return { hotbar: hotbar as string[], toggleAuto };
}

export function bindingsFor(keys: KeyConfig): Bindings {
  const slots = keys.hotbar.map((code, i): [string, SlotAction] => [code, `slot${i}`]);
  return { ...Object.fromEntries(slots), [keys.toggleAuto]: 'toggleAuto', ...FIXED_BINDINGS };
}
