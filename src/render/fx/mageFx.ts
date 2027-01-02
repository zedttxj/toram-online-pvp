/**
 * Effects for Magic: Impact, Lances, Storm and Enchanted Barrier. Cosmetic only: everything is read
 * from the match (action frame, storm age, barrier HP, projectiles) and nothing is written back.
 *
 * Timing rules:
 * - Buildup follows the action frame, so an interrupted cast leaves nothing behind.
 * - Releases and impacts are started by match events and aged by `clock`, which stands still
 *   during hit-stop, so the freeze frame holds the flash.
 * Design and references: docs/skills/mage-skill-design-and-vfx.md.
 */
import { camShake } from '../camera';
import * as Phaser from 'phaser';
import { FLOOR_Y } from '../../config';
import type { Fighter } from '../../core/Fighter';
import type { Match, Projectile } from '../../core/Match';
import { SKILLS } from '../../data/skills';
import type { GameEvent } from '../../core/types';
import { clamp, crescent, easeOut, type Ink, type Layers, lerp, noise, shard } from './brush';

const TAU = Math.PI * 2;
type G = Phaser.GameObjects.Graphics;

/** Five steps from shadow to highlight. `core` (near white) is kept for release and impact. */
interface Tone { deep: number; mid: number; light: number; accent: number; core: number }
interface Palette { impact: Tone; lances: Tone; storm: Tone; barrier: Tone }

const tone = (deep: number, mid: number, light: number, accent: number, core = 0xffffff): Tone => ({ deep, mid, light, accent, core });
/** Index 0 is the player, 1 the opponent: the rival keeps the same shapes in warm colours. */
const PALETTES: [Palette, Palette] = [
  {
    impact: tone(0x2a0f66, 0x8a3dff, 0xd08bff, 0xff6fe0),
    lances: tone(0x10247a, 0x2f6bff, 0x6fd6ff, 0x9b7bff),
    storm: tone(0x1c0f52, 0x6a3cf0, 0x56dcf0, 0xc07cff),
    barrier: tone(0x0a2a66, 0x3c92ff, 0xa4e6ff, 0xffd66b),
  },
  {
    impact: tone(0x5a0a2e, 0xe0306a, 0xff8fb0, 0xffa04a),
    lances: tone(0x6a1020, 0xff4a4a, 0xffa27a, 0xff5cc8),
    storm: tone(0x4a0a3a, 0xd8288c, 0xff9a62, 0xff6fd0),
    barrier: tone(0x5a1440, 0xff5ca8, 0xffc2dc, 0xffc25a),
  },
];

/** Brush colours for a tone, built once; `lit` swaps the body for the accent. */
const INKS = new Map<Tone, { plain: Ink; lit: Ink }>(PALETTES.flatMap((p) => Object.values(p)).map((t: Tone) => {
  const plain: Ink = { rim: t.deep, body: t.mid, inner: t.light, edge: t.light, core: t.core };
  return [t, { plain, lit: { ...plain, body: t.accent } }];
}));

/** A soft radial light, drawn once. Sprites of it give the gradients that flat triangles cannot. */
const GLOW = 'mageGlow';

/** Reuses its sprites every frame, so drawing light allocates nothing after warm-up. */
class Lamps {
  private readonly list: Phaser.GameObjects.Image[] = [];
  private used = 0;

  constructor(private readonly scene: Phaser.Scene, private readonly depth: number) {}

  add(x: number, y: number, rx: number, ry: number, color: number, alpha: number, turn = 0): void {
    if (alpha <= 0.02 || rx < 1) return;
    let img = this.list[this.used];
    if (!img) this.list.push(img = this.scene.add.image(0, 0, GLOW).setDepth(this.depth).setBlendMode('ADD'));
    this.used++;
    img.setVisible(true).setPosition(x, y).setDisplaySize(rx * 2, ry * 2).setTint(color).setAlpha(Math.min(1, alpha)).setRotation(turn);
  }

  flush(): void {
    for (let i = this.used; i < this.list.length; i++) this.list[i].setVisible(false);
    this.used = 0;
  }
}

/** Elliptical arc from straight segments. */
function arc(g: G, cx: number, cy: number, rx: number, ry: number, from: number, to: number, width: number, color: number, alpha: number): void {
  if (alpha <= 0.02 || rx < 1) return;
  g.lineStyle(width, color, alpha);
  const steps = Math.max(4, Math.ceil(Math.abs(to - from) * 7));
  let px = cx + Math.cos(from) * rx;
  let py = cy + Math.sin(from) * ry;
  for (let i = 1; i <= steps; i++) {
    const a = from + ((to - from) * i) / steps;
    const x = cx + Math.cos(a) * rx;
    const y = cy + Math.sin(a) * ry;
    g.lineBetween(px, py, x, y);
    px = x;
    py = y;
  }
}

/** A filled half ellipse standing on the floor line. */
function dome(g: G, cx: number, cy: number, rx: number, ry: number, color: number, alpha: number): void {
  if (alpha <= 0.01 || rx < 1) return;
  g.fillStyle(color, alpha);
  for (let i = 0; i < 24; i++) {
    const a = Math.PI + (Math.PI * i) / 24;
    const b = Math.PI + (Math.PI * (i + 1)) / 24;
    g.fillTriangle(cx, cy, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, cx + Math.cos(b) * rx, cy + Math.sin(b) * ry);
  }
}

/** A faceted crystal standing at (x, y) and pointing along `turn`: dark body, lit side, bright spine. */
function crystal(g: G, x: number, y: number, turn: number, length: number, width: number, t: Tone, alpha: number): void {
  if (alpha <= 0.02 || length < 1) return;
  const dx = Math.cos(turn);
  const dy = Math.sin(turn);
  const tipX = x + dx * length;
  const tipY = y + dy * length;
  const sx = x + dx * length * 0.3;
  const sy = y + dy * length * 0.3;
  g.fillStyle(t.mid, alpha).fillTriangle(tipX, tipY, sx - dy * width, sy + dx * width, x, y);
  g.fillStyle(t.light, alpha).fillTriangle(tipX, tipY, sx + dy * width, sy - dx * width, x, y);
  g.lineStyle(1.5, t.core, alpha * 0.9).lineBetween(x, y, tipX, tipY);
}

/** A magic sigil: two rings, a rotating hexagram and tick marks, squashed to lie on a plane. */
function sigil(g: G, x: number, y: number, rx: number, ry: number, turn: number, t: Tone, alpha: number): void {
  if (alpha <= 0.02 || rx < 3) return;
  arc(g, x, y, rx, ry, 0, TAU, 2.5, t.light, alpha);
  arc(g, x, y, rx * 0.72, ry * 0.72, 0, TAU, 1.5, t.mid, alpha);
  g.lineStyle(1.5, t.light, alpha * 0.85);
  for (let i = 0; i < 6; i++) {
    const a = turn + (i * TAU) / 6;
    const b = a + (TAU * 2) / 6;
    g.lineBetween(x + Math.cos(a) * rx * 0.72, y + Math.sin(a) * ry * 0.72, x + Math.cos(b) * rx * 0.72, y + Math.sin(b) * ry * 0.72);
  }
  for (let i = 0; i < 12; i++) {
    const a = -turn * 1.6 + (i * TAU) / 12;
    g.lineStyle(i % 3 ? 2 : 4, t.accent, alpha)
      .lineBetween(x + Math.cos(a) * rx * 0.84, y + Math.sin(a) * ry * 0.84, x + Math.cos(a) * rx * 0.94, y + Math.sin(a) * ry * 0.94);
  }
}

/** A magic spear pointing along `dir`: barbed head, collar and tapering shaft. */
function spear(g: G, glow: G, x: number, y: number, dir: number, size: number, t: Tone, alpha: number): void {
  if (alpha <= 0.02) return;
  const at = (along: number) => x + dir * along * size;
  const tri = (pen: G, color: number, a: number, x0: number, y0: number, x1: number, y1: number, x2: number, y2: number) =>
    pen.fillStyle(color, a).fillTriangle(at(x0), y + y0 * size, at(x1), y + y1 * size, at(x2), y + y2 * size);
  for (const side of [1, -1]) {
    tri(g, t.deep, alpha, 50, 0, 2, side * 15, 10, 0); // silhouette, so it reads against any arena
    tri(g, side < 0 ? t.light : t.mid, alpha, 46, 0, 6, side * 11, 12, 0);
    tri(g, t.mid, alpha, 14, 0, -8, side * 13, 2, 0); // barbs
    tri(g, t.light, alpha, 2, 0, -18, side * 7, -8, 0);
    tri(g, t.deep, alpha, 12, side * 1, -54, 0, 12, side * 4);
    tri(g, t.mid, alpha, 12, 0, -46, 0, 12, side * 2.5);
  }
  tri(glow, t.core, alpha * 0.95, 48, 0, 12, -2.5, 12, 2.5);
  glow.lineStyle(2 * size, t.core, alpha * 0.8).lineBetween(at(12), y, at(-38), y);
}

type Kind = 'burst' | 'muzzle' | 'shatter' | 'spark' | 'ripple' | 'break' | 'fade';
interface Shot { kind: Kind; x: number; y: number; dir: number; owner: 0 | 1; born: number; life: number }

const LIFE: Record<Kind, number> = { burst: 46, muzzle: 14, shatter: 26, spark: 14, ripple: 24, break: 44, fade: 20 };

/** What was on screen last frame, to notice the barrier appearing, moving, taking damage or breaking. */
interface Ward { x: number; hp: number; born: number; hurt: number; healed: number }

export class MageFx {
  private readonly layers: Layers;
  private readonly back: G;
  private readonly body: G;
  private readonly glow: G;
  private readonly under: Lamps;
  private readonly over: Lamps;
  private readonly shots: Shot[] = [];
  private clock = 0;
  private readonly wards: (Ward | null)[] = [null, null];
  /** Where each lance left from, for the length of its trail. */
  private readonly origins = new WeakMap<Projectile, number>();

  constructor(private readonly scene: Phaser.Scene) {
    if (!scene.textures.exists(GLOW)) {
      const canvas = scene.textures.createCanvas(GLOW, 128, 128)!;
      const ctx = canvas.context;
      const fill = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      fill.addColorStop(0, 'rgba(255,255,255,1)');
      fill.addColorStop(0.3, 'rgba(255,255,255,0.55)');
      fill.addColorStop(0.65, 'rgba(255,255,255,0.14)');
      fill.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = fill;
      ctx.fillRect(0, 0, 128, 128);
      canvas.refresh();
    }
    // Fighters are at depth 10: `back` passes behind them, `body` and `glow` in front.
    this.back = scene.add.graphics().setDepth(9);
    this.body = scene.add.graphics().setDepth(14);
    this.glow = scene.add.graphics().setDepth(15).setBlendMode(Phaser.BlendModes.ADD);
    this.layers = { back: this.back, body: this.body, glow: this.glow };
    this.under = new Lamps(scene, 9);
    this.over = new Lamps(scene, 15);
  }

  /** Once per simulation tick, after the match has stepped. `frozen`: the step was spent in hit-stop. */
  tick(frozen: boolean): void {
    if (!frozen) this.clock++;
  }

  private add(kind: Kind, x: number, y: number, dir: number, owner: 0 | 1): void {
    this.shots.push({ kind, x, y, dir, owner, born: this.clock, life: LIFE[kind] });
  }

  play(e: GameEvent): void {
    if (e.type === 'slash' && e.src.skill === 'magic_impact') {
      this.add('burst', e.x, e.y, e.facing, e.src.id);
      camShake(this.scene, 150, 0.006);
    } else if (e.type === 'cast' && e.src.skill === 'magic_lances') {
      this.add('muzzle', e.x, e.y, e.dir, e.src.id);
      camShake(this.scene, 60, 0.002);
    } else if (e.type === 'hit' && e.src.skill === 'magic_lances') {
      this.add('shatter', e.x, e.y, e.dir, e.src.id);
      camShake(this.scene, 110, 0.004);
    } else if (e.type === 'hit' && (e.src.skill === 'magic_impact' || e.src.skill === 'magic_storm')) {
      this.add('spark', e.x, e.y, e.dir, e.src.id);
    }
  }

  /** Draws the whole frame from the match. */
  sync(match: Match): void {
    this.back.clear();
    this.body.clear();
    this.glow.clear();
    for (const f of match.fighters) {
      this.casting(f);
      this.storm(f);
      this.ward(f, match.fighters[1 - f.id]);
    }
    for (const p of match.projectiles) if (p.def.id === 'magic_lances') this.lance(p);
    // Finished effects are removed in place, without building a new list each frame.
    let kept = 0;
    for (const s of this.shots) {
      if (this.clock - s.born >= s.life) continue;
      this.shots[kept++] = s;
      this.shot(s, this.clock - s.born);
    }
    this.shots.length = kept;
    this.under.flush();
    this.over.flush();
  }

  private casting(f: Fighter): void {
    const a = f.action;
    if (!a || f.hp <= 0 || f.def.id !== 'mage') return;
    const pal = PALETTES[f.id];
    const k = a.frame / a.def.startup;
    if (a.def.id === 'magic_impact' && a.frame < a.def.startup) this.compress(f.x, f.y, k, a.frame, pal.impact);
    else if (a.def.id === 'magic_lances') this.forge(f, a.frame, a.shotsFired, pal.lances);
    else if (a.def.id === 'magic_storm' && a.frame < a.def.startup) this.summon(f, a.areaX, k, a.frame, pal.storm);
    else if (a.def.id === 'enchanted_barrier' && a.frame < a.def.startup) this.invoke(f.x, f.y, k, a.frame, pal.barrier);
  }

  /** Impact, frames 0-7: energy is crushed into the caster before it lets go. */
  private compress(x: number, y: number, k: number, frame: number, t: Tone): void {
    const cy = y - 58;
    this.under.add(x, cy, 120 - 60 * k, 120 - 60 * k, t.mid, 0.35 + 0.45 * k);
    this.over.add(x, cy, 14 + 26 * k, 14 + 26 * k, t.light, k);
    sigil(this.back, x, y, 40 + 55 * k, 9 + 11 * k, frame * 0.2, t, 0.9);
    for (let i = 0; i < 3; i++) {
      const u = 1 - ((k + i / 3) % 1);
      arc(this.glow, x, cy, 22 + 100 * u, 18 + 84 * u, 0, TAU, 1 + 3 * (1 - u), i ? t.mid : t.light, (1 - u) * 0.9);
    }
    for (let i = 0; i < 22; i++) {
      const a = noise(i) * TAU;
      const far = (1 - k) * (0.6 + noise(i + 40)) * 120 + 12;
      shard(this.glow, x + Math.cos(a) * far, cy + Math.sin(a) * far * 0.8, a, 10 + 26 * (1 - k), 2, i % 3 ? t.light : t.accent, 0.4 + 0.6 * k);
    }
  }

  private burst(s: Shot, age: number): void {
    const t = PALETTES[s.owner].impact;
    const { x } = s;
    const cy = s.y - 3;
    const floor = FLOOR_Y;
    // Real reach of the skill: the ground wave ends here.
    const reach = SKILLS.magic_impact.range;
    const grow = easeOut(age / 9);
    const fade = 1 - clamp((age - 10) / 22);
    // Hit-stop holds the first of these frames, so both fighters have to stay readable through it.
    if (age < 4) {
      this.over.add(x, cy, 105, 85, t.light, 0.7 - age * 0.15);
      this.over.add(x, cy, 34, 34, t.core, 0.9 - age * 0.2);
      for (let i = 0; i < 4; i++) shard(this.glow, x, cy, (i * Math.PI) / 4, 250 - age * 40, 5 - age, t.core, 0.85 - age * 0.18);
    }
    this.under.add(x, cy, 90 + 110 * grow, 80 + 90 * grow, t.mid, fade * 0.75);
    this.over.add(x, cy, 60, 60, t.accent, fade * 0.6);
    // The dome: translucent body behind the fighters, hard bright rim in front.
    const rx = 24 + (reach - 20) * grow;
    const ry = 24 + 120 * grow;
    dome(this.back, x, floor, rx, ry, t.deep, 0.42 * fade);
    dome(this.back, x, floor, rx * 0.8, ry * 0.8, t.mid, 0.22 * fade);
    arc(this.body, x, floor, rx, ry, Math.PI, TAU, 7 * fade + 1, t.mid, fade * 0.8);
    arc(this.glow, x, floor, rx, ry, Math.PI, TAU, 3 * fade, t.core, fade);
    // Spikes of light, longest sideways: the force goes outward along the ground.
    for (let i = 0; i < 26; i++) {
      const a = Math.PI + (Math.PI * (i + noise(i) * 0.7)) / 26;
      const flat = 1 + Math.abs(Math.cos(a)) * 0.45;
      const far = (34 + 96 * noise(i + 7)) * grow * flat + age * 1.6;
      const len = (30 + 62 * noise(i + 19)) * flat * (1 - clamp((age - 4) / 20));
      shard(i % 4 ? this.glow : this.body, x + Math.cos(a) * far, cy + 20 + Math.sin(a) * far * 0.85, a, len, 2 + 4 * noise(i + 3), [t.mid, t.light, t.accent, t.core][i % 4], fade);
    }
    // Ground wave and the crystals it throws up, one after another going outward.
    const wave = easeOut(age / 12);
    for (const [w, color, a] of [[9, t.mid, 0.6], [3, t.core, 1]] as const) {
      arc(this.glow, x, floor + 2, 20 + (reach - 20) * wave, 5 + 17 * wave, 0, TAU, w * (1 - clamp(age / 24)), color, a * (1 - clamp(age / 24)));
    }
    for (const dir of [1, -1]) {
      for (let i = 0; i < 5; i++) {
        const local = age - i * 1.6;
        if (local < 0) continue;
        const height = (26 + 34 * noise(i + (dir > 0 ? 50 : 60))) * easeOut(local / 5) * (1 - clamp((local - 18) / 14));
        crystal(this.body, x + dir * (30 + i * 24), floor + 3, -Math.PI / 2 + dir * (0.22 + i * 0.09), height, 7, t, 1 - clamp((local - 22) / 12));
      }
      crescent(this.layers, x + dir * 20, floor - 26, 26 + (reach - 40) * wave, 30, 0, dir > 0 ? -1.2 : Math.PI + 1.2, dir * 1.7, 16, fade, false, INKS.get(t)!.plain);
    }
    // Aftermath: thrown chips fall, the floor stays lit, motes rise.
    for (let i = 0; i < 18; i++) {
      const vx = (noise(i + 80) - 0.5) * 11;
      const vy = -3 - 6 * noise(i + 90);
      const px = x + vx * age;
      const py = Math.min(floor, floor - 20 + vy * age + 0.3 * age * age);
      shard(this.body, px, py, age * 0.3 * (i % 2 ? 1 : -1) + i, 9, 3, i % 3 ? t.deep : t.mid, 1 - clamp((age - 26) / 18));
    }
    const linger = 1 - clamp((age - 14) / 30);
    this.under.add(x, floor, reach, 20, t.mid, linger * 0.7);
    for (let i = 0; i < 12; i++) {
      const u = clamp((age - 8 - noise(i) * 10) / 26);
      if (u > 0 && u < 1) shard(this.glow, x + (noise(i + 11) - 0.5) * reach * 1.7, floor - 6 - u * 70, -Math.PI / 2, 9, 1.6, i % 2 ? t.light : t.accent, 1 - u);
    }
  }

  /** Lances: a sigil behind the caster and three spears built one at a time, each leaving in turn. */
  private forge(f: Fighter, frame: number, fired: number, t: Tone): void {
    const a = f.action!;
    const dir = f.facing;
    const open = clamp(frame / 8) * (1 - clamp((frame - a.def.startup - a.def.active) / 10));
    const x = f.x - dir * 48;
    const y = f.y - 76;
    this.under.add(x, y, 62, 92, t.mid, open * 0.6);
    sigil(this.back, x, y, 26 * open, 70 * open, frame * 0.09 * dir, t, open);
    const slots = [[-42, -68], [-80, -24], [-58, 22]] as const;
    for (let i = fired; i < 3; i++) {
      const born = clamp((frame - 2 - i * 7) / 11);
      if (born <= 0) continue;
      const sx = f.x + dir * slots[i][0];
      const sy = f.y - 64 + slots[i][1] + Math.sin(frame / 7 + i * 2) * 2;
      // Energy streams into the point where the spear is forming.
      for (let n = 0; n < 7; n++) {
        const ang = noise(n + i * 9) * TAU;
        const far = (1 - born) * 56 + 4;
        shard(this.glow, sx + Math.cos(ang) * far, sy + Math.sin(ang) * far, ang, 13, 1.8, t.light, 1 - born * 0.8);
      }
      this.over.add(sx + dir * 6, sy, 44 * born, 22 * born, t.mid, 0.75);
      // The next spear out burns brighter.
      if (i === fired && born >= 1) this.over.add(sx + dir * 20, sy, 20, 14, t.core, 0.45 + 0.25 * Math.sin(frame / 2));
      spear(this.body, this.glow, sx, sy, dir, 1.25 * easeOut(born), t, born);
    }
  }

  private muzzle(s: Shot, age: number): void {
    const t = PALETTES[s.owner].lances;
    const u = age / s.life;
    this.over.add(s.x, s.y, 66, 42, t.core, 1 - u * 1.6);
    this.over.add(s.x, s.y, 100, 60, t.mid, (1 - u) * 0.8);
    // A ring flattened across the line of fire, and recoil streaks thrown backward.
    arc(this.glow, s.x + s.dir * 4, s.y, 8 + 14 * u, 22 + 42 * easeOut(u), 0, TAU, 4 * (1 - u), t.light, 1 - u);
    for (let i = 0; i < 10; i++) {
      const spread = (noise(i + 4) - 0.5) * 1.7;
      const turn = (s.dir > 0 ? Math.PI : 0) + spread;
      const far = 12 + age * (4 + 5 * noise(i));
      shard(this.glow, s.x + Math.cos(turn) * far, s.y + Math.sin(turn) * far, turn, 26 * (1 - u), 2.5, i % 2 ? t.light : t.accent, 1 - u);
    }
  }

  private lance(p: Projectile): void {
    const t = PALETTES[p.owner].lances;
    const dir = Math.sign(p.vx) || 1;
    if (!this.origins.has(p)) this.origins.set(p, p.x - p.vx);
    const travelled = Math.abs(p.x - this.origins.get(p)!);
    const trail = Math.min(170, travelled + 20);
    this.over.add(p.x - dir * trail * 0.35, p.y, trail * 0.65, 17, t.mid, 0.85);
    this.over.add(p.x + dir * 18, p.y, 34, 22, t.light, 0.8);
    // Two ribbons wound round the shaft. Their phase comes from position, so they hold in hit-stop.
    for (const [shift, color] of [[0, t.light], [Math.PI, t.accent]] as const) {
      let px = p.x;
      let py = p.y;
      for (let i = 1; i <= 24; i++) {
        const u = i / 24;
        const x = p.x - dir * trail * u;
        const y = p.y + Math.sin((p.x - dir * trail * u) / 17 + shift) * 13 * Math.sin(Math.PI * Math.min(1, u * 1.3));
        this.glow.lineStyle(4.5 * (1 - u) + 0.5, color, 1 - u).lineBetween(px, py, x, y);
        px = x;
        py = y;
      }
    }
    shard(this.back, p.x - dir * trail * 0.5, p.y, dir > 0 ? 0 : Math.PI, trail, 6, t.deep, 0.75);
    spear(this.body, this.glow, p.x, p.y, dir, 1.6, t, 1);
  }

  private shatter(s: Shot, age: number): void {
    const t = PALETTES[s.owner].lances;
    const u = age / s.life;
    if (age < 6) {
      this.over.add(s.x, s.y, 90, 90, t.core, 1 - age * 0.13);
      for (const turn of [-0.12, Math.PI / 2 - 0.12]) shard(this.glow, s.x, s.y, turn, 190 - age * 18, 6 - age * 0.6, t.core, 1 - age * 0.12);
    }
    this.over.add(s.x, s.y, 80, 80, t.mid, (1 - u) * 0.8);
    // The spear bursts through: most splinters carry on forward.
    for (let i = 0; i < 16; i++) {
      const turn = (s.dir > 0 ? 0 : Math.PI) + (noise(i + 31) - 0.5) * (i < 11 ? 1.6 : 5.6);
      const far = 6 + easeOut(u) * (30 + 80 * noise(i + 2));
      const px = s.x + Math.cos(turn) * far;
      const py = s.y + Math.sin(turn) * far + age * age * 0.05;
      crystal(this.body, px, py, turn, (10 + 18 * noise(i + 6)) * (1 - u), 4, t, 1 - u * u);
    }
    arc(this.glow, s.x, s.y, 10 + 24 * easeOut(u), 18 + 46 * easeOut(u), 0, TAU, 3 * (1 - u), t.light, 1 - u);
  }

  private spark(s: Shot, age: number): void {
    const t = PALETTES[s.owner].storm;
    const u = age / s.life;
    this.over.add(s.x, s.y, 46, 46, t.light, (1 - u) * 0.9);
    for (let i = 0; i < 5; i++) {
      const turn = i * 1.26 + noise(i) + s.born;
      shard(this.glow, s.x + Math.cos(turn) * u * 40, s.y + Math.sin(turn) * u * 40, turn, 34 * (1 - u), 3, i ? t.light : t.core, 1 - u);
    }
  }

  /** Storm cast: the ground is marked where it will rise, and power runs there from the caster. */
  private summon(f: Fighter, x: number, k: number, frame: number, t: Tone): void {
    const radius = SKILLS.magic_storm.storm!.radius;
    this.under.add(x, FLOOR_Y, radius * 1.3 * k, 34, t.mid, k * 0.8);
    sigil(this.back, x, FLOOR_Y, radius * easeOut(k), 16 * easeOut(k), frame * 0.12, t, k);
    for (let i = 0; i < 9; i++) {
      const u = (frame / 18 + noise(i)) % 1;
      const px = x + (noise(i + 20) - 0.5) * radius * 1.7 * (1 - u);
      shard(this.glow, px, FLOOR_Y - u * 110 * k, -Math.PI / 2, 22, 2, i % 2 ? t.light : t.accent, k * (1 - u));
    }
    // A thread of energy arcing from the staff to the mark.
    const sx = f.x + f.facing * 34;
    const sy = f.y - 100;
    for (let i = 0; i < 8; i++) {
      const u = (k * 1.4 - i * 0.06);
      if (u <= 0 || u >= 1) continue;
      shard(this.glow, lerp(sx, x, u), lerp(sy, FLOOR_Y - 20, u) - Math.sin(u * Math.PI) * 60, Math.atan2(FLOOR_Y - sy, x - sx), 18, 4 - i * 0.4, t.light, 1 - i * 0.1);
    }
  }

  private storm(owner: Fighter): void {
    const s = owner.storm;
    if (!s) return;
    const t = PALETTES[owner.id].storm;
    const { duration, interval, radius } = s.def.storm!;
    const { x, age } = s;
    const rise = easeOut(age / 14);
    const end = 1 - clamp((duration - age) / 30);
    const fade = 1 - end;
    // 0..1 between ticks. Ticks land when age is a multiple of the interval, as in Match.
    const phase = (age % interval) / interval;
    const ticked = age >= interval;
    const hit = ticked ? 1 - clamp(phase * interval / 10) : 0;
    const coming = clamp((phase - 0.6) / 0.4);
    const squeeze = 1 - 0.16 * hit;

    this.under.add(x, FLOOR_Y - 50, radius * 1.5, 110, t.mid, fade * rise * (0.4 + 0.3 * hit));
    this.back.fillStyle(t.deep, 0.5 * fade * rise).fillEllipse(x, FLOOR_Y + 2, radius * 2 * rise, 34 * rise);
    // The true edge of the pull.
    arc(this.body, x, FLOOR_Y + 2, radius * rise, 17 * rise, 0, TAU, 2.5, t.light, 0.85 * fade);
    // Spiral arms on the floor, wound so their motion reads as inward.
    for (let arm = 0; arm < 5; arm++) {
      let px = 0;
      let py = 0;
      for (let i = 0; i <= 14; i++) {
        const u = i / 14;
        const a = (arm * TAU) / 5 + age * 0.11 + u * 2.6;
        const r = radius * (1 - u * 0.92) * rise;
        const nx = x + Math.cos(a) * r;
        const ny = FLOOR_Y + 2 + Math.sin(a) * r * 0.18;
        if (i) this.glow.lineStyle(1 + 3 * u, arm % 2 ? t.mid : t.light, fade * (0.35 + 0.6 * u)).lineBetween(px, py, nx, ny);
        px = nx;
        py = ny;
      }
    }
    // A translucent column gives the funnel a body, without hiding who is inside.
    for (let i = 0; i < 5; i++) {
      const h = i / 4;
      this.under.add(x + Math.sin(age / 11 + i * 1.7) * 9, FLOOR_Y - 14 - h * 135 * rise, (34 + radius * 0.8 * h) * squeeze, 30, i % 2 ? t.accent : t.mid, 0.5 * fade * rise);
    }
    this.over.add(x, FLOOR_Y, 34, 12, t.core, 0.55 * fade);
    // The funnel: stacked ribbons, wider higher up, back halves behind whoever is inside.
    for (let i = 0; i < 7; i++) {
      const h = i / 6;
      const r = (26 + radius * 0.82 * h) * squeeze * rise;
      const turn = age * (0.24 - h * 0.09) + i * 2.3;
      const y = FLOOR_Y - 8 - h * 128 * rise + Math.sin(age / 9 + i) * 4;
      const set = i % 3 === 1 ? INKS.get(t)!.lit : INKS.get(t)!.plain;
      const cx = x + Math.sin(age / 13 + i) * 7 * h;
      const tilt = (noise(i) - 0.5) * 0.24;
      crescent(this.layers, cx, y, r, r * 0.24, tilt, turn, 3.9, 19 - h * 4 + 6 * hit, fade * 0.95, true, set);
      // A thin second strand on the opposite side fills the gaps.
      crescent(this.layers, cx, y - 8, r * 0.82, r * 0.2, tilt, turn + Math.PI, 2.2, 7, fade * 0.75, true, set);
    }
    // Streaks and rubble dragged from the rim toward the centre.
    for (let i = 0; i < 20; i++) {
      const u = (age / (26 + 18 * noise(i)) + noise(i + 100)) % 1;
      const side = i % 2 ? 1 : -1;
      const far = radius * (1.45 - 1.3 * u * u) * rise;
      const px = x + side * far;
      const py = FLOOR_Y - 6 - 105 * noise(i + 120) * (1 - 0.5 * u);
      const a = Math.sin(Math.PI * u) * fade;
      shard(this.glow, px, py, side > 0 ? Math.PI : 0, 12 + 38 * u, 2.2, i % 3 ? t.light : t.accent, a);
      if (i < 7) shard(this.body, px - side * 10, py + 8, age * 0.2 + i, 8, 4, t.deep, a);
    }
    if (coming > 0 && age + interval * (1 - phase) <= duration) {
      // Warning before each tick: a ring closing on the centre.
      arc(this.glow, x, FLOOR_Y + 2, radius * (1 - 0.9 * coming), 17 * (1 - 0.9 * coming), 0, TAU, 2 + 3 * coming, t.core, coming);
    }
    if (hit > 0) {
      this.over.add(x, FLOOR_Y - 55, 24 + 16 * hit, 105, t.light, hit * 0.7 * fade);
      this.over.add(x, FLOOR_Y, radius, 26, t.core, hit * 0.8 * fade);
      shard(this.glow, x, FLOOR_Y - 72, -Math.PI / 2, 210, 7 * hit, t.core, 0.85 * hit * fade);
      for (let i = 0; i < 10; i++) {
        const a = Math.PI + (Math.PI * (i + 0.5)) / 10;
        const far = 16 + (1 - hit) * 70;
        shard(this.glow, x + Math.cos(a) * far, FLOOR_Y - 14 + Math.sin(a) * far, a, 32 * hit, 3, i % 2 ? t.accent : t.light, hit * fade);
      }
    }
    // The last half second lets the ribbons fly apart.
    if (end > 0) {
      for (let i = 0; i < 14; i++) {
        const a = noise(i + 7) * TAU;
        const far = 20 + end * 150 * noise(i + 8);
        shard(this.glow, x + Math.cos(a) * far, FLOOR_Y - 60 + Math.sin(a) * far * 0.7, a + 1.2, 24 * fade, 3, t.light, fade);
      }
    }
  }

  /** Barrier cast: a sigil opens underfoot and light climbs toward where the crest will sit. */
  private invoke(x: number, y: number, k: number, frame: number, t: Tone): void {
    const radius = SKILLS.enchanted_barrier.barrier!.radius;
    sigil(this.back, x, y, radius * easeOut(k), 17 * easeOut(k), -frame * 0.14, t, k);
    this.under.add(x, y - 10, radius * k, 40, t.mid, k);
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6 + frame * 0.05;
      const px = x + Math.cos(a) * radius * 0.92;
      const py = y + Math.sin(a) * 15;
      crystal(Math.sin(a) < 0 ? this.back : this.body, px, py, -Math.PI / 2, 40 * easeOut(k * 1.4 - i * 0.07), 7, t, k);
      shard(this.glow, lerp(px, x, k * k), lerp(py - 30, y - 165, k * k), Math.atan2(-135, x - px), 26, 3, t.light, k);
    }
  }

  private ward(f: Fighter, foe: Fighter): void {
    const b = f.barrier;
    let seen = this.wards[f.id];
    const side = foe.x >= (b?.x ?? f.x) ? 1 : -1;
    if (seen && (!b || Math.abs(b.x - seen.x) > 1)) {
      // Gone: it either broke (no barrier) or was moved.
      this.add(b ? 'fade' : 'break', seen.x, FLOOR_Y, side, f.id);
      if (!b) camShake(this.scene, 180, 0.006);
      seen = this.wards[f.id] = null;
    }
    if (!b) return;
    if (!seen) seen = this.wards[f.id] = { x: b.x, hp: b.hp, born: this.clock, hurt: -99, healed: -99 };
    if (b.hp < seen.hp - 0.5) {
      seen.hurt = this.clock;
      this.add('ripple', b.x + side * b.radius * 0.86, FLOOR_Y - 74, side, f.id);
    } else if (b.hp > seen.hp + 0.5) seen.healed = this.clock;
    seen.hp = b.hp;

    const t = PALETTES[f.id].barrier;
    const full = SKILLS.enchanted_barrier.barrier!.hp;
    const left = clamp(b.hp / full);
    const age = this.clock - seen.born;
    const up = easeOut(age / 16);
    const hurt = 1 - clamp((this.clock - seen.hurt) / 14);
    const x = b.x;
    const floor = FLOOR_Y + 1;
    const rx = b.radius;
    const ry = 168;
    // A worn barrier is thinner and less steady.
    const solid = (0.55 + 0.45 * left) * (left < 0.3 ? 0.75 + 0.25 * Math.sin(this.clock / 3) : 1);

    this.under.add(x, floor - 60, rx * 1.35, 120, t.mid, 0.3 * solid + 0.4 * hurt);
    sigil(this.back, x, floor, rx, 18, this.clock * 0.012, t, 0.85 * solid);
    dome(this.back, x, floor, rx * up, ry * up, t.deep, 0.3 * solid);
    dome(this.back, x, floor, rx * 0.8 * up, ry * 0.82 * up, t.mid, 0.1 * solid);
    // Thick rim: dark outline, colour, then a fine highlight.
    arc(this.body, x, floor, rx * up, ry * up, Math.PI, TAU, 7, t.deep, 0.55 * solid);
    arc(this.body, x, floor, rx * up, ry * up, Math.PI, TAU, 3.5, t.mid, solid);
    arc(this.glow, x, floor, (rx - 3) * up, (ry - 3) * up, Math.PI, TAU, 1.5, t.light, solid);
    // Ribs turn slowly round the dome; those on the far side stay behind the fighters.
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6 + this.clock * 0.008;
      const w = Math.cos(a) * rx * up;
      const front = Math.sin(a) > 0;
      arc(front ? this.glow : this.back, x, floor, Math.max(1.5, Math.abs(w)), ry * up, w >= 0 ? -Math.PI / 2 : Math.PI, w >= 0 ? 0 : Math.PI * 1.5, front ? 1.6 : 1.2, t.light, (front ? 0.5 : 0.4) * solid);
    }
    for (const h of [0.45, 0.76]) {
      const w = rx * Math.sqrt(1 - h * h) * up;
      arc(this.back, x, floor - ry * h * up, w, w * 0.16, Math.PI, TAU, 1.2, t.light, 0.5 * solid);
      arc(this.glow, x, floor - ry * h * up, w, w * 0.16, 0, Math.PI, 1.4, t.light, 0.5 * solid);
    }
    // A highlight sliding over the glass, and the crest at the top.
    const sweep = Math.PI * 1.08 + ((this.clock / 90) % 1) * 1.2;
    arc(this.glow, x, floor, rx * 0.9 * up, ry * 0.91 * up, sweep, sweep + 0.4, 5, t.core, 0.3 * solid);
    const top = floor - ry * up;
    this.over.add(x, top, 22, 22, t.light, 0.6 * solid);
    for (let i = 0; i < 4; i++) crystal(this.body, x, top, -Math.PI / 2 + (i * Math.PI) / 2, i ? (i === 2 ? 11 : 15) : 24, 5, t, solid * up);
    // Orbiting plates: one is lost for each sixth of its HP.
    const plates = Math.ceil(left * 6);
    for (let i = 0; i < plates; i++) {
      const a = (i * TAU) / 6 + this.clock * 0.022;
      const px = x + Math.cos(a) * (rx + 14) * up;
      const py = floor - 62 + Math.sin(a) * 20 + Math.sin(this.clock / 20 + i) * 3;
      const pen = Math.sin(a) < 0 ? this.back : this.body;
      crystal(pen, px, py + 9, -Math.PI / 2, 24 * up, 8, t, 0.95);
      crystal(pen, px, py + 9, Math.PI / 2, 8 * up, 8, t, 0.95);
      this.over.add(px, py - 4, 14, 18, t.mid, 0.55);
    }
    // Rune gauge along the floor: lit segments are the HP left.
    for (let i = 0; i < 10; i++) {
      const a0 = Math.PI * 0.08 + (i * Math.PI * 0.84) / 10;
      const lit = i < Math.ceil(left * 10);
      arc(this.body, x, floor + 3, rx * 0.97, 21, a0 + 0.03, a0 + (Math.PI * 0.84) / 10 - 0.03, 6, lit ? t.accent : t.deep, lit ? 1 : 0.8);
    }
    // Cracks spread as it wears.
    const cracks = Math.floor((1 - left) * 8);
    for (let c = 0; c < cracks; c++) {
      let a = Math.PI * (1.1 + 0.8 * noise(c + 140));
      let r = 0.98;
      let px = x + Math.cos(a) * rx * r;
      let py = floor + Math.sin(a) * ry * r;
      for (let i = 0; i < 4; i++) {
        a += (noise(c * 5 + i) - 0.5) * 0.34;
        r -= 0.08 + 0.07 * noise(c * 3 + i + 30);
        const nx = x + Math.cos(a) * rx * r;
        const ny = floor + Math.sin(a) * ry * r;
        this.body.lineStyle(3.5 - i * 0.7, t.deep, 0.9).lineBetween(px + 1, py + 1, nx + 1, ny + 1);
        this.glow.lineStyle(2 - i * 0.4, hurt > 0 ? t.core : t.accent, 0.8).lineBetween(px, py, nx, ny);
        px = nx;
        py = ny;
      }
    }
    if (hurt > 0) arc(this.glow, x, floor, rx, ry, Math.PI, TAU, 9 * hurt, t.core, hurt * 0.8);
    const mend = 1 - clamp((this.clock - seen.healed) / 30);
    for (let i = 0; mend > 0 && i < 10; i++) {
      const u = (1 - mend + noise(i)) % 1;
      shard(this.glow, x + (noise(i + 33) - 0.5) * rx * 1.6, floor - u * 120, -Math.PI / 2, 14, 2, t.accent, mend * (1 - u));
    }
  }

  private ripple(s: Shot, age: number): void {
    const t = PALETTES[s.owner].barrier;
    const u = age / s.life;
    if (age < 5) this.over.add(s.x, s.y, 66, 66, t.core, 1 - age * 0.17);
    this.over.add(s.x, s.y, 52, 74, t.light, 1 - u);
    // Hexagons spreading across the surface from the point of contact.
    for (let ring = 0; ring < 2; ring++) {
      const r = (10 + 40 * easeOut(u)) * (1 - ring * 0.42);
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6;
        const b = ((i + 1) * TAU) / 6;
        this.glow.lineStyle(3 * (1 - u), ring ? t.accent : t.light, 1 - u)
          .lineBetween(s.x + Math.cos(a) * r * 0.6, s.y + Math.sin(a) * r, s.x + Math.cos(b) * r * 0.6, s.y + Math.sin(b) * r);
      }
    }
    for (let i = 0; i < 9; i++) {
      const turn = (s.dir > 0 ? 0 : Math.PI) + (noise(i + 63) - 0.5) * 2.4;
      const far = 8 + easeOut(u) * (26 + 46 * noise(i));
      shard(this.body, s.x + Math.cos(turn) * far, s.y + Math.sin(turn) * far + age * age * 0.07, turn + age * 0.2, 12 * (1 - u), 4, i % 3 ? t.light : t.accent, 1 - u * u);
    }
  }

  /** The dome comes apart: its facets fly off and fall. */
  private breaking(s: Shot, age: number): void {
    const t = PALETTES[s.owner].barrier;
    const u = age / s.life;
    if (age < 6) {
      this.over.add(s.x, FLOOR_Y - 85, 180, 150, t.core, 0.95 - age * 0.15);
      arc(this.glow, s.x, FLOOR_Y, 90, 168, Math.PI, TAU, 14 - age * 2, t.core, 1);
    }
    this.under.add(s.x, FLOOR_Y - 60, 130, 130, t.mid, (1 - u) * 0.7);
    for (let i = 0; i < 34; i++) {
      const a = Math.PI + Math.PI * noise(i + 150);
      const r = 0.55 + 0.45 * noise(i + 170);
      const push = age * (1.6 + 4 * noise(i + 180));
      const px = s.x + Math.cos(a) * (90 * r + push);
      const py = Math.min(FLOOR_Y + 2, FLOOR_Y + Math.sin(a) * (168 * r + push) + age * age * 0.13);
      crystal(this.body, px, py, a + age * 0.17 * (i % 2 ? 1 : -1), 10 + 20 * noise(i + 190), 6, t, 1 - clamp((u - 0.55) / 0.45));
    }
    arc(this.glow, s.x, FLOOR_Y + 2, 90 + 80 * easeOut(u), 18 + 16 * easeOut(u), 0, TAU, 4 * (1 - u), t.light, 1 - u);
  }

  /** The old site after a relocation: it dissolves upward. */
  private dissolve(s: Shot, age: number): void {
    const t = PALETTES[s.owner].barrier;
    const u = age / s.life;
    arc(this.glow, s.x, FLOOR_Y, 90 * (1 - 0.5 * u), 168 * (1 - 0.3 * u), Math.PI, TAU, 3 * (1 - u), t.light, 1 - u);
    for (let i = 0; i < 16; i++) {
      shard(this.glow, s.x + (noise(i + 200) - 0.5) * 170 * (1 - u * 0.5), FLOOR_Y - noise(i + 210) * 140 - u * 60, -Math.PI / 2, 20 * (1 - u), 2.5, t.light, 1 - u);
    }
  }

  private shot(s: Shot, age: number): void {
    switch (s.kind) {
      case 'burst': return this.burst(s, age);
      case 'muzzle': return this.muzzle(s, age);
      case 'shatter': return this.shatter(s, age);
      case 'spark': return this.spark(s, age);
      case 'ripple': return this.ripple(s, age);
      case 'break': return this.breaking(s, age);
      case 'fade': return this.dissolve(s, age);
    }
  }
}
