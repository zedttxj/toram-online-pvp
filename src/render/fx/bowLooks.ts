/**
 * The Bow's palette and line art. Each skill has a main colour, a clashing accent and a
 * dark shade: the main colour and repeated, even shapes carry the skill (resonance), the
 * accent and off-beat shapes cut against it (dissonance), and the shade keeps both
 * readable over the green arena.
 */
import type * as Phaser from 'phaser';

export interface Look {
  edge: number;
  core: number;
  accent: number;
  shade: number;
  /** A third colour from the other side of the wheel, for particles. */
  spark: number;
  /** Particle shapes: `mote` moves in step with the shot, `jag` breaks away against it. */
  mote: Shape;
  jag: Shape;
}

export type Shape = 'needle' | 'shard' | 'square' | 'plus' | 'star' | 'feather' | 'hook' | 'diamond' | 'bracket' | 'bolt';

const look = (edge: number, core: number, accent: number, shade: number, spark: number, mote: Shape, jag: Shape): Look =>
  ({ edge, core, accent, shade, spark, mote, jag });

export const LOOKS: Record<string, Look> = {
  // Amber against vermilion, a teal fleck.
  bow_arrow: look(0xffc857, 0xfffbe0, 0xff6a2a, 0x3a2208, 0x39d6c8, 'diamond', 'needle'),
  // Cyan and magenta, gold sparks: needles forward, broken squares back.
  pierce_shot: look(0x2fd6ff, 0xffffff, 0xff3fd0, 0x101a5c, 0xffd23f, 'needle', 'square'),
  // Lime and violet, orange sparks: hooks curling back.
  retrograde_shot: look(0xb8ff2e, 0xf6ffd8, 0xa24bff, 0x1f0d3d, 0xff8a2a, 'hook', 'shard'),
  // Mint and coral, indigo sparks: even crosses against torn triangles.
  bow_cross_fire: look(0x5dffc0, 0xffffff, 0xff3d6e, 0x05251d, 0x6a78ff, 'plus', 'shard'),
  bow_cross_fire_release: look(0x5dffc0, 0xffffff, 0xff3d6e, 0x05251d, 0x6a78ff, 'plus', 'shard'),
  // Ice and crimson, one gold note: sighting brackets that square up, cracks that don't.
  snipe: look(0xdfeaff, 0xffffff, 0xff2448, 0x0a0c1e, 0xffc23a, 'bracket', 'bolt'),
  // Orange and cobalt, rose sparks: feathers falling, splinters jumping.
  volley: look(0xffa51f, 0xfff0c0, 0x3d6bff, 0x2a1002, 0xff4fa0, 'feather', 'needle'),
  // Gold and indigo, magenta sparks: stars.
  satellite_arrow: look(0xffd91f, 0xfffbe0, 0x3b55ff, 0x0b1048, 0xff4fd8, 'star', 'diamond'),
  // Lilac and acid green, orange sparks: pixels and static.
  decoy_shot: look(0xc48aff, 0xf6eaff, 0x8dff4a, 0x1c0838, 0xff9a3c, 'square', 'bolt'),
  // Turquoise and tangerine, pink sparks: feathers and diamonds.
  vertical_air: look(0x1ff0e0, 0xeafffd, 0xff7a2e, 0x032a33, 0xff4f8b, 'feather', 'diamond'),
};

// Bowgun: edge, white-hot core, a clashing accent, a dark plate and a third spark colour.
Object.assign(LOOKS, {
  bg_piercing_release: look(0x35e0ff, 0xffffff, 0xff6a4d, 0x06182e, 0xffd36b, 'plus', 'shard'),
  vanquisher: look(0xffa51f, 0xfff3c4, 0x8a3cff, 0x1a0630, 0xff2a55, 'plus', 'shard'),
  hunt_arrow: look(0xffd54a, 0xffffff, 0x4b5bff, 0x14123a, 0xff7ad9, 'plus', 'needle'),
  hunt_dagger: look(0xa6ff3d, 0xf6ffe0, 0x9b4dff, 0x190a2e, 0x2affd5, 'plus', 'shard'),
  hunt_shield: look(0x5aa9ff, 0xffffff, 0xff8c2a, 0x10203a, 0xfff07a, 'plus', 'shard'),
  parabola_cannon: look(0x4df3ff, 0xffffff, 0xff5c7a, 0x08303a, 0xc9a0ff, 'plus', 'shard'),
  shield_cannon: look(0x3d6bff, 0xeaf0ff, 0xffc24d, 0x0c1238, 0x6affc0, 'plus', 'shard'),
});

/** The Bowgun's Cross Fire borrows the Bow's effects (not its body movement). */
export const asBow = (cls: string, skill: string | null | undefined): string | null =>
  cls === 'bowgun' && (skill === 'cross_fire' || skill === 'cross_fire_release') ? `bow_${skill}` : null;

/** The look to light `skill` with, or null if it has none. */
export const litSkill = (cls: string, skill: string | null | undefined): string | null => {
  if (cls === 'marksman') return skill && skill !== 'bow_arrow' ? skill : null;
  if (cls !== 'bowgun' || !skill) return null;
  return asBow(cls, skill) ?? (skill in LOOKS ? skill : null);
};

export const lookOf = (skill: string | null | undefined): Look => LOOKS[skill ?? ''] ?? LOOKS.bow_arrow;

type G = Phaser.GameObjects.Graphics;

/** A tapered spike from (x, y) along `angle` (radians). */
export function spike(g: G, x: number, y: number, angle: number, length: number, width: number, color: number, alpha = 1): void {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  g.fillStyle(color, alpha).fillTriangle(x - s * width, y + c * width, x + s * width, y - c * width, x + c * length, y + s * length);
}

export function polygon(g: G, x: number, y: number, radius: number, sides: number, turn: number, squash = 1): void {
  for (let i = 0; i < sides; i++) {
    const a = turn + (i * Math.PI * 2) / sides;
    const b = turn + ((i + 1) * Math.PI * 2) / sides;
    g.lineBetween(x + Math.cos(a) * radius, y + Math.sin(a) * radius * squash, x + Math.cos(b) * radius, y + Math.sin(b) * radius * squash);
  }
}

/** A jagged ring: alternate points pushed out unevenly. */
export function burr(g: G, x: number, y: number, radius: number, points: number, turn: number): void {
  let from: [number, number] | null = null;
  for (let i = 0; i <= points * 2; i++) {
    const n = i % (points * 2);
    const r = n % 2 ? radius * 0.55 : radius * (1 + 0.35 * ((n * 7) % 5) / 4);
    const a = turn + (n * Math.PI) / points;
    const to: [number, number] = [x + Math.cos(a) * r, y + Math.sin(a) * r];
    if (from) g.lineBetween(from[0], from[1], to[0], to[1]);
    from = to;
  }
}

/** An open V pointing along `angle`. */
export function chevron(g: G, x: number, y: number, angle: number, size: number): void {
  for (const side of [-1, 1]) {
    const a = angle + Math.PI + side * 0.65;
    g.lineBetween(x, y, x + Math.cos(a) * size, y + Math.sin(a) * size);
  }
}

/** One particle of `shape`, pointing along `angle`. */
export function shape(g: G, kind: Shape, x: number, y: number, angle: number, size: number, color: number, alpha = 1): void {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  /** A point `f` along the heading and `side` across it. */
  const at = (f: number, side: number) => ({ x: x + c * f * size - s * side * size, y: y + s * f * size + c * side * size });
  const fill = (...points: [number, number][]) =>
    g.fillStyle(color, alpha).fillPoints(points.map(([f, side]) => at(f, side)) as Phaser.Math.Vector2[], true);
  const stroke = (...points: [number, number][]) =>
    g.lineStyle(Math.max(1.5, size * 0.28), color, alpha).strokePoints(points.map(([f, side]) => at(f, side)) as Phaser.Math.Vector2[]);
  switch (kind) {
    case 'needle': fill([1.6, 0], [0, 0.22], [-1.6, 0], [0, -0.22]); break;
    case 'shard': fill([1.1, 0.15], [-0.7, 0.75], [-0.25, -0.1], [-0.9, -0.5]); break;
    case 'square': fill([0.6, 0.6], [-0.6, 0.6], [-0.6, -0.6], [0.6, -0.6]); break;
    case 'plus': stroke([-1, 0], [1, 0]); stroke([0, -1], [0, 1]); break;
    case 'star': fill([1.4, 0], [0.25, 0.25], [0, 1.4], [-0.25, 0.25], [-1.4, 0], [-0.25, -0.25], [0, -1.4], [0.25, -0.25]); break;
    case 'feather': fill([1.4, 0], [0.2, 0.45], [-1.1, 0.25], [-0.5, 0], [-1.2, -0.3], [0.3, -0.4]); break;
    case 'hook': stroke([0.9, -0.2], [0.4, 0.7], [-0.5, 0.65], [-0.95, -0.1], [-0.6, -0.7]); break;
    case 'diamond': fill([1.1, 0], [0, 0.6], [-1.1, 0], [0, -0.6]); break;
    case 'bracket': stroke([0.1, -0.9], [0.9, -0.9], [0.9, 0.1]); stroke([-0.1, 0.9], [-0.9, 0.9], [-0.9, -0.1]); break;
    case 'bolt': stroke([-1.3, -0.1], [-0.35, 0.45], [0.2, -0.4], [1.3, 0.2]); break;
  }
}
