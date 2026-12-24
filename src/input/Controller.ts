import type { Match } from '../core/Match';
import type { InputFrame } from '../core/types';

/** Anything that can drive a fighter: keyboard, touch, AI, or later a network peer. */
export interface Controller {
  /** Called once per simulation frame. */
  read(match: Match, self: 0 | 1): InputFrame;
  destroy(): void;
}
