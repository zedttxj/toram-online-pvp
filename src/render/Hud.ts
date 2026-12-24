import * as Phaser from 'phaser';
import { FPS, WIDTH } from '../config';
import type { Fighter } from '../core/Fighter';
import type { Match } from '../core/Match';
import { session } from '../core/session';

const BAR_W = 420;
const style = { fontFamily: 'monospace', fontSize: '15px', color: '#e8ecff' };

export class Hud {
  private readonly g: Phaser.GameObjects.Graphics;
  private readonly info: Phaser.GameObjects.Text[];
  private readonly clock: Phaser.GameObjects.Text;
  private readonly ghost: number[];

  constructor(scene: Phaser.Scene, match: Match) {
    this.g = scene.add.graphics().setDepth(50);
    this.ghost = match.fighters.map((f) => f.hp);
    this.info = match.fighters.map((f, i) =>
      scene.add.text(i === 0 ? 24 : WIDTH - 24, 98, '', { ...style, align: i === 0 ? 'left' : 'right' })
        .setOrigin(i, 0).setDepth(51));
    match.fighters.forEach((f, i) =>
      scene.add.text(i === 0 ? 24 : WIDTH - 24, 8, `${i === 0 ? 'P1' : 'AI'}  ${f.def.name}`, style)
        .setOrigin(i, 0).setDepth(51));
    this.clock = scene.add.text(WIDTH / 2, 36, '', { ...style, fontSize: '30px' }).setOrigin(0.5).setDepth(51);
  }

  update(match: Match): void {
    this.g.clear();
    match.fighters.forEach((f, i) => this.drawSide(f, i));
    this.clock.setText(String(Math.ceil(match.timeLeft / FPS)));
  }

  private bar(side: number, y: number, h: number, ratio: number, color: number): void {
    const w = BAR_W * Phaser.Math.Clamp(ratio, 0, 1);
    // The right-hand side drains toward the screen edge.
    this.g.fillStyle(color).fillRect(side === 0 ? 24 : WIDTH - 24 - w, y, w, h);
  }

  private drawSide(f: Fighter, i: number): void {
    this.ghost[i] = f.hp >= this.ghost[i] ? f.hp : Math.max(f.hp, this.ghost[i] - f.def.hp * 0.004);
    this.bar(i, 30, 22, 1, 0x2a2f45);
    this.bar(i, 30, 22, this.ghost[i] / f.def.hp, 0xffffff);
    this.bar(i, 30, 22, f.hp / f.def.hp, f.poison ? 0x6fcf4a : 0xe0465a);
    this.bar(i, 56, 10, 1, 0x1c2136);
    this.bar(i, 56, 10, f.mp / f.def.mp, 0x3f8cff);
    this.bar(i, 70, 8, 1, 0x1c2136);
    if (f.shieldDef) this.bar(i, 70, 8, f.shield / f.shieldMax, 0x9fd8ff);
    this.bar(i, 82, 6, 1, 0x1c2136);
    this.bar(i, 82, 6, f.posture / 100, 0xffa23c);

    const guard = f.shieldDef ? `SHIELD ${Math.ceil(f.shield)}` : f.def.autoGuard ? 'AUTO-GUARD' : 'NO GUARD';
    this.info[i].setText([
      `HP ${Math.ceil(f.hp)}  MP ${Math.floor(f.mp)}  ${guard}`,
      `COMBO ${f.chainOn ? '[ON]' : '[OFF]'}${f.recoveryMode ? '  MP-RECOVERY' : ''}${f.armorBroken ? '  ARMOR BROKEN' : ''}`,
      `DMG ${Math.round(f.damageDealt)}  DEFLECTS ${f.deflects}  WINS ${session.wins[i]}`,
    ]);
  }
}
