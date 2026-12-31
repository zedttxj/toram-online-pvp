import * as Phaser from 'phaser';
import type { Match, Projectile } from '../core/Match';
import { skillFx, themeFor } from '../data/fx';
import { paint } from '../textures/paint';
import type { Layers } from './fx/brush';
import { isBowShot } from './fx/bowTrails';
import type { ClassFx } from './fx/ClassFx';
import { sonicFront } from './fx/knuckleFx';

interface View {
  image: Phaser.GameObjects.Image;
  trailedAt: number;
}

/** Keeps one sprite per live projectile and feeds its trail. */
export class ProjectileViews {
  private readonly views = new Map<Projectile, View>();

  /** Sonic Wave is drawn, not a sprite. */
  private readonly waves: Layers;

  constructor(private readonly scene: Phaser.Scene, private readonly fx: ClassFx) {
    const back = scene.add.graphics().setDepth(14);
    const body = scene.add.graphics().setDepth(15);
    this.waves = { back, body, glow: scene.add.graphics().setDepth(16).setBlendMode(Phaser.BlendModes.ADD) };
  }

  sync(match: Match, frame: number): void {
    const live = new Set(match.projectiles);
    for (const pen of [this.waves.back, this.waves.body, this.waves.glow]) pen.clear();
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
      // An aimed arrow points where it flies.
      const tilt = p.vy ? Math.atan(p.vy / p.vx) * (180 / Math.PI) : 0;
      view.image.setPosition(p.x, p.y).setFlipX(p.vx < 0).setScale(big ? 1.35 : gust).setAngle(spell ? frame * 14 : tilt);
      if (p.def.id === 'snipe') view.image.setScale(1.9, 1.3);
      if (p.def.id === 'bow_cross_fire_release') view.image.setScale(1.2 + p.damage / 400, 0.9 + p.damage / 300);
      if (p.def.id === 'bow_arrow') view.image.setScale(0.85);
      // Lances are drawn whole, with their trails, by MageFx.
      view.image.setVisible(p.def.id !== 'magic_lances' && p.def.id !== 'sonic_wave');
      if (p.def.id === 'sonic_wave') sonicFront(this.waves, p.x, p.y, p.vx < 0 ? -1 : 1, frame);
      if (p.def.id === 'magic_arrows') view.image.setScale(0.65);
      // Bow arrows draw their own trails (fx/bowTrails).
      if (p.def.id !== 'magic_lances' && !isBowShot(p) && frame - view.trailedAt >= 2) {
        view.trailedAt = frame;
        this.fx.projectileTrail({ id: p.owner, cls, skill: p.def.id, smite: p.smite }, p.x, p.y, p.vx, p.vy);
      }
    }
  }
}
