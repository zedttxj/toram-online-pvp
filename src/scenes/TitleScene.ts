import * as Phaser from 'phaser';
import { FLOOR_Y, WIDTH } from '../config';
import { session } from '../core/session';
import { CLASS_IDS } from '../data/classes';
import { CLASS_LOOKS } from '../core/appearance';
import { buildRig } from '../render/rig';
import { lightRig } from '../render/lighting/LitRig';
import { addArena } from '../textures/backdrops';
import { bevel, FONT } from '../ui/widgets';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }
  create(): void {
    addArena(this, session.theme);
    const g = this.add.graphics();
    bevel(g, 172, 130, 680, 190, 0x141226, 0.82, 0xd9b56a, 1, 34);
    bevel(g, 184, 142, 656, 166, 0x141226, 0, 0xd9b56a, 0.4, 28);
    const style = { fontFamily: FONT, color: '#fff0c8', stroke: '#2a1a10', strokeThickness: 6 };
    this.add.text(WIDTH / 2, 206, 'ARENA FIGHTER', { ...style, fontSize: '68px' }).setOrigin(0.5);
    this.add.text(WIDTH / 2, 272, 'Six paths. One duel.', { ...style, fontSize: '22px', color: '#c9c2ea' }).setOrigin(0.5);
    CLASS_IDS.forEach((id, i) => {
      const x = 102 + i * 162;
      this.add.image(x, FLOOR_Y + 2, 'shadow');
      const rig = buildRig(this, id, CLASS_LOOKS[id]);
      rig.weapon.setScale(0.85);
      rig.parts.setPosition(x, FLOOR_Y);
      lightRig(this, rig).render();
    });
    bevel(g, WIDTH / 2 - 170, 620, 340, 58, 0x9a5a22, 0.95, 0xffe3a0, 1, 18);
    g.setDepth(56);
    this.children.list.filter((o) => o.type === 'Text').forEach((o) => (o as Phaser.GameObjects.Text).setDepth(57));
    const hint = this.add.text(WIDTH / 2, 649, 'PRESS ENTER OR TAP', { ...style, fontSize: '24px', strokeThickness: 4 })
      .setOrigin(0.5).setDepth(57);
    this.tweens.add({ targets: hint, alpha: 0.45, duration: 700, yoyo: true, repeat: -1 });

    const go = () => this.scene.start('Loadout');
    this.input.once('pointerdown', go);
    this.input.keyboard!.once('keydown-ENTER', go);
    this.input.keyboard!.once('keydown-SPACE', go);
  }
}
