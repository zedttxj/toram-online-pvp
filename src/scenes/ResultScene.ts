import * as Phaser from 'phaser';
import { WIDTH } from '../config';
import { lookFor, session } from '../core/session';
import { CLASSES } from '../data/classes';
import { buildRig } from '../render/rig';
import { lightRig } from '../render/lighting/LitRig';
import { addArena } from '../textures/backdrops';
import { button, FONT, label, panel } from '../ui/widgets';

export class ResultScene extends Phaser.Scene {
  constructor() {
    super('Result');
  }
  create(): void {
    addArena(this, session.theme);
    const r = session.last!;
    const title = r.winner === 0 ? 'VICTORY' : r.winner === 1 ? 'GAME OVER' : 'DRAW';
    const ui = this.add.container(0, 0).setDepth(60);
    panel(this, ui, 212, 80, 600, 430, 0.9);
    const center = (y: number, value: string, size: number, color: string) =>
      label(this, ui, WIDTH / 2, y, value, size, color).setOrigin(0.5);
    center(140, title, 62, r.winner === 0 ? '#ffd98a' : r.winner === 1 ? '#ff8a8a' : '#c9c2ea').setFontFamily(FONT);

    const sides = [session.player, session.opponent];
    sides.forEach((side, i) => {
      const x = i === 0 ? 362 : 662;
      const rig = buildRig(this, side.cls, lookFor(i, side.cls), undefined, side.sub);
      rig.parts.setPosition(x, 318).setScale(i === 0 ? 1 : -1, 1);
      // The loser is dimmed.
      if (r.winner !== 'draw' && r.winner !== i) rig.parts.setAlpha(0.4);
      const lit = lightRig(this, rig);
      lit.render({ mirrored: i === 1 });
      ui.add(lit.view);
      center(338, `${i === 0 ? 'You' : 'AI'} · ${CLASSES[side.cls].name}`, 17, '#eee8ff').setX(x);
    });
    const rows: [string, number, number][] = [
      ['Damage', Math.round(r.damage[0]), Math.round(r.damage[1])],
      ['Deflects', r.deflects[0], r.deflects[1]],
      ['Wins', session.wins[0], session.wins[1]],
    ];
    rows.forEach(([name, you, ai], i) => {
      const y = 392 + i * 38;
      center(y, name, 18, '#b9b3d6');
      center(y, String(you), 22, '#fff6dd').setX(362);
      center(y, String(ai), 22, '#fff6dd').setX(662);
    });

    // Short lockout so held attack keys don't skip this screen.
    this.time.delayedCall(600, () => {
      const restart = () => this.scene.start('Battle');
      button(this, ui, WIDTH / 2, 576, 420, 70, 'REMATCH  (Enter / R)', restart, { primary: true, fontSize: 26 });
      button(this, ui, WIDTH / 2, 654, 260, 46, 'Change Loadout  (M)', () => this.scene.start('Loadout'));
      const kb = this.input.keyboard!;
      kb.once('keydown-ENTER', restart);
      kb.once('keydown-R', restart);
      kb.once('keydown-M', () => this.scene.start('Loadout'));
    });
  }
}
