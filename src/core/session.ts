import { makeLoadout } from './loadout';
import type { ThemeId } from '../textures/backdrops';
import type { Loadout } from './types';

const KEY = 'arena-fighter-wins';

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
} = {
  player: makeLoadout('katana', 'knuckles'),
  opponent: makeLoadout('twohand', 'daggers'),
  wins: loadWins(),
  last: null,
  theme: 'shrine',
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
