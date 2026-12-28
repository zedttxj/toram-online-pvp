/**
 * Strokes for the Katana skill effects (a generalised copy of those in divineFx.ts): tapered splinters and crescents.
 * Pure drawing with no state, so effects built on it freeze during hit-stop.
 */

/** The part of Phaser's Graphics used here. */
export interface Pen {
  clear(): unknown;
  fillStyle(color: number, alpha: number): unknown;
  fillTriangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number): unknown;
}

/** `back` is behind the fighters, `body` in front, `glow` in front and additive. */
export interface Layers {
  back: Pen;
  body: Pen;
  glow: Pen;
}

export interface Ink {
  rim: number;
  body: number;
  inner: number;
  edge: number;
  core: number;
}

/** Divine Slash's violet and gold, the default. */
export const VIOLET_INK: Ink = { rim: 0x2a1466, body: 0x7a3cff, inner: 0xc9a8ff, edge: 0xffc24a, core: 0xfff6da };

export const clamp = (t: number) => Math.min(1, Math.max(0, t));
export const easeOut = (t: number) => 1 - (1 - clamp(t)) ** 3;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Fixed scatter: every cast looks alike and nothing is allocated per frame. */
export const NOISE = Array.from({ length: 256 }, (_, i) => (Math.abs(Math.sin((i + 1) * 91.7)) * 43758.5) % 1);
export const noise = (i: number) => NOISE[i & 255];

/** A splinter of light with a pointed head and a longer pointed tail. */
export function shard(pen: Pen, x: number, y: number, turn: number, length: number, width: number, color: number, alpha: number): void {
  if (alpha <= 0.02 || length <= 0.5) return;
  const dx = Math.cos(turn);
  const dy = Math.sin(turn);
  const hx = x + dx * length * 0.3;
  const hy = y + dy * length * 0.3;
  const tx = x - dx * length * 0.7;
  const ty = y - dy * length * 0.7;
  pen.fillStyle(color, alpha);
  pen.fillTriangle(hx, hy, x - dy * width, y + dx * width, x + dy * width, y - dx * width);
  pen.fillTriangle(tx, ty, x - dy * width, y + dx * width, x + dy * width, y - dx * width);
}

/**
 * A tilted crescent, needle-sharp at both ends and heaviest near the leading one.
 * `split` sends the far half of a loop behind the fighters.
 */
export function crescent(
  l: Layers, cx: number, cy: number, rx: number, ry: number, tilt: number,
  from: number, span: number, width: number, alpha: number, split: boolean, ink: Ink = VIOLET_INK,
): void {
  if (alpha <= 0.02) return;
  const STEPS = 20;
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  // Offsets are across the blade: soft halo, dark rim, violet body, then a gold-ivory edge outermost.
  const band = (pen: Pen, color: number, strength: number, inner: number, outer: number, turn0: number, turn1: number, w0: number, w1: number) => {
    const u0 = Math.cos(turn0); const v0 = Math.sin(turn0);
    const u1 = Math.cos(turn1); const v1 = Math.sin(turn1);
    const at = (u: number, v: number, d: number): [number, number] => {
      const px = u * (rx + d);
      const py = v * (ry + d * (ry / rx + 0.25));
      return [cx + px * cos - py * sin, cy + px * sin + py * cos];
    };
    const a = at(u0, v0, w0 * inner);
    const b = at(u1, v1, w1 * inner);
    const c = at(u1, v1, w1 * outer);
    const d = at(u0, v0, w0 * outer);
    pen.fillStyle(color, strength);
    pen.fillTriangle(a[0], a[1], b[0], b[1], c[0], c[1]);
    pen.fillTriangle(a[0], a[1], c[0], c[1], d[0], d[1]);
  };
  const weight = (s: number) => Math.sin(Math.PI * clamp(s)) ** 0.8 * (0.35 + 0.9 * s) * width;
  for (let i = 0; i < STEPS; i++) {
    const s0 = i / STEPS;
    const s1 = (i + 1) / STEPS;
    const turn0 = from + span * s0;
    const turn1 = from + span * s1;
    const w0 = weight(s0);
    const w1 = weight(s1);
    const behind = split && Math.sin(turn0) < 0;
    const body = behind ? l.back : l.body;
    const a = alpha * (0.25 + 0.75 * s1) * (behind ? 0.7 : 1);
    band(behind ? l.back : l.glow, ink.body, a * 0.22, -1.3, 1.6, turn0, turn1, w0, w1);
    band(body, ink.rim, a * 0.8, -0.75, -0.3, turn0, turn1, w0, w1);
    band(body, ink.body, a, -0.35, 0.45, turn0, turn1, w0, w1);
    band(body, ink.inner, a, 0.45, 0.65, turn0, turn1, w0, w1);
    band(body, ink.edge, a, 0.65, 0.86, turn0, turn1, w0, w1);
    band(behind ? l.back : l.glow, ink.core, a * 0.9, 0.82, 0.98, turn0, turn1, w0, w1);
  }
}
