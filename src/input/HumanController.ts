import * as Phaser from 'phaser';
import type { Action, InputFrame } from '../core/types';
import type { Controller } from './Controller';

export type Control = Action | 'left' | 'right' | 'block';
export type Bindings = Record<string, Control>;

/** KeyboardEvent.code values. Escape is deliberately never bound. */
export const P1_BINDINGS: Bindings = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyW: 'jump', ArrowUp: 'jump',
  KeyJ: 'combo1', KeyK: 'combo2', KeyL: 'sub', KeyU: 'skill', KeyI: 'special', KeyB: 'block',
  ShiftLeft: 'dodge', ShiftRight: 'dodge', Tab: 'toggleChain',
};

export class HumanController implements Controller {
  private held = new Map<string, Control>();
  private pressed: Action[] = [];
  private readonly scene: Phaser.Scene;

  constructor(scene: Phaser.Scene, private readonly bindings: Bindings = P1_BINDINGS) {
    this.scene = scene;
    const kb = scene.input.keyboard!;
    kb.addCapture('TAB,SPACE,UP,DOWN,LEFT,RIGHT');
    kb.on('keydown', this.onDown, this);
    kb.on('keyup', this.onUp, this);
    scene.game.events.on(Phaser.Core.Events.BLUR, this.releaseAll, this);
  }

  /** Also used by the on-screen buttons (source = a unique button id). */
  press(source: string, control: Control): void {
    if (this.held.has(source)) return;
    this.held.set(source, control);
    if (control !== 'left' && control !== 'right' && control !== 'block') this.pressed.push(control);
  }
  release(source: string): void {
    this.held.delete(source);
  }

  read(): InputFrame {
    const held = new Set(this.held.values());
    const frame = { left: held.has('left'), right: held.has('right'), block: held.has('block'), pressed: this.pressed };
    this.pressed = [];
    return frame;
  }

  destroy(): void {
    const kb = this.scene.input.keyboard;
    kb?.off('keydown', this.onDown, this);
    kb?.off('keyup', this.onUp, this);
    this.scene.game.events.off(Phaser.Core.Events.BLUR, this.releaseAll, this);
  }

  private onDown(e: KeyboardEvent): void {
    const control = this.bindings[e.code];
    if (control && !e.repeat) this.press(e.code, control);
  }
  private onUp(e: KeyboardEvent): void {
    this.release(e.code);
  }
  private releaseAll(): void {
    this.held.clear();
  }
}
