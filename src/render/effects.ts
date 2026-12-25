import * as Phaser from 'phaser';
import type { GameEvent } from '../core/types';
import { paint } from '../textures/paint';
import { KatanaFx } from './KatanaFx';
import { isKatana } from './katanaThemes';

export class Effects {
  private readonly labels = new Set<Phaser.GameObjects.Text>();

  private readonly katana: KatanaFx;

  constructor(private readonly scene: Phaser.Scene, private readonly attackerX: (id: 0 | 1) => number) {
    this.katana = new KatanaFx(scene);
  }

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
        const x = Phaser.Math.Clamp(e.x, 100, s.scale.width - 100);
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
      case 'deflect':
        if (isKatana(e.src)) this.katana.deflect(e);
        break;
      case 'slash': {
        if (isKatana(e.src)) {
          this.katana.slash(e);
          break;
        }
        const g = s.add.graphics({ x: e.x, y: e.y }).setDepth(20);
        const r = e.range * 0.8;
        g.lineStyle(18, e.color, 0.35).beginPath().arc(0, 0, r, -1.1, 0.7).strokePath();
        g.lineStyle(5, 0xffffff, 0.9).beginPath().arc(0, 0, r + 6, -0.9, 0.6).strokePath();
        g.scaleX = e.facing;
        s.tweens.add({ targets: g, alpha: 0, scaleY: 0.6, duration: 140, onComplete: () => g.destroy() });
        break;
      }
      case 'hit': {
        if (isKatana(e.src)) {
          // Sparks fly away from the attacker.
          this.katana.hit(e, e.x >= this.attackerX(e.src.id) ? 1 : -1);
          break;
        }
        const count = e.heavy ? 14 : 7;
        for (let i = 0; i < count; i++) {
          const p = paint(s.add.image(e.x, e.y, 'spark'), 'spark', e.heavy ? 0xffc04d : 0xffffff).setDepth(30);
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
