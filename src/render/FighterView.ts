import * as Phaser from 'phaser';
import type { Fighter } from '../core/Fighter';

export class FighterView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly body: Phaser.GameObjects.Image;
  private readonly weapon: Phaser.GameObjects.Image;
  private readonly aura: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, fighter: Fighter) {
    this.aura = scene.add.graphics();
    this.body = scene.add.image(0, -55, `body-${fighter.def.id}`);
    this.weapon = scene.add.image(10, -52, `wpn-${fighter.def.id}`).setOrigin(0.1, 0.5);
    this.root = scene.add.container(fighter.x, fighter.y, [this.aura, this.body, this.weapon]).setDepth(10);
  }

  sync(f: Fighter, frame: number): void {
    this.root.setPosition(f.x, f.y);
    this.root.scaleX = f.facing;
    let angle = -0.6;
    const a = f.action;
    if (a) {
      // Wind up, swing through, then settle.
      if (a.frame < a.def.startup) angle = -2.1;
      else if (a.frame < a.def.startup + a.def.active) angle = 0.15;
      else angle = 0.8;
    } else if (f.autoSwing > 0) angle = 0.2;
    else if (f.blocking) angle = -1.57;
    this.weapon.rotation = angle;

    if (f.stun > 0) this.body.setTint(0xff8888);
    else if (f.poison) this.body.setTint(0x99ff88);
    else this.body.clearTint();
    this.root.alpha = f.invulnerable && frame % 6 < 3 ? 0.4 : 1;
    this.root.angle = f.hp <= 0 ? -85 * f.facing : 0;

    const g = this.aura.clear();
    if (f.deflecting) g.lineStyle(5, 0xffffff, 0.9).strokeCircle(0, -55, 62);
    if (f.blocking) g.fillStyle(0x6fb7ff, 0.3).fillEllipse(30, -55, 26, 120);
    if (f.guardFlash > 0) g.lineStyle(3, 0x9dffb4, f.guardFlash / 12).strokeCircle(0, -55, 56);
    if (f.action?.mods.invincible) g.lineStyle(3, 0xfff3a0, 0.8).strokeEllipse(0, -55, 90, 130);
    if (f.buffs.speedFrames > 0) g.fillStyle(0x66ffcc, 0.35).fillEllipse(0, 0, 70, 14);
    if (f.recoveryMode) g.lineStyle(2, 0x7de0ff, 0.7).strokeEllipse(0, 0, 80, 18);
  }
}
