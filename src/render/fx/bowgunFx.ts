import * as Phaser from 'phaser';
import { FLOOR_Y } from '../../config';
import type { Match } from '../../core/Match';
import type { GameEvent } from '../../core/types';
import { SKILLS } from '../../data/skills';
import { FxKit } from './FxKit';

const TEAL = 0x35d6c0, PALE = 0xe6fffb, FLAME = 0xff9a3c, AMBER = 0xffc24d;
/** Skills with a dome flash on release, and those that leave a field where they hit. */
const DOME = new Set(['vanquisher', 'cross_fire_release', 'parabola_cannon', 'bg_piercing_release']);
const FIELD = new Set(['vanquisher', 'parabola_cannon']);

export class BowgunFx {
  private readonly kit: FxKit;
  private readonly ground: Phaser.GameObjects.Graphics;
  private frame = 0;

  constructor(private readonly scene: Phaser.Scene) {
    this.kit = new FxKit(scene);
    this.ground = scene.add.graphics().setDepth(8).setBlendMode(Phaser.BlendModes.ADD);
  }

  play(e: GameEvent): void {
    if ((e.type !== 'cast' && e.type !== 'hit') || e.src.cls !== 'bowgun') return;
    const skill = e.src.skill ?? '';
    if (e.type === 'cast') {
      if (!DOME.has(skill)) return;
      const big = skill === 'vanquisher';
      this.kit.ring(e.x, e.y, PALE, big ? 4.2 : 2.8, 26, 3);
      this.kit.flare(e.x + e.dir * 30, e.y, PALE, big ? 1.8 : 1);
      // Vanquisher: a thick amber lance and a shock cone thrown backwards. Cross Fire: crossed beams.
      if (big) {
        for (const [dy, w] of [[0, 9], [-9, 3], [9, 3]]) this.kit.streak(e.x, e.y + dy, e.dir, AMBER, 7, w, 0, 260);
        for (const a of [-35, -12, 12, 35]) this.kit.streak(e.x - e.dir * 60, e.y, e.dir === 1 ? -1 : 1, FLAME, 2.5, 3, a, 300);
      } else if (skill === 'cross_fire_release') {
        for (const a of [-28, 28]) this.kit.streak(e.x, e.y, e.dir, TEAL, 3, 3, a, 180);
      }
    } else if (FIELD.has(skill)) {
      // Shards thrown up and outward, then rings and light columns that linger.
      for (let i = 0; i < 9; i++) this.kit.streak(e.x, e.y, 1, i % 2 ? TEAL : PALE, 1.5, 2, -170 + i * 20, 240);
      const g = this.scene.add.graphics().setDepth(9).setBlendMode(Phaser.BlendModes.ADD);
      g.lineStyle(3, TEAL, 0.8).strokeEllipse(e.x, FLOOR_Y, 150, 30).lineStyle(1, PALE, 0.7).strokeEllipse(e.x, FLOOR_Y, 100, 20);
      for (const dx of [-55, -20, 25, 60]) g.fillStyle(TEAL, 0.35).fillRect(e.x + dx, FLOOR_Y - 130, 3, 130);
      this.kit.fade(g, 900);
    }
  }

  /** Effects that follow state: the buff's flame aura and armed traps. */
  sync(match: Match): void {
    const g = this.ground.clear();
    this.frame++;
    for (const f of match.fighters) {
      if (f.def.id !== 'bowgun' || f.aura.frames <= 0) continue;
      g.fillStyle(FLAME, 0.22).fillEllipse(f.x, f.y, 70, 16);
      for (let i = 0; i < 7; i++) {
        const x = f.x - 27 + i * 9, h = 22 + 14 * Math.abs(Math.sin(this.frame * 0.13 + i * 1.7));
        g.fillStyle(FLAME, 0.3).fillTriangle(x - 5, f.y, x + 5, f.y, x, f.y - h);
      }
    }
    // Charge: one angular sigil per level. Overheat: a bar that warms from teal to amber.
    for (const f of match.fighters) {
      if (f.def.id !== 'bowgun') continue;
      if (f.charging) {
        const levels = SKILLS[f.charging.id].charged!.levels;
        const n = levels.filter((at) => f.charging!.frames >= at).length;
        for (let i = 0; i < n; i++) {
          const a = this.frame * 0.04 + (i * Math.PI * 2) / levels.length;
          const x = f.x + Math.cos(a) * 46, y = f.y - 62 + Math.sin(a) * 30;
          g.lineStyle(2, TEAL, 0.95).strokeTriangle(x, y - 9, x + 8, y + 6, x - 8, y + 6);
          g.lineStyle(1, PALE, 0.8).lineBetween(x - 11, y, x + 11, y);
        }
        g.lineStyle(2, TEAL, 0.25 + 0.1 * n).strokeEllipse(f.x, f.y, 50 + 10 * n, 14);
      }
      if (f.twin) {
        for (let i = 0; i < 10; i++) {
          g.fillStyle(i < f.heat ? (f.heat >= 5 ? AMBER : TEAL) : 0x445566, i < f.heat ? 0.9 : 0.4);
          g.fillRect(f.x - 30 + i * 6, f.y - 128, 4, 7);
        }
      }
    }
    for (const t of match.echoes) {
      if (t.skill !== 'parabola_cannon') continue;
      const x = t.x + t.facing * (t.range / 2), pulse = 0.5 + 0.4 * Math.sin(this.frame * 0.3);
      g.lineStyle(2, TEAL, pulse).strokeEllipse(x, t.y, t.range, 24);
      g.lineStyle(1, PALE, pulse).strokeEllipse(x, t.y, t.range * 0.55, 13);
    }
  }
}
