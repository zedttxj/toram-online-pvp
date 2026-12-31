import type * as Phaser from 'phaser';
import type { Match } from '../../core/Match';
import type { GameEvent } from '../../core/types';
import { SKILLS } from '../../data/skills';
import { FxKit } from './FxKit';

type G = Phaser.GameObjects.Graphics;
/** main carries the attack, accent is its dissonant partner, shade is the dark that makes both read. */
interface Look { main: number; accent: number; shade: number }
const CORE = 0xffffff;
const look = (main: number, accent: number, shade: number): Look => ({ main, accent, shade });
const PIERCE = look(0x35e0ff, 0xff6a4d, 0x0b2a4a), CROSS = look(0x35d6c0, 0xff4f8b, 0x2a0b33);
const LOOKS: Record<string, Look> = {
  bg_piercing_release: PIERCE, bg_piercing: PIERCE, // Cross Fire is drawn by the Bow's effects.
  quick_loader: CROSS,
  vanquisher: look(0xffb02e, 0x8a3cff, 0x1a0630),
  hunt_arrow: look(0xffd54a, 0x4b5bff, 0x14123a), // Sniper Volley
  hunt_dagger: look(0xa6ff3d, 0x9b4dff, 0x190a2e), // Wolf Sniper
  hunt_shield: look(0x5aa9ff, 0xff8c2a, 0x10203a), // Triple A Shot
  parabola_cannon: look(0x4df3ff, 0xff5c7a, 0x08303a),
  shield_cannon: look(0x3d6bff, 0xffc24d, 0x0c1238),
  twin_storm: look(0x3dff9a, 0xffc24d, 0x06301c),
  kairiki_ranshin: look(0xff7a2a, 0xff2a55, 0x330a0a),
};

interface Burst { kind: 'muzzle' | 'impact' | 'column'; skill: string; x: number; y: number; dir: number; age: number; life: number }

const poly = (g: G, color: number, alpha: number, pts: number[]) => {
  const v = [];
  for (let i = 0; i < pts.length; i += 2) v.push({ x: pts[i], y: pts[i + 1] } as Phaser.Math.Vector2);
  g.fillStyle(color, alpha).fillPoints(v, true);
};
/** A tapered sliver from (x, y) along `angle`: the basic sharp shape. */
const shard = (g: G, color: number, alpha: number, x: number, y: number, angle: number, from: number, to: number, w: number) => {
  const c = Math.cos(angle), s = Math.sin(angle), mid = from + (to - from) * 0.3;
  poly(g, color, alpha, [x + c * from, y + s * from, x + c * mid - s * w, y + s * mid + c * w,
    x + c * to, y + s * to, x + c * mid + s * w, y + s * mid - c * w]);
};
/** A ragged burst: long and short points at uneven angles, never a circle. */
const jag = (g: G, color: number, alpha: number, x: number, y: number, r: number, turn = 0) => {
  const pts: number[] = [];
  for (let i = 0; i < 18; i++) {
    const a = turn + (i * Math.PI) / 9, len = i % 2 ? r * 0.3 : r * (0.65 + ((i * 7) % 5) / 8);
    pts.push(x + Math.cos(a) * len, y + Math.sin(a) * len);
  }
  poly(g, color, alpha, pts);
};
const tri = (g: G, color: number, x: number, y: number, r: number, a: number) => {
  g.lineStyle(2, color, 0.95);
  for (let i = 0; i < 3; i++) {
    g.lineBetween(x + r * Math.cos(a + i * 2.09), y + r * Math.sin(a + i * 2.09),
      x + r * Math.cos(a + (i + 1) * 2.09), y + r * Math.sin(a + (i + 1) * 2.09));
  }
};

export class BowgunFx {
  private readonly kit: FxKit;
  private readonly dark: G;
  private readonly glow: G;
  private bursts: Burst[] = [];
  private traps = new Map<string, number>();
  private frame = 0;

  constructor(scene: Phaser.Scene) {
    this.kit = new FxKit(scene);
    this.dark = scene.add.graphics().setDepth(8);
    this.glow = scene.add.graphics().setDepth(16).setBlendMode('ADD');
  }

  play(e: GameEvent): void {
    if ((e.type !== 'cast' && e.type !== 'hit') || e.src.cls !== 'bowgun') return;
    const skill = e.src.skill ?? '';
    if (!LOOKS[skill]) return;
    const dir = e.type === 'cast' ? e.dir : 1;
    const heavy = skill === 'vanquisher';
    const c = LOOKS[skill], n = heavy ? 2 : 1;
    const spread = e.type === 'cast' ? dir : -dir;
    this.kit.burst('sparks', e.x, e.y, spread, c.main, 10 * n);
    this.kit.burst('sparks', e.x, e.y, -spread, c.accent, 6 * n);
    this.bursts.push({ kind: e.type === 'cast' ? 'muzzle' : 'impact', skill, x: e.x + (e.type === 'cast' ? dir * 34 : 0), y: e.y,
      dir, age: 0, life: heavy ? 30 : 16 });
  }

  /** Redraws everything from state once per frame. */
  sync(match: Match): void {
    const d = this.dark.clear(), g = this.glow.clear();
    const t = ++this.frame;
    for (const f of match.fighters) {
      if (f.def.id !== 'bowgun') continue;
      const mx = f.x + f.facing * 40, my = f.y - 62;
      this.charge(g, f, mx, my, t);
      const a = f.action;
      if (a && a.frame < a.def.startup && LOOKS[a.def.id]) this.gather(d, g, a.def.id, a.frame / a.def.startup, mx, my);
    }
    for (const p of match.projectiles) this.trail(d, g, p.def.id, p.x, p.y, Math.sign(p.vx), t);
    this.trapMarks(d, g, match, t);
    this.bursts = this.bursts.filter((b) => b.age < b.life);
    for (const b of this.bursts) { this.burst(d, g, b); b.age++; }
  }

  private charge(g: G, f: Match['fighters'][number], mx: number, my: number, t: number): void {
    if (f.charging && LOOKS[f.charging.id]) {
      const { levels } = SKILLS[f.charging.id].charged!;
      const n = levels.filter((at) => f.charging!.frames >= at).length;
      const c = LOOKS[f.charging.id];
      // Resonance: triangles evenly spaced round the weapon, turning faster and pointing in.
      for (let i = 0; i < n; i++) {
        const a = t * (0.03 + n * 0.012) + (i * 6.283) / n;
        const x = mx - f.facing * 20 + Math.cos(a) * 44, y = my + Math.sin(a) * 30;
        tri(g, i % 2 ? CORE : c.main, x, y, 9, a + 3.14);
        shard(g, c.main, 0.35, x, y, a + 3.14, 8, 26, 2);
      }
      if (n === levels.length) for (let i = 0; i < 4; i++) shard(g, c.accent, 0.9, mx, my, i * 1.57 + (t % 6) * 0.2, 8, 22, 3);
      jag(g, c.main, 0.7, mx, my, 6 + n * 3, t * 0.12);
    }
    if (f.twin) {
      const hot = f.heat >= 5;
      for (let i = 0; i < 2; i++) {
        const a = t * 0.18 + i * 3.14;
        shard(g, hot ? 0xffc24d : 0x3dff9a, 0.55, f.x, f.y - 58, a, 26, 52, 3);
      }
      for (let i = 0; i < 10; i++) g.fillStyle(i < f.heat ? (hot ? 0xffc24d : 0x3dff9a) : 0x445566, i < f.heat ? 0.9 : 0.4).fillCircle(f.x - 27 + i * 6, f.y - 126, 2.5);
    }
    if (f.aura.frames > 0) {
      for (let i = 0; i < 7; i++) shard(g, i % 2 ? 0xff2a55 : 0xff7a2a, 0.4, f.x - 27 + i * 9, f.y, -1.57, 0, 22 + 14 * Math.abs(Math.sin(t * 0.13 + i * 1.7)), 4);
    }
  }

  /** Startup: energy drawn into the muzzle, tighter as release nears. */
  private gather(d: G, g: G, id: string, p: number, x: number, y: number): void {
    const c = LOOKS[id], heavy = id === 'vanquisher';
    const n = heavy ? 12 : 5, reach = (heavy ? 80 : 54) * (1 - p) + 12;
    if (heavy) jag(d, c.shade, 0.55 * p, x, y, 36, p * 2);
    for (let i = 0; i < n; i++) shard(g, i % 3 ? c.main : c.accent, 0.8, x, y, (i * 6.283) / n + p, reach, reach + (heavy ? 30 : 20), heavy ? 4 : 3);
    jag(g, CORE, 0.85 * p, x, y, (heavy ? 16 : 9) * p, -p * 3);
  }

  /** Each shot has its own body: a soft wake, a sharp core and a partner colour. */
  private trail(d: G, g: G, id: string, x: number, y: number, dir: number, t: number): void {
    const c = LOOKS[id];
    if (!c) return;
    const back = dir > 0 ? Math.PI : 0;
    const len = id === 'vanquisher' ? 190 : id === 'hunt_arrow' ? 160 : 108;
    const w = id === 'vanquisher' ? 15 : id === 'shield_cannon' ? 13 : 8;
    shard(d, c.shade, 0.7, x, y, back, -8, len * 1.15, w + 4);
    shard(g, c.main, 0.55, x, y, back, -10, len, w);
    shard(g, CORE, 0.95, x, y, back, -12, len * 0.5, w * 0.3);
    for (let i = 1; i <= 4; i++) {
      const bx = x - dir * i * len * 0.2;
      if (id.startsWith('bg_piercing')) g.fillStyle(i % 2 ? c.accent : c.main, 0.9).fillCircle(bx, y + Math.sin(t * 0.9 + i * 1.6) * 9, 2.5);
      else if (id.startsWith('cross_fire')) { g.lineStyle(2, c.accent, 0.8 - i * 0.15).lineBetween(bx - 5, y - 8, bx + 5, y + 8).lineBetween(bx - 5, y + 8, bx + 5, y - 8); }
      else if (id === 'vanquisher') for (const s of [-1, 1]) shard(g, c.accent, 0.8, bx, y, back + s * 0.55, 8, 34, 3);
      else if (id === 'hunt_arrow') shard(g, c.accent, 0.9, bx, y + (i % 2 ? -8 : 8), back, 0, 20, 2);
      else if (id === 'parabola_cannon') tri(g, i % 2 ? c.accent : c.main, bx, y, 9 - i, t * 0.3 + i);
      else shard(g, c.accent, 0.8, bx, y, back + (i % 2 ? 0.6 : -0.6), 2, 14, 2);
    }
  }

  private trapMarks(d: G, g: G, match: Match, t: number): void {
    const c = LOOKS.parabola_cannon, live = new Map<string, number>();
    for (const e of match.echoes) {
      if (e.skill !== 'parabola_cannon') continue;
      const x = e.x + e.facing * (e.range / 2);
      live.set(`${e.owner}:${Math.round(x)}`, e.y);
      const half = e.range / 2;
      poly(d, c.shade, 0.55, [x - half, e.y, x - half * 0.4, e.y - 13, x + half * 0.5, e.y - 9, x + half, e.y, x + half * 0.3, e.y + 13, x - half * 0.6, e.y + 8]);
      for (let i = 0; i < 6; i++) tri(g, i % 2 ? c.accent : c.main, x + Math.cos(t * 0.06 + i * 1.05) * e.range * 0.45, e.y + Math.sin(t * 0.06 + i * 1.05) * 11, 6, t * 0.1);
    }
    for (const [key, y] of this.traps) {
      if (!live.has(key)) this.bursts.push({ kind: 'column', skill: 'parabola_cannon', x: Number(key.split(':')[1]), y, dir: 1, age: 0, life: 26 });
    }
    this.traps = live;
  }

  private burst(d: G, g: G, b: Burst): void {
    const c = LOOKS[b.skill], p = b.age / b.life, fade = 1 - p, out = 1 - fade * fade;
    const heavy = b.skill === 'vanquisher';
    const aim = b.dir > 0 ? 0 : Math.PI;
    if (b.kind === 'column') {
      poly(d, c.shade, 0.6 * fade, [b.x - 50, b.y, b.x - 26, b.y - 190, b.x + 26, b.y - 190, b.x + 50, b.y]);
      for (const [color, w] of [[c.main, 24], [CORE, 7]]) shard(g, color, fade, b.x, b.y, -1.57, 0, 210, w);
      for (let i = 0; i < 6; i++) shard(g, c.accent, fade, b.x, b.y - 8, -2.9 + i * 0.52, 14 + out * 30, 40 + out * 60, 4);
    } else if (b.kind === 'muzzle') {
      // Defined shapes, never a cloud: a forward blade, two fins and, for heavy shots, a back-blast.
      shard(g, c.main, fade, b.x, b.y, aim, 0, (heavy ? 170 : 100) * (0.5 + out), (heavy ? 20 : 12) * fade);
      shard(g, CORE, fade, b.x, b.y, aim, 0, heavy ? 100 : 56, 6 * fade);
      for (const s of [-1, 1]) shard(g, c.accent, fade, b.x, b.y, aim + s * (heavy ? 1.9 : 1.2), 6, 52 + out * (heavy ? 70 : 34), 7 * fade);
      if (heavy) for (const s of [-0.35, 0, 0.35]) shard(d, c.shade, fade, b.x - b.dir * 30, b.y, aim + Math.PI + s, out * 20, 60 + out * 90, 9 * fade);
    } else {
      // Dissonance: uneven angles, dark splinters thrown against the bright ones.
      const n = heavy ? 13 : b.skill === 'parabola_cannon' ? 9 : 6;
      const reach = heavy ? 140 : n === 9 ? 100 : 76;
      if (heavy && b.age < 3) jag(d, c.shade, 0.6, b.x, b.y, 120, b.age);
      for (let i = 0; i < n; i++) {
        const a = i * 2.4 + b.skill.length;
        const r = reach * (i % 3 === 0 ? 1 : 0.6);
        shard(d, c.shade, 0.85 * fade, b.x, b.y, a + 0.3, out * r * 0.6, out * r + 16, 5 * fade);
        shard(g, i % 3 ? c.main : c.accent, fade, b.x, b.y, a, out * r * 0.4, out * r + 14, (heavy ? 9 : 6) * fade);
      }
      if (b.skill.startsWith('cross_fire')) for (const a of [0.78, 2.36]) shard(g, CORE, fade, b.x, b.y, a, -34, 34, 4 * fade);
      if (b.skill === 'hunt_dagger') for (let i = 0; i < 7; i++) shard(g, c.main, fade, b.x, b.y, -2.2 + i * 0.3, 30, 52, 9 * fade);
      if (b.skill === 'hunt_shield') for (let i = 0; i < 6; i++) tri(g, c.accent, b.x + Math.cos(i * 1.05) * out * 30, b.y + Math.sin(i * 1.05) * out * 30, 7 * fade + 2, i);
      jag(g, CORE, fade * fade, b.x, b.y, heavy ? 46 : 22, b.age * 0.2);
    }
  }
}
