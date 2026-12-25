import type { InputFrame } from '../core/types';
import type { Controller } from './Controller';

/** Presses nothing: drives the training dummy. */
export class IdleController implements Controller {
  read(): InputFrame {
    return { left: false, right: false, block: false, pressed: [] };
  }
  destroy(): void {}
}
