import type { Appearance } from '../core/appearance';
import type { Actor } from './dom';

export type Screen = 'hub' | 'character' | 'equipment' | 'skills' | 'combos' | 'battle' | 'appearance' | 'settings' | 'result';

export interface Dialog {
  text: string;
  confirm: string;
  run: () => void;
}

/** What only the menus need to remember. Game choices live in the session. */
export interface UiState {
  skillsTab: 'list' | 'hotbar';
  skill: string | null;
  combo: number;
  slot: number;
  /** What's being tried on. Nothing is saved until confirmed; null means the class default. */
  draft: Appearance | null;
  lookTab: 'Body' | 'Hair' | 'Face' | 'Outfit' | 'Equipment';
  react: Actor['react'];
  /** What the hero was last asked to show. */
  perform: Actor['perform'];
  /** The key slot or action waiting for a key press. */
  waiting: number | 'toggleAuto' | null;
  message: string;
  dialog: Dialog | null;
}

export interface Menu {
  readonly ui: UiState;
  go(screen: Screen): void;
  back(): void;
  redraw(): void;
  /** The hero acts these skills out; '' is a plain attack. */
  perform(...skills: string[]): void;
  fight(mode: 'Battle' | 'Practice'): void;
  confirm(text: string, confirm: string, run: () => void): void;
}

export interface View {
  title: string;
  /** Extra class on the screen, for its layout. */
  layout: string;
  body: (Node | null)[];
}
