/**
 * Knuckles skill effects. Every skill has its own composition and two layers (docs/knuckle/vfx.md):
 * resonance  neighbouring hues, smooth curves, travelling WITH the strike;
 * dissonance a clashing hue, jagged shapes, uneven timing, travelling AGAINST it.
 * Pure functions of the action frame, so they freeze during hit-stop.
 */
import { clamp, crescent, easeOut, type Ink, type Layers, lerp, noise, shard } from './brush';
import type { SkillCast } from './katanaFx';

export interface KnuckleCast extends SkillCast {
  /** Where a dash started, for effects left along the path. */
  from?: number;
  /** How charged a Chariot release was, 0..1. */
  level?: number;
  /** Chariot's reach at this charge, for the column. */
  reach?: number;
}

const ink = (rim: number, body: number, inner: number, edge: number, core = 0xffffff): Ink => ({ rim, body, inner, edge, core });
const EMBER = ink(0x5a1800, 0xff6a1f, 0xffa23c, 0xffd27a);
const ROSE = ink(0x4a0f3a, 0xe8408c, 0xff86b0, 0xffd0c0);
const TIDE = ink(0x08285a, 0x1f7fe0, 0x3fd8e8, 0xbdfdf0);
const TEAL = ink(0x06403a, 0x1fb8a0, 0x74f0c8, 0xd8fff0);
const IRIS = ink(0x261a5e, 0x7a6cff, 0xb0b4ff, 0xe4e8ff);

/** A filled quad, the building block for plates, cracks and beams. */
function quad(pen: Layers['body'], p: readonly number[], color: number, alpha: number): void {
  if (alpha <= 0.02) return;
  pen.fillStyle(color, alpha);
  pen.fillTriangle(p[0], p[1], p[2], p[3], p[4], p[5]);
  pen.fillTriangle(p[0], p[1], p[4], p[5], p[6], p[7]);
}

/** A tapering line from a to b. */
function streak(pen: Layers['body'], ax: number, ay: number, bx: number, by: number, width: number, color: number, alpha: number): void {
  const length = Math.hypot(bx - ax, by - ay);
  if (length < 1) return;
  const nx = (-(by - ay) / length) * width;
  const ny = ((bx - ax) / length) * width;
  quad(pen, [ax, ay, lerp(ax, bx, 0.7) + nx, lerp(ay, by, 0.7) + ny, bx, by, lerp(ax, bx, 0.7) - nx, lerp(ay, by, 0.7) - ny], color, alpha);
}

/** A broken, zig-zag bolt: the dissonant stroke. */
function jag(pen: Layers['body'], x: number, y: number, angle: number, length: number, width: number, seed: number, color: number, alpha: number): void {
  let px = x;
  let py = y;
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  for (let i = 1; i <= 4; i++) {
    const kink = i === 4 ? 0 : (noise(seed + i * 7) - 0.5) * length * 0.42;
    const nx = x + dx * length * (i / 4) - dy * kink;
    const ny = y + dy * length * (i / 4) + dx * kink;
    streak(pen, px, py, nx, ny, width * (1.15 - i * 0.2), color, alpha);
    px = nx;
    py = ny;
  }
}

/** An expanding ellipse drawn as separate segments. */
function ring(pen: Layers['body'], x: number, y: number, rx: number, ry: number, width: number, color: number, alpha: number, gaps = 0): void {
  if (alpha <= 0.02) return;
  const N = 28;
  for (let i = 0; i < N; i++) {
    if (gaps && i % gaps === 0) continue;
    const a = (i / N) * Math.PI * 2;
    const b = ((i + 1) / N) * Math.PI * 2;
    quad(pen, [
      x + Math.cos(a) * rx, y + Math.sin(a) * ry, x + Math.cos(b) * rx, y + Math.sin(b) * ry,
      x + Math.cos(b) * (rx - width), y + Math.sin(b) * (ry - width * (ry / rx)),
      x + Math.cos(a) * (rx - width), y + Math.sin(a) * (ry - width * (ry / rx)),
    ], color, alpha);
  }
}

/** Frames since hit `i`; negative before it lands. */
const since = (c: KnuckleCast, i: number): number => c.frame - c.startup - (c.at[i] ?? 0);
const fade = (t: number, life: number): number => (t < 0 || t >= life ? 0 : 1 - t / life);

// Slide: floor-level and horizontal. Teal crescents go with the body; amber grit kicks back off the brake.
function slide(l: Layers, c: KnuckleCast): void {
  const { frame, facing, x, y } = c;
  const from = c.from ?? x;
  const moving = frame >= 5 && frame <= 20;
  const gone = 1 - clamp((frame - 19) / 7);
  if (frame < 5) {
    // Load: the floor is pressed, short ticks closing in under the rear foot.
    for (let i = 0; i < 5; i++) shard(l.body, x - facing * (18 + i * 9) * (1 - frame / 7), y - 2 - i, facing > 0 ? 0 : Math.PI, 14, 2, TEAL.body, 0.8);
    return;
  }
  const span = Math.abs(x - from);
  if (span > 8) {
    for (let i = 0; i < 6; i++) {
      const u = (i + 0.5) / 6;
      const px = lerp(from, x, u);
      const lift = 4 + i % 3 * 24;
      streak(l.back, lerp(from, px, 0.4), y - lift, px, y - lift, 3.2 - (i % 3) * 0.7, i % 3 === 2 ? IRIS.inner : TEAL.body, 0.75 * gone * u);
      streak(l.glow, lerp(from, px, 0.75), y - lift, px, y - lift, 1.2, TEAL.core, 0.8 * gone * u);
    }
    // Ground arcs left where the feet passed, as in the footage.
    for (let i = 0; i < 4; i++) {
      const px = lerp(from, x, (i + 0.6) / 4);
      crescent(l, px, y - 1, 24 + i * 5, 6 + i, 0, facing > 0 ? Math.PI * 0.85 : Math.PI * 0.15, -facing * 2.2, 3 + i, gone * (0.35 + 0.15 * i), false, TEAL);
    }
  }
  if (moving) crescent(l, x + facing * 18, y - 38, 30, 46, facing * 0.25, facing > 0 ? -1.3 : Math.PI + 1.3, facing * 2.6, 6, 0.7, false, TEAL);
  const brake = frame - 16;
  if (brake >= 0 && brake < 10) {
    for (let i = 0; i < 9; i++) {
      const angle = (facing > 0 ? 0 : Math.PI) - facing * (0.25 + noise(i) * 0.9);
      const d = 8 + easeOut(brake / 10) * (24 + 40 * noise(i + 20));
      // Grit carries on forward and up off the planted lead foot: opposite to nothing else on screen.
      shard(l.body, x + facing * 26 + Math.cos(angle) * d, y - 3 + Math.sin(angle) * d * 0.55, angle + (noise(i + 4) - 0.5) * 1.4, 9 + noise(i + 2) * 8, 2.4, i % 3 ? 0xffa23c : 0xffe08a, fade(brake, 10));
    }
  }
}

// Rush: a rhythm. Warm darts alternate high and low with each blow; violet cuts cross them.
const RUSH_HEIGHT = [92, 88, 84, 62, 100, 96];
function rush(l: Layers, c: KnuckleCast): void {
  const { facing, x, y } = c;
  const forward = facing > 0 ? 0 : Math.PI;
  for (let i = 0; i < c.at.length; i++) {
    const t = since(c, i);
    const a = fade(t, 9);
    if (!a) continue;
    const last = i === c.at.length - 1;
    const hx = x + facing * (last ? 74 : 66);
    const hy = y - RUSH_HEIGHT[i % 6];
    const tilt = [0.04, -0.05, 0.35, -0.1, -0.9, -0.55][i % 6] * facing;
    for (let k = 0; k < 3; k++) {
      const off = (k - 1) * 9;
      const reach = 18 + easeOut(t / 6) * 30;
      streak(l.body, hx - Math.cos(forward + tilt) * 56, hy + off - Math.sin(tilt) * 30, hx + facing * reach * 0.4, hy + off * 0.3, 4.5 - Math.abs(k - 1) * 2, [EMBER.body, EMBER.inner, ROSE.inner][k], a);
    }
    streak(l.glow, hx - facing * 30, hy, hx + facing * 18, hy, 2.4, EMBER.core, a);
    // Dissonance: one crooked violet cut per blow, alternately from above and below, against the punch.
    const side = i % 2 ? 1 : -1;
    jag(l.body, hx + facing * 22, hy + side * 26, forward + Math.PI + side * facing * 0.7, 46, 3, i * 31, 0x8a4dff, a * 0.95);
    ring(l.glow, hx, hy, 8 + t * 4, 14 + t * 6, 3, EMBER.edge, a * 0.7, 3);
    if (last) {
      ring(l.body, hx, hy, 14 + t * 8, 20 + t * 11, 6, ROSE.body, a);
      for (let k = 0; k < 8; k++) jag(l.body, hx, hy, k * 0.785 + 0.3, 30 + t * 6, 2.6, k * 13, k % 2 ? 0x8a4dff : 0xffd27a, a);
    }
  }
}

// Triple Kick: three nested arcs, one per leg path, ember to rose; the spin answers with lime, turning the other way.
function tripleKick(l: Layers, c: KnuckleCast): void {
  const { facing, x, y } = c;
  const cuts = [
    { rx: 70, ry: 30, lift: 62, tilt: 0.1, from: 1.9, span: -2.5, ink: EMBER },
    { rx: 86, ry: 52, lift: 82, tilt: -0.35, from: 2.6, span: -3.4, ink: ink(0x5a0c20, 0xff4f5a, 0xff8a70, 0xffc2a0) },
    { rx: 98, ry: 40, lift: 92, tilt: 0.12, from: 3.3, span: -4.4, ink: ROSE },
  ];
  cuts.forEach((k, i) => {
    const t = since(c, i) + 4;
    const a = fade(t, 15);
    if (!a) return;
    const grow = easeOut(t / 5);
    const from = facing > 0 ? k.from : Math.PI - k.from;
    crescent(l, x + facing * 10, y - k.lift, k.rx, k.ry, k.tilt * facing, from, k.span * facing * grow, 9 + i * 2, a, i === 2, k.ink);
  });
  const t = since(c, 2);
  const a = fade(t, 12);
  if (!a) return;
  crescent(l, x + facing * 8, y - 80, 60 + t * 3, 24, -0.4 * facing, facing > 0 ? 0.4 : 2.7, facing * 3.4, 4, a, false, ink(0x1c3a00, 0x86d900, 0xc8ff3c, 0xf0ffb0));
  for (let i = 0; i < 6; i++) jag(l.body, x + facing * (92 + i * 3), y - 96, (facing > 0 ? 0 : Math.PI) + (i - 2.5) * 0.45, 24 + t * 3, 2.4, i * 11, 0xc8ff3c, a);
}

// Shell Break: one straight gold line through a cold hexagonal plate that fractures.
function shellBreak(l: Layers, c: KnuckleCast): void {
  const { facing, x, y, frame } = c;
  const hy = y - 78;
  const t = since(c, 0);
  if (t < 0) {
    // The line is aimed before it is thrown: thin, converging on the point of contact.
    const a = clamp(frame / c.startup);
    for (const off of [-1, 1]) streak(l.glow, x - facing * 40, hy + off * 34 * (1 - a), x + facing * 70, hy, 1.4, 0xffd76a, a * 0.8);
  }
  const hx = x + facing * 84;
  const plate = t < 0 ? clamp((frame - c.startup + 6) / 6) : 1 - clamp((t - 4) / 12);
  const burst = t < 0 ? 0 : easeOut(t / 14) * 34;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const b = a + Math.PI / 3;
    const mid = (a + b) / 2;
    const ox = Math.cos(mid) * burst * (0.6 + noise(i)) + facing * burst * 0.5;
    const oy = Math.sin(mid) * burst * (0.6 + noise(i + 5));
    const r = 30;
    quad(l.body, [
      hx + ox + Math.cos(a) * r * 0.55, hy + oy + Math.sin(a) * r, hx + ox + Math.cos(b) * r * 0.55, hy + oy + Math.sin(b) * r,
      hx + ox + Math.cos(b) * r * 0.2, hy + oy + Math.sin(b) * r * 0.36, hx + ox + Math.cos(a) * r * 0.2, hy + oy + Math.sin(a) * r * 0.36,
    ], i % 2 ? 0x49d6e8 : 0x2a6cc8, plate * 0.9);
  }
  const a = fade(t, 14);
  if (!a) return;
  streak(l.body, x - facing * 36, hy, hx + facing * (50 + t * 9), hy, 9 * a + 2, 0xffb52e, a);
  streak(l.glow, x - facing * 20, hy, hx + facing * (44 + t * 9), hy, 3.5, 0xfff6da, a);
  for (let i = 0; i < 5; i++) jag(l.body, hx, hy, (facing > 0 ? Math.PI : 0) + (i - 2) * 0.6, 28 + t * 4, 3, i * 17, 0x49d6e8, a);
}

// Sonic Wave: the launch only; the travelling wave is drawn with its projectile.
function sonicWave(l: Layers, c: KnuckleCast): void {
  const { facing, x, y, frame } = c;
  const hx = x + facing * 52;
  const hy = y - 74;
  const t = since(c, 0);
  if (t < 0) {
    for (let i = 0; i < 3; i++) {
      const u = ((frame / c.startup) * 2 + i / 3) % 1;
      ring(l.glow, x - facing * 6, hy, 10 + 34 * (1 - u), 16 + 48 * (1 - u), 2.5, IRIS.inner, u * 0.8, 4);
    }
    return;
  }
  for (let i = 0; i < 3; i++) {
    const k = t - i * 3;
    ring(l.body, hx + facing * i * 12, hy, 8 + k * 3, 18 + k * 5.5, 5 - i, [IRIS.body, IRIS.inner, 0x8fd8ff][i], fade(k, 12));
  }
}

/** The flying wave: layered periwinkle fronts, with an acid-yellow interference line vibrating across them. */
export function sonicFront(l: Layers, x: number, y: number, facing: number, frame: number): void {
  const forward = facing > 0 ? 0 : Math.PI;
  for (let i = 0; i < 3; i++) {
    crescent(l, x - facing * i * 17, y, 16 + i * 2, 40 - i * 7, 0, forward - 1.35, 2.7, 7 - i * 1.6, 1 - i * 0.27, false, IRIS);
  }
  for (let i = 0; i < 6; i++) {
    const up = (i - 2.5) * 13;
    jag(l.body, x + facing * 8, y + up, forward + Math.PI + (i % 2 ? 0.25 : -0.25), 26 + 16 * noise(frame + i * 9), 1.8, frame * 3 + i, 0xf4ff4a, 0.85);
  }
}

// Floating Kick: a ribbon along the airborne path, then an indigo star that stops it dead.
function floatingKick(l: Layers, c: KnuckleCast): void {
  const { facing, x, y, frame } = c;
  const air = frame - c.startup;
  if (air >= 0 && frame < c.startup + 22) {
    for (let i = 0; i < 3; i++) {
      for (let k = 0; k < 9; k++) {
        const u0 = k / 9;
        const u1 = (k + 1) / 9;
        const px = (u: number) => x - facing * (78 * (1 - u)) + facing * 14;
        const py = (u: number) => y - 46 - i * 17 - Math.sin(u * 3.4 + air * 0.18 + i) * 12;
        streak(l.back, px(u0), py(u0), px(u1), py(u1), 2 + 6 * u1, [ROSE.body, ROSE.inner, 0xffb27a][i], u1 * 0.8 * (1 - clamp((air - 14) / 8)));
      }
    }
  }
  for (let i = 0; i < c.at.length; i++) {
    const t = since(c, i);
    const a = fade(t, 11);
    if (!a) continue;
    const hx = x + facing * (i ? 92 : 52);
    const hy = y - (i ? 96 : 66);
    for (let k = 0; k < 4; k++) {
      const angle = k * (Math.PI / 2) + (i ? 0.78 : 0);
      shard(l.body, hx + Math.cos(angle) * (10 + t * 3), hy + Math.sin(angle) * (10 + t * 3), angle, (i ? 58 : 36) * a + 10, i ? 8 : 5, 0x3b2bd0, a);
    }
    ring(l.glow, hx, hy, 10 + t * 5, 10 + t * 5, 4, ROSE.edge, a);
    for (let k = 0; k < 7; k++) shard(l.body, hx - facing * t * 3 + (noise(k + i) - 0.5) * 60, hy + (noise(k + 30) - 0.3) * 44 + t * 2, k + t * 0.3, 11, 3.5, k % 2 ? ROSE.inner : 0xffe0ee, a);
  }
}

// Geyser Kick: vertical. A layered water column climbs with the leg; orange shards fall through it.
function geyserKick(l: Layers, c: KnuckleCast): void {
  const { facing, x, y, frame } = c;
  const gx = x + facing * 52;
  const t = since(c, 0);
  if (t < 0) {
    const a = clamp(frame / c.startup);
    for (let i = 0; i < 3; i++) ring(l.back, gx, y - 2, 20 + 40 * (1 - ((a * 2 + i / 3) % 1)), 6 + 8 * (1 - ((a * 2 + i / 3) % 1)), 3, TIDE.inner, a * 0.8, 4);
    return;
  }
  const a = 1 - clamp((t - 12) / 14);
  const tall = easeOut(t / 7) * 215;
  if (a <= 0) return;
  [[34, TIDE.body, 0.75], [22, TIDE.inner, 0.8], [9, TIDE.edge, 0.95]].forEach(([w, color, strength], layer) => {
    for (let k = 0; k < 10; k++) {
      const u0 = k / 10;
      const u1 = (k + 1) / 10;
      const bend = (u: number) => Math.sin(u * 7 - t * 0.6 + layer * 2) * (4 + 10 * u);
      const half = (u: number) => w * (1 - u * 0.75) * (0.7 + 0.3 * Math.sin(u * 11 - t));
      quad(layer === 2 ? l.glow : l.back, [
        gx + bend(u0) - half(u0), y - u0 * tall, gx + bend(u0) + half(u0), y - u0 * tall,
        gx + bend(u1) + half(u1), y - u1 * tall, gx + bend(u1) - half(u1), y - u1 * tall,
      ], color, a * strength);
    }
  });
  crescent(l, x + facing * 26, y - 96, 46, 74, 0, facing > 0 ? 1.4 : 1.74, -facing * 3, 11, fade(t, 12), false, TIDE);
  ring(l.body, gx, y - 3, 30 + t * 6, 8 + t * 1.5, 6, TIDE.inner, fade(t, 16));
  for (let i = 0; i < 12; i++) {
    const side = noise(i) - 0.5;
    const py = y - tall * (0.35 + 0.65 * noise(i + 40)) + t * t * (0.35 + noise(i + 7) * 0.3);
    if (py < y) shard(l.body, gx + side * (60 + t * 5), py, Math.PI / 2 + side * 1.6, 13 + 9 * noise(i + 3), 3.4, i % 3 ? 0xff6a1f : 0xffc23a, a);
  }
}

// Goliath Punch: ground-bound and radial. Embers spiral inward, then a crimson-gold shock with violet spikes driven back.
function goliath(l: Layers, c: KnuckleCast): void {
  const { facing, x, y, frame } = c;
  const t = since(c, 0);
  if (t < 0) {
    const a = clamp(frame / c.startup);
    // The fist is drawn back behind the shoulder while this gathers.
    const fx = x - facing * 26;
    const fy = y - 82;
    for (let i = 0; i < 16; i++) {
      const u = (noise(i) + frame * 0.045) % 1;
      const angle = i * 2.4 + u * 3.2;
      const r = (1 - u) * (64 + 20 * noise(i + 9));
      shard(l.body, fx + Math.cos(angle) * r, fy + Math.sin(angle) * r, angle + 2.2, 8 + u * 12, 2.6, [EMBER.body, EMBER.inner, 0xffd27a][i % 3], a * u);
    }
    ring(l.glow, fx, fy, 4 + 7 * a + Math.sin(frame), 4 + 7 * a, 3, EMBER.edge, a * 0.8);
    // Dissonance during the coil: cold cracks twitching under the feet at uneven moments.
    for (let i = 0; i < 4; i++) {
      if ((frame + i * 5) % 7 < 3) jag(l.back, x - facing * 10, y - 1, i % 2 ? 0 : Math.PI, 26 + i * 14 * a, 2.2, i * 9 + (frame >> 2), 0x35c8ff, a);
    }
    return;
  }
  const hx = x + facing * 92;
  const hy = y - 40;
  const a = fade(t, 26);
  if (!a) return;
  const out = easeOut(t / 14);
  for (let i = 0; i < 3; i++) ring(l.back, hx, y - 4, out * (150 - i * 38), out * (36 - i * 9), 10 - i * 2, [0xd11f3c, EMBER.body, 0xffd27a][i], a);
  // Broken ground thrown forward.
  for (let i = 0; i < 9; i++) {
    const d = out * (36 + 120 * noise(i + 11));
    const px = hx + facing * d * (i % 3 === 0 ? -0.35 : 1);
    jag(l.back, hx, y - 2, Math.atan2((noise(i) - 0.5) * 14, px - hx), Math.abs(px - hx), 3.4, i * 23, 0x6a1020, a);
    shard(l.body, px, y - 6 - Math.sin(Math.PI * clamp(t / 20)) * (18 + 50 * noise(i + 2)), i + t * 0.25, 10 + 8 * noise(i), 5, 0x8a4a2a, a);
  }
  const flash = fade(t, 8);
  for (let i = 0; i < 9; i++) {
    const angle = (facing > 0 ? 0 : Math.PI) + (i - 4) * 0.34;
    shard(l.body, hx + Math.cos(angle) * (20 + t * 6), hy + Math.sin(angle) * (20 + t * 6), angle, 70 * flash + 18, 9, i % 2 ? EMBER.body : 0xffd27a, fade(t, 12));
  }
  ring(l.glow, hx, hy, 18 + t * 9, 26 + t * 8, 7 * flash + 2, 0xffc23a, flash * 0.85);
  // Violet and cyan spikes recoil against the punch.
  for (let i = 0; i < 6; i++) jag(l.body, hx, hy, (facing > 0 ? Math.PI : 0) + (i - 2.5) * 0.52, 40 + out * 74, 4, i * 41, i % 2 ? 0x5a1fd0 : 0x35c8ff, fade(t, 15));
}

/** A six-sided shell around the body. */
function hexShell(l: Layers, x: number, y: number, r: number, turn: number, color: number, alpha: number, width: number): void {
  for (let i = 0; i < 6; i++) {
    const a = turn + (i / 6) * Math.PI * 2;
    const b = turn + ((i + 0.86) / 6) * Math.PI * 2;
    streak(l.body, x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r, x + Math.cos(b) * r * 0.82, y + Math.sin(b) * r, width, color, alpha);
  }
}

// Energy Control: calm on purpose. Two mint shells turning against each other, no spikes.
function energyControl(l: Layers, c: KnuckleCast): void {
  const { x, y, frame } = c;
  const a = clamp(frame / 4) * (1 - clamp((frame - 22) / 8));
  hexShell(l, x, y - 60, 66, frame * 0.045, TEAL.body, a * 0.9, 4);
  hexShell(l, x, y - 60, 54, -frame * 0.07, 0x7fc8ff, a * 0.75, 3);
  for (let i = 0; i < 5; i++) {
    const u = (frame * 0.035 + i / 5) % 1;
    ring(l.glow, x, y - 6 - u * 108, 34 * (1 - u * 0.4), 8, 2, TEAL.edge, a * (1 - u));
  }
}

// Energy Counter: the calm shell shatters outward in magenta, the opposite of its own color.
function energyCounter(l: Layers, c: KnuckleCast): void {
  const { facing, x, y, frame } = c;
  const open = fade(frame, 10);
  if (open) {
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const d = 52 + easeOut(frame / 10) * 46;
      shard(l.body, x + Math.cos(angle) * d * 0.82, y - 60 + Math.sin(angle) * d, angle + 1.9, 26, 5, i % 2 ? 0xff2f8a : TEAL.inner, open);
    }
  }
  const t = since(c, 0);
  const a = fade(t, 14);
  if (!a) return;
  crescent(l, x + facing * 30, y - 80, 40, 76, facing * 0.2, facing > 0 ? 1.3 : 1.84, -facing * 2.9 * easeOut(t / 4), 12, a, false, TEAL);
  for (let i = 0; i < 7; i++) jag(l.body, x + facing * 62, y - 104, -Math.PI / 2 + facing * 0.7 + (i - 3) * 0.42, 30 + t * 4, 2.8, i * 29, 0xff2f8a, a);
}

// Pursuit Step: upright gold chevrons left along the path, pointing the way; a violet thread lags behind.
function pursuitStep(l: Layers, c: KnuckleCast): void {
  const { facing, x, y, frame } = c;
  const from = c.from ?? x;
  const gone = 1 - clamp((frame - 10) / 7);
  if (Math.abs(x - from) < 8 || gone <= 0) return;
  for (let i = 0; i < 4; i++) {
    const px = lerp(from, x, (i + 0.5) / 5);
    const a = gone * (0.3 + 0.18 * i);
    for (const side of [-1, 1]) {
      streak(l.back, px - facing * 14, y - 58 + side * 40, px + facing * 12, y - 58, 4, i % 2 ? EMBER.inner : 0xffd27a, a);
      streak(l.glow, px - facing * 6, y - 58 + side * 18, px + facing * 12, y - 58, 1.4, EMBER.core, a);
    }
  }
  jag(l.back, x - facing * 10, y - 70, facing > 0 ? Math.PI : 0, Math.abs(x - from) * 0.8, 2.2, frame, 0x8a4dff, gone * 0.8);
}

/** A spoked wheel: Chariot's own motif. */
function wheel(pen: Layers['body'], x: number, y: number, r: number, turn: number, color: number, alpha: number): void {
  ring(pen, x, y, r * 0.55, r, 4, color, alpha, 7);
  for (let i = 0; i < 6; i++) {
    const a = turn + (i / 6) * Math.PI * 2;
    streak(pen, x, y, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r, 2.4, color, alpha);
  }
}

// Chariot, gathering: a wheel spins up behind the drawn fist and the reach is marked on the floor, so it can be answered.
function chariotCharge(l: Layers, c: KnuckleCast): void {
  const { facing, x, y, frame } = c;
  const a = clamp(frame / 10);
  const power = clamp((frame - 45) / 45);
  const full = frame >= 89;
  const fx = x - facing * 20;
  const fy = y - 58;
  wheel(l.back, x - facing * 34, y - 56, 30 + 34 * clamp(frame / 90), frame * (0.08 + 0.2 * power) * facing, full ? 0xffe9a0 : EMBER.inner, a * 0.85);
  for (let i = 0; i < 12; i++) {
    const u = (noise(i) + frame * (0.03 + 0.03 * power)) % 1;
    const px = fx + facing * (1 - u) * (90 + 30 * noise(i + 3));
    const py = fy + (noise(i + 8) - 0.5) * 70 * (1 - u);
    streak(l.body, px + facing * 16, py + (py - fy) * 0.15, px, py, 2.6, [0xffd27a, EMBER.inner, EMBER.body][i % 3], a * u);
  }
  ring(l.glow, fx, fy, 5 + 10 * clamp(frame / 90), 5 + 10 * clamp(frame / 90), 4, EMBER.edge, a);
  for (let i = 0; i < 5; i++) {
    if ((frame + i * 3) % 9 < 4) jag(l.body, x - facing * (30 - i * 14), y - 1, -Math.PI / 2 + (i - 2) * 0.35, 14 + 30 * power, 2, i * 19 + (frame >> 2), 0x8a4dff, a * 0.9);
  }
  // Where it would end if loosed now.
  const reach = 420 + 180 * power;
  if (frame >= 20) {
    for (let d = 70; d <= reach; d += 46) shard(l.back, x + facing * d, y - 2, facing > 0 ? 0 : Math.PI, 18, 2.4, full ? 0xffe9a0 : EMBER.inner, 0.4);
    streak(l.back, x + facing * reach, y, x + facing * reach, y - 26, 3, 0xffd27a, 0.7);
  }
  if (full) ring(l.glow, x, y - 60, 44 + Math.sin(frame) * 4, 72, 5, 0xfff0b0, 0.8);
}

// Chariot, loosed: a straight column with forward chevrons; an indigo helix winds back against it.
function chariotBeam(l: Layers, c: KnuckleCast): void {
  const { facing, x, y } = c;
  const level = c.level ?? 0;
  const t = since(c, 0);
  const hy = y - 76;
  if (t < 0) {
    ring(l.glow, x - facing * 14, y - 58, 16, 16, 5, EMBER.edge, 0.9);
    return;
  }
  const a = 1 - clamp((t - 8) / 14);
  if (a <= 0) return;
  const sx = x + facing * 46;
  const reach = (c.reach ?? 420) - 46;
  const ex = sx + facing * reach * easeOut((t + 1) / 4);
  const w = (16 + 16 * level) * (1 - clamp((t - 6) / 18) * 0.7);
  streak(l.back, sx, hy, ex + facing * 24, hy, w * 1.7, EMBER.body, a * 0.55);
  quad(l.body, [sx, hy - w * 0.5, ex, hy - w, ex, hy + w, sx, hy + w * 0.5], EMBER.inner, a * 0.85);
  quad(l.glow, [sx, hy - w * 0.2, ex, hy - w * 0.4, ex + facing * 30, hy, sx, hy + w * 0.2], 0xfff6da, a);
  for (let d = (t * 34) % 70; d < Math.abs(ex - sx); d += 70) {
    const px = sx + facing * d;
    for (const side of [-1, 1]) streak(l.body, px - facing * 22, hy + side * (w + 20), px, hy, 3.4, 0xffd27a, a);
  }
  const span = Math.abs(ex - sx);
  for (let i = 0; i < 24; i++) {
    const u0 = i / 24;
    const u1 = (i + 1) / 24;
    const wave = (u: number) => Math.sin(u * span * 0.045 + t * 1.3) * (w + 12);
    streak(l.body, ex - facing * span * u0, hy + wave(u0), ex - facing * span * u1, hy + wave(u1), 2.4, i % 2 ? 0x5a3cff : 0x8a4dff, a * 0.9);
  }
  wheel(l.glow, ex, hy, 26 + 28 * level + t, t * 0.5 * facing, level >= 1 ? 0xfff0b0 : EMBER.edge, a * 0.9);
}

// Asura Aura: a crimson column and six gold blades opening like arms; black-violet cracks run the other way.
function asuraAura(l: Layers, c: KnuckleCast): void {
  const { x, y, frame } = c;
  const t = frame - c.startup;
  if (t < 0) {
    const a = clamp(frame / c.startup);
    for (let i = 0; i < 10; i++) {
      const angle = i * 0.628 + frame * 0.12;
      const r = 90 * (1 - a) + 20;
      shard(l.body, x + Math.cos(angle) * r, y - 60 + Math.sin(angle) * r, angle + 2.4, 18, 3, i % 2 ? 0xff3355 : 0xffb347, a);
    }
    return;
  }
  const a = 1 - clamp((t - 6) / 14);
  if (a <= 0) return;
  const out = easeOut(t / 7);
  for (const [w, color, s] of [[46, 0x7a0c24, 0.55], [28, 0xff3355, 0.7], [10, 0xffd27a, 0.9]] as const)
    quad(w === 10 ? l.glow : l.back, [x - w, y, x + w, y, x + w * 0.35, y - 60 - 170 * out, x - w * 0.35, y - 60 - 170 * out], color, a * s);
  for (let i = 0; i < 6; i++) {
    const angle = -Math.PI / 2 + (i < 3 ? -1 : 1) * (0.55 + (i % 3) * 0.55);
    const d = 30 + 50 * out;
    shard(l.back, x + Math.cos(angle) * d, y - 76 + Math.sin(angle) * d, angle, 58, 9, 0xff3355, a);
    shard(l.glow, x + Math.cos(angle) * d, y - 76 + Math.sin(angle) * d, angle, 40, 3.5, 0xffd27a, a);
  }
  for (let i = 0; i < 5; i++) jag(l.body, x + (i - 2) * 26, y - 150 - 20 * noise(i), Math.PI / 2 + (i - 2) * 0.2, 60 + 60 * out, 2.6, i * 31 + (t >> 1), 0x2a0a4a, a);
  ring(l.body, x, y - 2, 20 + t * 9, 6 + t * 2, 6, 0xff3355, a);
}

const none = (): void => {};

/** Skills whose swings and hit sparks are drawn here, so the generic ones are left out. */
export const KNUCKLE_FX: Record<string, (l: Layers, c: KnuckleCast) => void> = {
  slide, rush, triple_kick: tripleKick, shell_break: shellBreak, sonic_wave: sonicWave, floating_kick: floatingKick,
  geyser_kick: geyserKick, goliath_punch: goliath, energy_control: energyControl, energy_counter: energyCounter,
  pursuit_step: pursuitStep, chariot: chariotCharge, chariot_release: chariotBeam, asura_aura: asuraAura,
  // Drawn from match state (artsView.ts); listed so no generic spark ring is added.
  phantom_fist: none, asura_release: none, abstract_step: none,
};
