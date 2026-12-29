import * as Phaser from 'phaser';
import type { Match, Projectile } from '../core/Match';
import { skillFx, themeFor } from '../data/fx';
import { paint } from '../textures/paint';
import type { ClassFx } from './fx/ClassFx';

interface View {
  image: Phaser.GameObjects.Image;
  trailedAt: number;
}

/** Keeps one sprite per live projectile and feeds its trail. */
export class ProjectileViews {
  private readonly views = new Map<Projectile, View>();

  constructor(private readonly scene: Phaser.Scene, private readonly fx: ClassFx) {}

  sync(match: Match, frame: number): void {
    const live = new Set(match.projectiles);
    for (const [shot, view] of this.views) {
      if (live.has(shot)) continue;
      view.image.destroy();
      this.views.delete(shot);
    }
    for (const p of match.projectiles) {
      let view = this.views.get(p);
      if (!view) {
        view = { image: this.scene.add.image(p.x, p.y, p.proj.texture).setDepth(15), trailedAt: -1 };
        this.views.set(p, view);
      }
      // Owner can change mid-flight when a shot is deflected.
      const cls = match.fighters[p.owner].def.id;
      const theme = themeFor(cls, p.owner, p.def.id);
      const spell = p.proj.texture === 'bolt';
      paint(view.image, p.proj.texture, spell ? theme.core : theme.edge);
      const big = !!skillFx(p.def.id).heavy;
      // A Storm Blaze grows with the Wind spent on it.
      const gust = p.def.wind ? 1 + (p.damage / p.def.damage - 1) * 0.5 : 1;
      view.image.setPosition(p.x, p.y).setFlipX(p.vx < 0).setScale(big ? 1.35 : gust).setAngle(spell ? frame * 14 : 0);
      // Lances are drawn whole, with their trails, by MageFx.
      view.image.setVisible(p.def.id !== 'magic_lances');
      if (p.def.id === 'magic_arrows') view.image.setScale(0.65);
      if (p.def.id !== 'magic_lances' && frame - view.trailedAt >= 2) {
        view.trailedAt = frame;
        this.fx.projectileTrail({ id: p.owner, cls, skill: p.def.id, smite: p.smite }, p.x, p.y, p.vx);
      }
    }
  }
}
