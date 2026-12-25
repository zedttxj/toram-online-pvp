import { type Appearance, CLASS_LOOKS, sanitizeAppearance } from './appearance';
import { makeLoadout } from './loadout';
import type { ThemeId } from '../textures/backdrops';
import type { ClassId, Loadout } from './types';

const KEY = 'arena-fighter-wins';
const LOOK_KEY = 'arena-fighter-look';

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
} = {
  player: makeLoadout('katana', 'knuckles'),
  opponent: makeLoadout('twohand', 'daggers'),
  wins: loadWins(),
  last: null,
  theme: 'shrine',
  look: loadLook(),
};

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
