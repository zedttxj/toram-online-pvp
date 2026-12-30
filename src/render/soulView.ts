/**
 * Soul Hunter's dark flame, the souls a fighter holds, and Eternal Nightmare's aura.
 *
 * One story: flame follows the swinging hand, the spin drags it into a circle around the
 * body, and that circle expands from a fixed centre until it strikes the foe. Crimson
 * leads, violet accents it, black smoke carries both. Every shape is an open, tapered,
 * ragged stroke, never a closed or evenly spaced one.
 */
import type Phaser from 'phaser';
import type { Fighter } from '../core/Fighter';
import { SPIN_FRAMES } from './soulMotion';

const BLACK = 0x0d0206;
const BLOOD = 0x6e0014;
const CRIMSON = 0xd4092f;
const SCARLET = 0xff2b45;
const VIOLET = 0x8a2be2;
const HOT = 0xffd5dc;
/** How flat the circle looks from the side. */
const TILT = 0.27;
/** Frames after release at which the outer hit lands and the circle is full size. */
const PEAK = 9;
const ADD = 1;
const TAU = Math.PI * 2;

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const out = (t: number) => 1 - (1 - clamp(t)) ** 2;
/** Repeatable noise, so a frozen or replayed frame looks the same. */
const hash = (i: number) => {
  const n = Math.sin(i * 127.1 + 31.7) * 43758.5453;
  return n - Math.floor(n);
};

type Def = NonNullable<Fighter['action']>['def'];
type Action = NonNullable<Fighter['action']>;
type Point = { x: number; y: number };
/** Where the weapon hand is drawn, and which way the weapon points from it. */
export type Hand = Point & { angle: number };
/** `body` is painted normally, so red stays red; `light` adds glow on top. */
interface Layer {
  body: Phaser.GameObjects.Graphics;
  light: Phaser.GameObjects.Graphics;
}

export class SoulView {
  private readonly back: Layer;
  private readonly front: Layer;
  /** Where the flame-bearing hand has been during this cast. */
  private trail: (Point & { frame: number })[] = [];
  private action: Action | null = null;

  constructor(scene: Phaser.Scene) {
    const g = (depth: number, add = false) => {
      const made = scene.add.graphics().setDepth(depth);
      return add ? made.setBlendMode(ADD) : made;
    };
    this.back = { body: g(9.1), light: g(9.2, true) };
    this.front = { body: g(11), light: g(11.1, true) };
  }

  draw(f: Fighter, frame: number, foe: Fighter, hand: Hand): void {
    for (const layer of [this.back, this.front]) {
      layer.body.clear();
      layer.light.clear();
    }
    const a = f.action?.def.soulHunter ? f.action : null;
    if (a !== this.action) {
      this.action = a;
      this.trail = [];
    }
    if (f.hp <= 0) return;
    if (a) this.cast(f, a, foe, hand);
    else this.held(f, frame);
    if (f.nightmare.frames > 0) this.aura(f, frame);
  }

  private cast(f: Fighter, a: Action, foe: Fighter, hand: Hand): void {
    const { startup, active, recovery, range } = a.def;
    const t = a.frame - startup;
    // Body centre; fixed from the release on.
    const centre = a.origin ?? f;
    const x = centre.x;
    const y = centre.y - 52;
    const power = 0.65 + 0.035 * (a.souls ?? f.souls);
    const spinStart = -SPIN_FRAMES;

    if (t < spinStart + 2) {
      // The flame sits a little way down the weapon and follows the hand.
      const point = { x: hand.x + Math.cos(hand.angle) * 34, y: hand.y + Math.sin(hand.angle) * 34, frame: a.frame };
      if (this.trail.at(-1)?.frame !== a.frame) this.trail.push(point);
    }
    // Once the spin starts the hand's last flame burns out and the circle takes over.
    if (t <= 0) this.lasso(f.x, f.y - 52, a.frame, clamp((a.frame - 3) / (startup + spinStart)), power);
    if (t >= spinStart && t <= 0) this.spiral(x, y, f.facing, t, power);
    if (t > 0) {
      const fade = 1 - clamp((t - active) / (recovery * 0.6));
      if (fade <= 0) return;
      this.circle(x, y, f.facing, range, t, fade, power);
      this.sparks(x, y, f.facing, range, t, fade);
    }
    if (a.connected) this.contact(x, a, foe, t);
  }

  /** Flame along the path of the hand: it lengthens and swells outward as the swing goes on. */
  private lasso(cx: number, cy: number, frame: number, progress: number, power: number): void {
    const kept = 12;
    const raw = this.trail.filter((p) => frame - p.frame <= kept);
    if (raw.length < 3) return;
    // Older flame has drifted further from the body.
    const drifted = raw.map((p) => {
      const age = (frame - p.frame) / kept;
      const grow = 1 + progress * 0.25 + age * 0.55 * progress;
      return { x: cx + (p.x - cx) * grow, y: cy + (p.y - cy) * grow };
    });
    // A smooth curve through the recorded points, so the swing reads as one sweep, not as sticks.
    const points: Point[] = [];
    for (let i = 0; i < drifted.length - 1; i++) {
      const [a, b, c, d] = [drifted[Math.max(0, i - 1)], drifted[i], drifted[i + 1], drifted[Math.min(drifted.length - 1, i + 2)]];
      for (let k = 0; k < 4; k++) {
        const u = k / 4;
        const curve = (p0: number, p1: number, p2: number, p3: number) =>
          0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u ** 3);
        points.push({ x: curve(a.x, b.x, c.x, d.x), y: curve(a.y, b.y, c.y, d.y) });
      }
    }
    points.push(drifted[drifted.length - 1]);
    const widest = (10 + 30 * progress) * power;
    // Offset both sides of the curve to make one tapered ribbon, thin at the tail.
    const edge = (i: number, k: number): Point => {
      const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]];
      const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const p = i / (points.length - 1);
      const half = (widest / 2) * p ** 0.8 * (1 - p ** 10) * (0.75 + 0.5 * hash(Math.floor(i / 3) + frame * 0.1));
      return { x: points[i].x - ((b.y - a.y) / length) * half * k, y: points[i].y + ((b.x - a.x) / length) * half * k };
    };
    const layer = this.front;
    for (let i = 1; i < points.length; i++) {
      const p = i / (points.length - 1);
      const alpha = 0.25 + 0.75 * p;
      this.quad(layer.body, edge(i - 1, 1.6), edge(i, 1.6), edge(i, -1.6), edge(i - 1, -1.6), BLACK, alpha * 0.4);
      this.quad(layer.body, edge(i - 1, 1), edge(i, 1), edge(i, -1), edge(i - 1, -1), CRIMSON, alpha * 0.92);
      this.quad(layer.body, edge(i - 1, 1), edge(i, 1), edge(i, 0.45), edge(i - 1, 0.45), VIOLET, alpha * 0.7);
      this.quad(layer.light, edge(i - 1, 0.35), edge(i, 0.35), edge(i, -0.35), edge(i - 1, -0.35), SCARLET, alpha * 0.55);
      if (p > 0.7) this.segment(layer.light, points[i - 1], points[i], 2.5, HOT, (p - 0.7) * 2.6);
      // Tongues of flame peel off the outer side.
      if (i % 5 === 0) {
        const root = points[i];
        const back = points[Math.max(0, i - 7)];
        this.shard(layer, root.x, root.y, back.x + (back.x - cx) * 0.3, back.y - 8 - 20 * hash(i) * progress,
          widest * 0.22 * p, alpha * 0.85, hash(i + 5) < 0.3 ? VIOLET : BLOOD);
      }
    }
  }

  /** The spin drags the flame off the hand into a circle around the body. */
  private spiral(x: number, y: number, dir: number, t: number, power: number): void {
    const u = clamp((t + SPIN_FRAMES) / SPIN_FRAMES);
    const turned = u * u * (3 - 2 * u);
    for (let i = 0; i < 4; i++) {
      const head = turned * TAU + i * 0.35;
      const length = 0.8 + turned * (TAU - 1.3) - i * 0.3;
      const r = 62 + 34 * turned - i * 7;
      // Starts at hand height and settles to the body's centre.
      const lift = -46 * (1 - turned) + (i - 1.5) * 5;
      const [from, to] = dir > 0 ? [head - length, head] : [Math.PI - head + length, Math.PI - head];
      this.stroke(x, y + lift, from, to, r * 0.86, r, (30 - i * 5) * power * (0.5 + turned * 0.5),
        1 - i * 0.12, i === 2 ? VIOLET : CRIMSON, i + 3);
    }
  }

  /** The released slash: broad flowing arcs around one fixed centre, expanding to the range. */
  private circle(x: number, y: number, dir: number, range: number, t: number, fade: number, power: number): void {
    const radius = 90 + (range - 90) * out(t / PEAK);
    const flow = dir * (t * 0.17 - t * t * 0.0016);
    const broken = 1 - fade;
    const count = 15;
    for (let i = 0; i < count; i++) {
      // Five broad bands carry the shape; the rest are thinner flame riding them.
      const broad = i % 3 === 0;
      const head = (i / count) * TAU + hash(i + 3) * 0.7 + flow * (0.85 + 0.3 * hash(i + 9));
      const length = (broad ? 2.5 : 0.9 + hash(i + 11) * 1.3) * (1 - broken * 0.7);
      const size = broad ? 0.9 + 0.08 * hash(i) : 0.72 + 0.27 * hash(i + 7);
      const r1 = Math.min(range, radius * size * (1 + broken * 0.08));
      const width = (broad ? 46 : 13 + 16 * hash(i + 5)) * power * (0.45 + 0.55 * fade);
      const color = i % 5 === 2 ? VIOLET : i % 2 ? SCARLET : CRIMSON;
      const lift = (hash(i + 13) - 0.5) * 16 - broken * 12 * hash(i + 17);
      const [from, to] = dir > 0 ? [head - length, head] : [Math.PI - head + length, Math.PI - head];
      this.stroke(x, y + lift, from, to, r1 * (0.84 + 0.1 * hash(i + 19)), r1, width, fade, color, i);
    }
    // Sharp tongues torn along the flow, sweeping back from the outer edge.
    for (let i = 0; i < 22; i++) {
      const angle = hash(i + 30) * TAU + flow * 1.1;
      const at = dir > 0 ? angle : Math.PI - angle;
      const tail = at - dir * (0.16 + 0.22 * hash(i + 31));
      const r = radius * (0.86 + 0.1 * hash(i + 32));
      const tip = Math.min(range, r * (1.1 + 0.12 * hash(i + 33)));
      this.shard(Math.sin(at) > 0 ? this.front : this.back,
        x + Math.cos(at) * r, y + Math.sin(at) * r * TILT,
        x + Math.cos(tail) * tip, y + Math.sin(tail) * tip * TILT - 14 * hash(i + 34) - broken * 22,
        (5 + 9 * hash(i + 35)) * (0.4 + 0.6 * fade), fade * 0.95, i % 4 === 0 ? VIOLET : i % 3 ? CRIMSON : BLOOD);
    }
  }

  /** A burst where the slash strikes the foe's body, never on the ground beneath. */
  private contact(originX: number, a: Action, foe: Fighter, t: number): void {
    // Near enough for the inner hit it strikes twice; otherwise when the circle arrives.
    const inner = Math.abs(foe.x - originX) <= a.def.soulHunter!.innerRange;
    const age = inner && t >= 0 && t < PEAK ? t : t - PEAK;
    if (age < 0 || age > 13) return;
    const u = age / 13;
    const away = foe.x >= originX ? 1 : -1;
    const x = foe.x - away * 12;
    const y = foe.y - 56;
    const reach = out(age / 4 + 0.45);
    for (let i = 0; i < 26; i++) {
      // Thrown mostly onward, the way the slash was travelling.
      const angle = (i % 4 === 0 ? Math.PI : 0) + (hash(i + 300) - 0.5) * (i % 4 === 0 ? 1.8 : 3.4);
      const dx = Math.cos(angle) * away;
      const dy = Math.sin(angle) * 0.75;
      const far = (34 + 92 * hash(i + 310)) * reach;
      const near = 6 + far * u * 0.75;
      this.shard(this.front, x + dx * near, y + dy * near, x + dx * far, y + dy * far,
        (5 + 11 * hash(i + 320)) * (1 - u), 1 - u, i % 6 === 0 ? VIOLET : i % 3 === 0 ? BLOOD : SCARLET);
    }
    if (age < 7) {
      const flash = 1 - age / 7;
      this.front.light.fillStyle(CRIMSON, 0.55 * flash).fillCircle(x, y, 26 + age * 4);
      this.front.light.fillStyle(HOT, 0.9 * flash).fillCircle(x, y, 9 + age);
    }
    // The line of the slash carrying through the body.
    this.shard(this.front, x - away * 70, y + 4, x + away * 90 * reach, y - 6, 15 * (1 - u), 1 - u, SCARLET);
  }

  private sparks(x: number, y: number, dir: number, range: number, t: number, fade: number): void {
    for (let i = 0; i < 40; i++) {
      const age = t - hash(i + 100) * 16;
      if (age < 0 || age > 24) continue;
      const u = age / 24;
      const at = (k: number) => {
        const angle = hash(i + 110) * TAU + dir * k * 0.07;
        const r = range * (0.45 + 0.5 * out(k / 14)) * (0.75 + 0.25 * hash(i + 120));
        return { x: x + Math.cos(angle) * r, y: y + Math.sin(angle) * r * TILT - k * k * 0.06 * hash(i + 130) };
      };
      const layer = Math.sin(hash(i + 110) * TAU + dir * age * 0.07) > 0 ? this.front : this.back;
      this.segment(layer.light, at(Math.max(0, age - 2.5)), at(age), 3 * (1 - u), i % 7 === 0 ? HOT : i % 4 ? SCARLET : VIOLET, (1 - u) * fade);
    }
  }

  /**
   * A tapered ribbon along the flattened circle, spiralling from r0 to r1 with torn edges:
   * black smoke underneath, a painted crimson or violet body, glow and a hot thread.
   */
  private stroke(x: number, y: number, from: number, to: number, r0: number, r1: number, width: number, alpha: number, color: number, seed: number): void {
    if (width < 0.6 || alpha <= 0.02) return;
    const steps = 18;
    let prev: { in: Point; low: Point; mid: Point; high: Point; out: Point } | null = null;
    for (let s = 0; s <= steps; s++) {
      const p = s / steps;
      const angle = from + (to - from) * p;
      const ragged = (hash(seed * 31 + s) - 0.5) * 0.08 + Math.sin(p * 9 + seed) * 0.03;
      const r = (r0 + (r1 - r0) * p) * (1 + ragged * (1 - p));
      const half = (width / 2) * p ** 1.2 * (1 - p ** 8) * (0.7 + 0.6 * hash(seed + s * 3));
      // Some thickness is added upright, or the flattened circle would squash it to a hairline.
      const at = (k: number) => ({ x: x + Math.cos(angle) * (r + half * k), y: y + Math.sin(angle) * (r + half * k) * TILT - half * k * 0.6 });
      const now = { in: at(-1.5), low: at(-0.6), mid: at(0), high: at(0.5), out: at(1.15) };
      if (prev) {
        const front = Math.sin(angle) > 0;
        const layer = front ? this.front : this.back;
        // Flame crossing in front is thinner, so the fighter stays readable.
        const see = alpha * (0.4 + 0.6 * p) * (front ? 0.82 : 1);
        this.quad(layer.body, prev.in, now.in, now.out, prev.out, BLACK, see * 0.5);
        this.quad(layer.body, prev.low, now.low, now.high, prev.high, color, see * 0.95);
        this.quad(layer.body, prev.in, now.in, now.low, prev.low, BLOOD, see * 0.65);
        this.quad(layer.light, prev.mid, now.mid, now.high, prev.high, SCARLET, see * 0.45);
        if (p > 0.45) this.segment(layer.light, prev.high, now.high, half * 0.28, HOT, see * (p - 0.45) * 1.9);
      }
      prev = now;
    }
  }

  /** A sharp flame fragment: wide at its root, running out to a point. */
  private shard(layer: Layer, x0: number, y0: number, x1: number, y1: number, width: number, alpha: number, color: number): void {
    if (width < 0.5 || alpha <= 0.02) return;
    const length = Math.hypot(x1 - x0, y1 - y0) || 1;
    const [nx, ny] = [-(y1 - y0) / length, (x1 - x0) / length];
    const [mx, my] = [x0 + (x1 - x0) * 0.35, y0 + (y1 - y0) * 0.35];
    const paint = (g: Phaser.GameObjects.Graphics, half: number, tint: number, a: number) => {
      g.fillStyle(tint, clamp(a));
      g.fillTriangle(x0, y0, mx + nx * half, my + ny * half, x1, y1);
      g.fillTriangle(x0, y0, mx - nx * half, my - ny * half, x1, y1);
    };
    paint(layer.body, width * 0.95, BLACK, alpha * 0.55);
    paint(layer.body, width * 0.6, color, alpha);
    paint(layer.light, width * 0.18, HOT, alpha * 0.55);
  }

  private segment(g: Phaser.GameObjects.Graphics, a: Point, b: Point, width: number, color: number, alpha: number): void {
    if (width < 0.4 || alpha <= 0.02) return;
    g.lineStyle(width, color, clamp(alpha)).lineBetween(a.x, a.y, b.x, b.y);
  }

  private quad(g: Phaser.GameObjects.Graphics, a: Point, b: Point, c: Point, d: Point, color: number, alpha: number): void {
    g.fillStyle(color, clamp(alpha));
    g.fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y);
    g.fillTriangle(a.x, a.y, c.x, c.y, d.x, d.y);
  }

  /** One wisp with a short tail per soul, so the opponent can read the threat. */
  private held(f: Fighter, frame: number): void {
    for (let i = 0; i < f.souls; i++) {
      const head = frame * 0.045 + (i * TAU) / 10;
      const y = f.y - 118 + Math.sin(frame * 0.09 + i * 2) * 4;
      this.stroke(f.x, y, head - 0.7, head, 34, 34, f.souls === 10 ? 10 : 7, 1, i % 4 === 0 ? VIOLET : SCARLET, i);
    }
  }

  private aura(f: Fighter, frame: number): void {
    for (let i = 0; i < 10; i++) {
      const p = (frame / 46 + hash(i)) % 1;
      const x = f.x + (hash(i + 5) - 0.5) * 56 + Math.sin(frame * 0.08 + i) * 6 * p;
      const y = f.y - p * 88;
      this.shard(i % 2 ? this.front : this.back, x - Math.sin(frame * 0.08 + i - 0.8) * 6, y + 14 * (1 - p) + 4, x, y - 4,
        4 * (1 - p), 0.9 * (1 - p), i % 4 === 0 ? VIOLET : CRIMSON);
    }
  }
}
