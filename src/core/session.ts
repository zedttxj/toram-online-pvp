import { AURA_LEVELS, type AuraLevel } from '../data/auras';
import { type Appearance, CLASS_LOOKS, sanitizeAppearance } from './appearance';
import { type KeyConfig, sanitizeKeys } from './keybindings';
import { makeLoadout } from './loadout';
import type { ThemeId } from '../textures/backdrops';
import type { ClassId, Loadout } from './types';

const KEY = 'arena-fighter-wins';
const LOOK_KEY = 'arena-fighter-look';
const KEYS_KEY = 'arena-fighter-keys';
const BARS_KEY = 'arena-fighter-hotbars';
const AUTO_KEY = 'arena-fighter-auto';
const CALM_KEY = 'arena-fighter-calm';
const AURA_KEY = 'arena-fighter-aura';

/** Full unless the player has lowered it. */
function loadAura(): AuraLevel {
  try {
    const saved = localStorage.getItem(AURA_KEY) as AuraLevel;
    return AURA_LEVELS.includes(saved) ? saved : 'full';
  } catch {
    return 'full';
  }
}

/** Off unless the player has turned it on. */
function loadAutoAttack(): boolean {
  try {
    return localStorage.getItem(AUTO_KEY) === 'on';
  } catch {
    return false;
  }
}

function loadHotbars(): Loadout['hotbars'] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(BARS_KEY) ?? '{}');
    return Object.fromEntries(Object.entries(raw ?? {}).filter(([, bar]) => Array.isArray(bar)));
  } catch {
    return {};
  }
}

/** Saved as { hotbars: [keys], toggleAuto } so more hotbars can be added later. */
function loadKeys(): KeyConfig {
  try {
    return sanitizeKeys(JSON.parse(localStorage.getItem(KEYS_KEY) ?? 'null'));
  } catch {
    return sanitizeKeys(null);
  }
}

function loadLook(): Appearance | null {
  try {
    const raw = localStorage.getItem(LOOK_KEY);
    return raw ? sanitizeAppearance(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function loadWins(): [number, number] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[0,0]');
    return [Number(v[0]) || 0, Number(v[1]) || 0];
  } catch {
    return [0, 0];
  }
}

export interface MatchSummary {
  winner: 0 | 1 | 'draw';
  damage: [number, number];
  deflects: [number, number];
}

export const session: {
  player: Loadout;
  opponent: Loadout;
  wins: [number, number];
  last: MatchSummary | null;
  theme: ThemeId;
  /** Null until customized, so each class keeps its own default look. */
  look: Appearance | null;
  keys: KeyConfig;
  autoAttack: boolean;
  aura: AuraLevel;
} = {
  player: { ...makeLoadout('katana', 'daggers'), hotbars: loadHotbars() },
  opponent: makeLoadout('twohand', 'none'),
  wins: loadWins(),
  last: null,
  theme: 'shrine',
  look: loadLook(),
  keys: loadKeys(),
  autoAttack: loadAutoAttack(),
  aura: loadAura(),
};

export function saveAura(level: AuraLevel): void {
  session.aura = level;
  try {
    localStorage.setItem(AURA_KEY, level);
  } catch {
    /* storage unavailable: the choice lasts for this tab only */
  }
}

/** The saved aura setting, unless `?aura=` in the address bar overrides it. */
export function auraLevel(): AuraLevel {
  const asked = new URLSearchParams(window.location.search).get('aura') as AuraLevel;
  return AURA_LEVELS.includes(asked) ? asked : session.aura;
}

export function recordResult(result: MatchSummary): void {
  session.last = result;
  if (result.winner !== 'draw') session.wins[result.winner]++;
  try {
    localStorage.setItem(KEY, JSON.stringify(session.wins));
  } catch {
    /* storage unavailable: wins last for this tab only */
  }
}

/** Side 0 is the player. The AI always wears its class default. */
export const lookFor = (side: number, cls: ClassId): Appearance =>
  (side === 0 ? session.look : null) ?? CLASS_LOOKS[cls];

export function saveLook(look: Appearance | null): void {
  session.look = look;
  try {
    if (look) localStorage.setItem(LOOK_KEY, JSON.stringify(look));
    else localStorage.removeItem(LOOK_KEY);
  } catch {
    /* storage unavailable: the look lasts for this tab only */
  }
}

export function saveKeys(keys: KeyConfig): void {
  const saved = { hotbars: [keys.hotbar], toggleAuto: keys.toggleAuto };
  session.keys = sanitizeKeys(saved);
  try {
    localStorage.setItem(KEYS_KEY, JSON.stringify({ hotbars: [session.keys.hotbar], toggleAuto: session.keys.toggleAuto }));
  } catch {
    /* storage unavailable: the keys last for this tab only */
  }
}

/** Keeps the player's loadout, and saves its hotbar layouts for next time. */
export function savePlayerHotbars(player: Loadout): void {
  session.player = player;
  try {
    localStorage.setItem(BARS_KEY, JSON.stringify(player.hotbars ?? {}));
  } catch {
    /* storage unavailable: the layout lasts for this tab only */
  }
}

export function saveAutoAttack(on: boolean): void {
  session.autoAttack = on;
  try {
    localStorage.setItem(AUTO_KEY, on ? 'on' : 'off');
  } catch {
    /* storage unavailable: the choice lasts for this tab only */
  }
}

/** Calm motion: no walking, camera drift or panel animation. Follows the system setting until chosen. */
export function motionCalm(): boolean {
  if (calm === undefined) {
    try {
      const saved = localStorage.getItem(CALM_KEY);
      calm = saved === null ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : saved === '1';
    } catch {
      calm = false;
    }
  }
  return calm;
}
let calm: boolean | undefined;

export function saveMotionCalm(value: boolean): void {
  calm = value;
  try {
    localStorage.setItem(CALM_KEY, value ? '1' : '0');
  } catch {
    // Storage can be blocked; the choice then lasts until reload.
  }
}
