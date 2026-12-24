import * as Phaser from 'phaser';
import { WIDTH } from '../config';
import { session } from '../core/session';
import { button } from '../ui/widgets';

export class ResultScene extends Phaser.Scene {
  constructor() {
    super('Result');
  }
  create(): void {
    this.add.image(0, 0, 'bg').setOrigin(0).setAlpha(0.4);
    const r = session.last!;
    const title = r.winner === 0 ? 'VICTORY' : r.winner === 1 ? 'GAME OVER' : 'DRAW';
    const style = { fontFamily: 'monospace', color: '#ffffff', align: 'center' };
    this.add.text(WIDTH / 2, 200, title, { ...style, fontSize: '64px' }).setOrigin(0.5);
    this.add.text(WIDTH / 2, 340, [
      `Damage    You ${Math.round(r.damage[0])}   AI ${Math.round(r.damage[1])}`,
      `Deflects  You ${r.deflects[0]}   AI ${r.deflects[1]}`,
      `Wins      You ${session.wins[0]}   AI ${session.wins[1]}`,
    ], { ...style, fontSize: '22px' }).setOrigin(0.5);

    // Short lockout so held attack keys don't skip this screen.
    this.time.delayedCall(600, () => {
      const restart = () => this.scene.start('Battle');
      const ui = this.add.container(0, 0);
      button(this, ui, WIDTH / 2 - 160, 520, 280, 60, 'REMATCH (Enter/R)', restart, { selected: true });
      button(this, ui, WIDTH / 2 + 160, 520, 280, 60, 'LOADOUT (M)', () => this.scene.start('Loadout'));
      const kb = this.input.keyboard!;
      kb.once('keydown-ENTER', restart);
      kb.once('keydown-R', restart);
      kb.once('keydown-M', () => this.scene.start('Loadout'));
    });
  }
}
