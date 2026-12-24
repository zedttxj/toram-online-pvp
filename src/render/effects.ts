import * as Phaser from 'phaser';
import type { GameEvent } from '../core/types';

export class Effects {
  private tagOffset = 0;

  constructor(private readonly scene: Phaser.Scene) {}

  play(e: GameEvent): void {
    const s = this.scene;
    switch (e.type) {
      case 'tag': {
        this.tagOffset = (this.tagOffset + 1) % 3;
        const label = s.add.text(e.x, e.y - this.tagOffset * 24, e.text, {
          fontFamily: 'monospace', fontSize: '22px', fontStyle: 'bold', color: e.color,
          stroke: '#000000', strokeThickness: 5,
        }).setOrigin(0.5).setDepth(40);
        s.tweens.add({ targets: label, y: label.y - 40, alpha: 0, duration: 800, onComplete: () => label.destroy() });
        break;
      }
      case 'slash': {
        const g = s.add.graphics({ x: e.x, y: e.y }).setDepth(20);
        const r = e.range * 0.8;
        g.lineStyle(18, e.color, 0.35).beginPath().arc(0, 0, r, -1.1, 0.7).strokePath();
        g.lineStyle(5, 0xffffff, 0.9).beginPath().arc(0, 0, r + 6, -0.9, 0.6).strokePath();
        g.scaleX = e.facing;
        s.tweens.add({ targets: g, alpha: 0, scaleY: 0.6, duration: 140, onComplete: () => g.destroy() });
        break;
      }
      case 'hit': {
        const count = e.heavy ? 14 : 7;
        for (let i = 0; i < count; i++) {
          const p = s.add.image(e.x, e.y, 'spark').setDepth(30).setTint(e.heavy ? 0xffc04d : 0xffffff);
          const angle = (Math.PI * 2 * i) / count;
          s.tweens.add({
            targets: p, x: e.x + Math.cos(angle) * (e.heavy ? 90 : 50), y: e.y + Math.sin(angle) * (e.heavy ? 90 : 50),
            alpha: 0, scale: 0.2, duration: 220, onComplete: () => p.destroy(),
          });
        }
        break;
      }
      case 'blink': {
        const ghost = s.add.ellipse(e.x, e.y - 55, 44, 110, 0xbda4ff, 0.6).setDepth(9);
        s.tweens.add({ targets: ghost, alpha: 0, scaleX: 0.1, duration: 260, onComplete: () => ghost.destroy() });
        break;
      }
      case 'shake':
        s.cameras.main.shake(120, e.power);
        break;
      case 'flash':
        s.cameras.main.flash(90, 255, 190, 120);
        break;
    }
  }
}
