import * as Phaser from 'phaser';
import { HEIGHT, WIDTH } from '../config';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }
  create(): void {
    this.add.image(0, 0, 'bg').setOrigin(0);
    const style = { fontFamily: 'monospace', color: '#ffffff', stroke: '#000000', strokeThickness: 6 };
    this.add.text(WIDTH / 2, 280, 'ARENA FIGHTER', { ...style, fontSize: '72px' }).setOrigin(0.5);
    const hint = this.add.text(WIDTH / 2, HEIGHT - 160, 'PRESS ENTER OR TAP', { ...style, fontSize: '26px' }).setOrigin(0.5);
    this.tweens.add({ targets: hint, alpha: 0.3, duration: 600, yoyo: true, repeat: -1 });

    const go = () => this.scene.start('Loadout');
    this.input.once('pointerdown', go);
    this.input.keyboard!.once('keydown-ENTER', go);
    this.input.keyboard!.once('keydown-SPACE', go);
  }
}
