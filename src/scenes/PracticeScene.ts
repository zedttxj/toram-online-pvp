import { WIDTH } from '../config';
import { Match } from '../core/Match';
import { session } from '../core/session';
import type { DummyConfig, GameEvent } from '../core/types';
import type { Controller } from '../input/Controller';
import { IdleController } from '../input/IdleController';
import { button, FONT } from '../ui/widgets';
import { BattleScene } from './BattleScene';

/** Later training options (finite health, blocking and so on) start here. */
const DUMMY: DummyConfig = { infiniteHealth: true };
/** Just outside auto-attack reach, so nothing happens until the player acts. */
const PLAYER_X = 420;
const DUMMY_X = 570;

/** A normal battle's combat against a dummy: no timer, no result. */
export class PracticeScene extends BattleScene {
  private numbers = 0;

  constructor() {
    super('Practice');
  }

  create(): void {
    super.create();
    this.numbers = 0;
    // The "AI opponent" picked on the loadout screen is what the dummy looks like.
    const ui = this.add.container(0, 0).setDepth(62);
    button(this, ui, WIDTH / 2, 94, 116, 34, 'Reset (Bksp)', () => this.reset(), { fontSize: 13 });
    button(this, ui, WIDTH / 2, 134, 116, 34, 'Exit (Esc)', () => this.leave(), { fontSize: 13 });
    const kb = this.input.keyboard!;
    kb.on('keydown-BACKSPACE', (e: KeyboardEvent) => {
      e.preventDefault();
      this.reset();
    });
    kb.on('keydown-ESC', () => this.leave());
  }

  protected createMatch(): Match {
    const match = new Match(session.player, session.opponent, Date.now(), { competitive: false, dummy: DUMMY });
    match.fighters[0].x = PLAYER_X;
    match.fighters[1].x = DUMMY_X;
    return match;
  }

  protected createOpponent(): Controller {
    return new IdleController();
  }

  protected onEvent(e: GameEvent): void {
    if (e.type === 'hit') this.showDamage(e.x, e.y, e.amount, e.heavy);
    // Poison ticks have no hit event, only their callout.
    if (e.type === 'tag' && e.amount !== undefined) this.showDamage(e.x, e.y + 75, e.amount, false);
  }

  private showDamage(x: number, y: number, amount: number, heavy: boolean): void {
    // Fan successive numbers out, so every hit of a flurry can be read.
    const slot = this.numbers++ % 6;
    const text = this.add.text(x - 45 + slot * 18, y - 20 - (slot % 3) * 18, String(amount), {
      fontFamily: FONT, fontSize: heavy ? '30px' : '22px', fontStyle: 'bold', color: heavy ? '#ffb347' : '#ffffff',
      stroke: '#000000', strokeThickness: 5,
    }).setOrigin(0.5).setDepth(45);
    this.tweens.add({
      targets: text, y: text.y - 46, alpha: 0, duration: 900, ease: 'Cubic.easeIn', onComplete: () => text.destroy(),
    });
  }

  /** Restarting rebuilds the match, so positions, resources and effects all clear. */
  private reset(): void {
    this.scene.restart();
  }

  private leave(): void {
    this.scene.start('Loadout');
  }
}
