import * as Phaser from 'phaser';
import { camShake } from './camera';
import { WIDTH } from '../config';
import type { GameEvent } from '../core/types';
import type { ClassFx } from './fx/ClassFx';

export class Effects {
  private readonly labels = new Set<Phaser.GameObjects.Text>();

  constructor(private readonly scene: Phaser.Scene, private readonly fx: ClassFx) {}

  /** Lifts a new callout above any live one it would cover. */
  private unstack(label: Phaser.GameObjects.Text): void {
    for (let tries = 0; tries < 6; tries++) {
      const box = label.getBounds();
      const hit = [...this.labels].some((other) => Phaser.Geom.Intersects.RectangleToRectangle(box, other.getBounds()));
      if (!hit) return;
      label.y -= 26;
    }
  }

  play(e: GameEvent): void {
    const s = this.scene;
    switch (e.type) {
      case 'tag': {
        const x = Phaser.Math.Clamp(e.x, 100, WIDTH - 100);
        const y = Math.max(238, e.y - 22);
        const label = s.add.text(x, y, e.text, {
          fontFamily: 'Georgia, serif', fontSize: '22px', fontStyle: 'bold', color: e.color,
          stroke: '#000000', strokeThickness: 5,
        }).setOrigin(0.5).setDepth(40);
        this.unstack(label);
        this.labels.add(label);
        s.tweens.add({
          targets: label, y: label.y - 34, alpha: 0, duration: 800,
          onComplete: () => { this.labels.delete(label); label.destroy(); },
        });
        break;
      }
      case 'slash':
        this.fx.slash(e);
        break;
      case 'cast':
        this.fx.cast(e);
        break;
      case 'hit':
        this.fx.hit(e);
        break;
      case 'deflect':
        this.fx.deflect(e);
        break;
      case 'block':
        this.fx.block(e);
        break;
      case 'guard':
        this.fx.guard(e);
        break;
      case 'break':
        this.fx.broke(e);
        break;
      case 'buff':
        this.fx.buff(e);
        break;
      case 'blink':
        this.fx.blink(e);
        break;
      case 'drop':
        this.fx.drop(e);
        break;
      case 'level':
        this.fx.level(e);
        break;
      case 'vanish':
        this.fx.vanish(e);
        break;
      case 'shake':
        camShake(s, 120, e.power);
        break;
      case 'flash':
        s.cameras.main.flash(90, 255, 190, 120);
        break;
    }
  }
}
