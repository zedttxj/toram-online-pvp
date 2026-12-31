/**
 * Directional energy trails for the Bow's arrows, drawn from match state: a dark
 * underlay, a coloured ribbon, a white core, then each skill's own motif. A trail
 * outlives its arrow by a few frames so a fast shot can still be read.
 */
import type * as Phaser from 'phaser';
import type { Match, Projectile } from '../../core/Match';
import { chevron, lookOf, shape, spike } from './bowLooks';

const FADE = 12;

/** Ribbon length and width per skill. */
const SHAPE: Record<string, [number, number]> = {
  bow_arrow: [70, 6],
  pierce_shot: [190, 10],
  retrograde_shot: [120, 8],
  bow_cross_fire_release: [520, 30],
  snipe: [460, 6],
  vertical_air: [130, 7],
  decoy_shot: [110, 7],
};

interface Trail {
  skill: string;
  x: number;
  y: number;
  angle: number;
  travelled: number;
  /** Frames since the arrow was removed. */
  gone: number;
}

// The Bowgun's Cross Fire bolts wear the Bow's trail.
const trailOf = (id: string): string => (id === 'cross_fire_release' ? 'bow_cross_fire_release' : id);
export const isBowShot = (p: Projectile): boolean => trailOf(p.def.id) in SHAPE;

export class BowTrails {
  private readonly shade: Phaser.GameObjects.Graphics;
  private readonly glow: Phaser.GameObjects.Graphics;
  private readonly trails = new Map<Projectile, Trail>();

  constructor(scene: Phaser.Scene) {
    this.shade = scene.add.graphics().setDepth(13);
    this.glow = scene.add.graphics().setDepth(14).setBlendMode('ADD');
  }

  sync(match: Match, frame: number): void {
    const live = new Set(match.projectiles);
    for (const p of match.projectiles) {
      if (!isBowShot(p)) continue;
      const vy = p.vy ?? 0;
      let trail = this.trails.get(p);
      if (!trail) {
        // Decoy arrows wear the decoy's colours.
        const skill = p.light && p.def.id === 'bow_arrow' ? 'decoy_shot' : trailOf(p.def.id);
        trail = { skill, x: p.x, y: p.y, angle: 0, travelled: 0, gone: 0 };
        this.trails.set(p, trail);
      }
      trail.travelled += Math.hypot(p.vx, vy);
      Object.assign(trail, { x: p.x, y: p.y, angle: Math.atan2(vy, p.vx) });
    }
    this.shade.clear();
    this.glow.clear();
    for (const [shot, trail] of this.trails) {
      if (!live.has(shot) && ++trail.gone > FADE) this.trails.delete(shot);
      else this.draw(trail, frame);
    }
  }

  private draw(t: Trail, frame: number): void {
    const look = lookOf(t.skill);
    const [most, width] = SHAPE[t.skill];
    const fade = 1 - t.gone / FADE;
    const length = Math.min(most, t.travelled + 24);
    const [c, s] = [Math.cos(t.angle), Math.sin(t.angle)];
    /** A point `back` pixels behind the head and `side` pixels off the line. */
    const at = (back: number, side = 0): [number, number] => [t.x - c * back - s * side, t.y - s * back + c * side];
    const ribbon = (g: Phaser.GameObjects.Graphics, color: number, half: number, alpha: number, reach: number) => {
      const [nose, left, tail, right] = [at(-half * 2), at(half, half), at(reach), at(half, -half)];
      g.fillStyle(color, alpha).fillPoints([nose, left, tail, right].map(([x, y]) => ({ x, y })) as Phaser.Math.Vector2[], true);
    };
    const thick = width * (0.4 + 0.6 * fade);
    ribbon(this.shade, look.shade, thick + 4, 0.6 * fade, length * 1.05);
    ribbon(this.glow, look.edge, thick, 0.75 * fade, length);
    ribbon(this.glow, look.core, thick * 0.38, fade, length * 0.7);

    const g = this.glow;
    const line = (w: number, color: number, a: [number, number], b: [number, number], alpha = fade) =>
      g.lineStyle(w, color, alpha).lineBetween(a[0], a[1], b[0], b[1]);
    // Motifs are pinned to the world, not the arrow, so the wake stays where it was cut.
    const each = (gap: number, fn: (back: number, index: number, left: number) => void) => {
      for (let back = t.travelled % gap, i = Math.floor(t.travelled / gap); back < length; back += gap, i--) fn(back, i, 1 - back / length);
    };
    const helix = (amp: number, wave: number, color: number, phase: number, w: number) => {
      let from = at(0);
      for (let back = 10; back <= length; back += 10) {
        const swell = Math.sin(((t.travelled - back) / wave) * Math.PI * 2 + phase) * amp * Math.min(1, back / 40);
        const to = at(back, swell);
        line(w, color, from, to, fade * (1 - back / length));
        from = to;
      }
    };

    // Particles shed into the wake: an even beat on one side, stray ones tumbling off the other.
    each(34, (back, i, left) => {
      const drift = back * 0.07;
      shape(g, look.mote, ...at(back, -(width + 4 + drift)), t.angle, 4.5 + 5 * left, i % 2 ? look.edge : look.core, fade * left);
      const wild = (((i * 37) % 11) + 11) % 11 / 11;
      shape(g, look.jag, ...at(back + wild * 18, width + 3 + drift * (1 + wild * 3)), t.angle + Math.PI + (frame * 0.12 + i) * (i % 2 ? 1 : -1),
        3.5 + 6 * left * wild, i % 3 ? look.spark : look.accent, fade * left);
    });

    switch (t.skill) {
      case 'pierce_shot':
        helix(11, 70, look.edge, 0, 3);
        helix(11, 70, look.accent, Math.PI, 2);
        g.lineStyle(3, look.core, fade);
        chevron(g, ...at(-10), t.angle, 18);
        break;
      case 'retrograde_shot':
        // Crescents that open backwards, against the arrow's direction.
        each(30, (back, i, left) => {
          const side = i % 2 ? 9 : -9;
          g.lineStyle(3, i % 2 ? look.accent : look.edge, fade * left);
          chevron(g, ...at(back, side), t.angle + Math.PI, 11);
        });
        break;
      case 'bow_cross_fire_release':
        helix(30, 150, look.edge, 0, 4);
        helix(30, 150, look.accent, Math.PI, 4);
        each(76, (back, i, left) => {
          const [x, y] = at(back);
          const turn = frame / 9 + i;
          for (let k = 0; k < 4; k++) spike(g, x, y, turn + (k * Math.PI) / 2, 26 * left + 8, 3, k % 2 ? look.core : look.edge, fade);
          g.lineStyle(2, look.accent, fade * left).strokeRect(x - 7, y - 7, 14, 14);
        });
        break;
      case 'snipe': {
        // One dead-straight hairline, broken by a red jitter just behind the head.
        line(2, look.core, at(0), at(length), fade);
        let from = at(8);
        for (let i = 1; 8 + i * 13 < length; i++) {
          const to = at(8 + i * 13, (i % 2 ? 1 : -1) * ((i * 5) % 9));
          line(2, look.accent, from, to, fade * (1 - (i * 13) / length));
          from = to;
        }
        each(90, (back, _i, left) => line(2, look.edge, at(back, -11), at(back, 11), fade * left));
        break;
      }
      case 'vertical_air':
        // Feather barbs.
        each(14, (back, i, left) => {
          const side = i % 2 ? 1 : -1;
          line(3, i % 2 ? look.edge : look.accent, at(back), at(back + 15, side * 17 * left), fade * left);
        });
        break;
      case 'decoy_shot':
        // A broken signal: slices knocked off the line.
        each(22, (back, i, left) => {
          const side = ((i * 13 + (frame >> 2)) % 7) - 3;
          line(4, i % 3 === 0 ? look.accent : look.edge, at(back, side * 3), at(back + 12, side * 3), fade * left);
        });
        break;
      default:
        each(26, (back, _i, left) => line(1, look.accent, at(back, 5 * left), at(back + 10, 5 * left), fade * left));
    }
  }
}
