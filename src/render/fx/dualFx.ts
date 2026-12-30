/**
 * Dual Sword effects. The near blade is azure and the far blade amber, so each hand
 * reads on its own and a two-blade cut shows both. Every cut is timed from the same
 * hit list as the damage, and drawing is a pure function of the action frame.
 */
import { clamp, crescent, easeOut, type Ink, type Layers, noise, shard } from './brush';
import type { SkillCast } from './katanaFx';

const AZURE: Ink = { rim: 0x0a2a66, body: 0x2f8cff, inner: 0x7fd0ff, edge: 0xd9f4ff, core: 0xffffff };
const AMBER: Ink = { rim: 0x5a2200, body: 0xff8c1f, inner: 0xffc25c, edge: 0xfff0cf, core: 0xffffff };
const INKS = [AZURE, AMBER] as const;

/** A sweeping cut from the caster. `way` -1 runs it upward or backward. */
function sweep(l: Layers, c: SkillCast, age: number, ink: Ink, tilt: number, flat: number, way: 1 | -1, size = 108): void {
  const fade = 1 - clamp((age - 2) / 8);
  if (age < -3 || fade <= 0) return;
  const grow = easeOut((age + 4) / 5);
  crescent(l, c.x + c.facing * 18, c.y - 66, size, size * flat, c.facing * tilt,
    Math.PI / 2 + c.facing * way * 1.9, -c.facing * way * 3.4 * grow, 17 * fade, fade, true, ink);
}

/** Splinters thrown off where a cut bites. */
function sparks(l: Layers, x: number, y: number, age: number, ink: Ink, seed: number, lean: number): void {
  if (age < 0 || age > 13) return;
  const fade = 1 - age / 14;
  for (let i = 0; i < 9; i++) {
    const turn = lean + (noise(seed + i) - 0.5) * 1.6 + (i % 2 ? Math.PI : 0);
    const r = (16 + 70 * noise(seed + i + 20)) * easeOut((age + 1) / 9);
    shard(l.body, x + Math.cos(turn) * r, y + Math.sin(turn) * r + age * age * 0.12, turn, 20 * fade, 2.6 * fade, ink.body, fade);
    shard(l.glow, x + Math.cos(turn) * r, y + Math.sin(turn) * r + age * age * 0.12, turn, 13 * fade, 1.3 * fade, ink.edge, fade);
  }
}

/** A loop right round the body, for turning cuts: far side behind, near side in front. */
function loop(l: Layers, c: SkillCast, age: number, ink: Ink, height: number, tilt: number, radius: number): void {
  const fade = 1 - clamp((age - 3) / 9);
  if (age < -5 || fade <= 0) return;
  const grow = easeOut((age + 6) / 8);
  crescent(l, c.x, c.y - height, radius, radius * 0.27, tilt, c.facing * (age * 0.22 + (ink === AZURE ? 0 : Math.PI)),
    c.facing * 4.4 * grow, 15 * fade, fade, true, ink);
}

/** Two points driven forward. */
function pierce(l: Layers, c: SkillCast, age: number, reach: number): void {
  const fade = 1 - clamp((age - 2) / 8);
  if (age < -2 || fade <= 0) return;
  const long = reach * easeOut((age + 3) / 5);
  INKS.forEach((ink, i) => {
    const y = c.y - (i ? 48 : 70);
    const x = c.x + c.facing * (20 + long * 0.7);
    const turn = c.facing > 0 ? 0 : Math.PI;
    shard(l.body, x, y, turn, long, 9 * fade, ink.body, fade);
    shard(l.glow, x + c.facing * 6, y, turn, long * 0.85, 3 * fade, ink.core, fade);
  });
}

const chest = (c: SkillCast) => ({ x: c.x + c.facing * 82, y: c.y - 62 });
/** Runs `draw` for every hit with its age in frames (negative just before it lands). */
function perHit(c: SkillCast, draw: (age: number, hit: number) => void): void {
  c.at.forEach((at, i) => draw(c.frame - c.startup - at, i));
}
/** Both hands at once. */
function cross(l: Layers, c: SkillCast, age: number, way: 1 | -1, size: number): void {
  const h = chest(c);
  sweep(l, c, age, AZURE, 0.62, 0.3, way, size);
  sweep(l, c, age, AMBER, -0.62, 0.3, way, size);
  sparks(l, h.x, h.y, age, AZURE, 3, c.facing * 0.6);
  sparks(l, h.x, h.y, age, AMBER, 41, -c.facing * 0.6);
}

export const DUAL_FX: Record<string, (l: Layers, c: SkillCast) => void> = {
  // Near hand, far hand, a rising pair, then a turning cut.
  twin_blades: (l, c) => perHit(c, (age, i) => {
    const h = chest(c);
    if (i === 0) { sweep(l, c, age, AZURE, 0.55, 0.36, 1); sparks(l, h.x, h.y, age, AZURE, 1, c.facing * 0.6); }
    else if (i === 1) { sweep(l, c, age, AMBER, -0.35, 0.3, 1); sparks(l, h.x, h.y, age, AMBER, 9, -c.facing * 0.4); }
    else if (i === 2) cross(l, c, age, -1, 112);
    else { loop(l, c, age, AZURE, 70, 0.14, 100); loop(l, c, age, AMBER, 46, -0.14, 100); }
  }),
  // A low, a level and a high turn.
  spinning_slash: (l, c) => perHit(c, (age, i) => {
    loop(l, c, age, INKS[i % 2], [34, 60, 92][i % 3], [0.1, -0.05, -0.18][i % 3], 96 + i * 8);
    loop(l, c, age, INKS[(i + 1) % 2], [48, 72, 80][i % 3], [-0.12, 0.1, 0.12][i % 3], 78 + i * 8);
  }),
  // A wheel of both blades through the somersault, then a cross on landing.
  aerial_cut: (l, c) => {
    const t = c.frame - c.startup;
    const roll = clamp((t + 1) / 12);
    const fade = 1 - clamp((t - 11) / 6);
    if (t >= -1 && fade > 0) {
      const lift = c.lift ?? 0;
      INKS.forEach((ink, i) => crescent(l, c.x + c.facing * 8, c.y - 52 - lift, 70 + i * 10, 70 + i * 10, 0,
        c.facing * (roll * 9 + i * Math.PI), c.facing * 3.6, 18 * fade, fade, false, ink));
    }
    perHit(c, (age, i) => {
      if (i === c.at.length - 1) cross(l, c, age, 1, 128);
      else sparks(l, chest(c).x, chest(c).y, age, INKS[i % 2], 5, c.facing);
    });
  },
  // Three long cuts that reach far out, each a different line.
  phantom_slash: (l, c) => perHit(c, (age, i) => {
    const fade = 1 - clamp((age - 3) / 10);
    if (age < -2 || fade <= 0) return;
    const open = easeOut((age + 3) / 5);
    const turn = c.facing * [0.22, -0.3, 0.02][i % 3];
    const x = c.x + c.facing * 125;
    const y = c.y - [62, 66, 56][i % 3];
    INKS.forEach((ink, k) => {
      const off = (k ? 9 : -9) * (i === 2 ? 2 : 1);
      for (const side of [0, Math.PI]) {
        shard(l.body, x + Math.cos(turn + side) * 90 * open, y + off + Math.sin(turn + side) * 90 * open, turn + side, 135 * open, 8 * fade, ink.body, fade * 0.85);
        shard(l.glow, x + Math.cos(turn + side) * 90 * open, y + off + Math.sin(turn + side) * 90 * open, turn + side, 125 * open, 2.4 * fade, ink.edge, fade);
      }
    });
    sparks(l, x, y, age, INKS[i % 2], i * 17, turn);
  }),
  // Cross down, cross up: the blades of light then fly on as projectiles.
  shining_cross: (l, c) => perHit(c, (age, i) => cross(l, c, age, i ? -1 : 1, 104 + i * 14)),
  lunar_misfortune: (l, c) => perHit(c, (age, i) => {
    if (i === 0) cross(l, c, age, -1, 110);
    else { pierce(l, c, age, 150); sparks(l, chest(c).x + c.facing * 40, chest(c).y, age, AZURE, 7, 0); }
  }),
  storm_reaper: (l, c) => perHit(c, (age) => {
    pierce(l, c, age, 175);
    loop(l, c, age, AZURE, 62, 0.5, 70);
    loop(l, c, age, AMBER, 62, -0.5, 70);
    sparks(l, chest(c).x + c.facing * 50, chest(c).y, age, AMBER, 23, 0);
  }),
};
