/**
 * Effects drawn from match state, not from one action: Asura's arms, phantom fists, the
 * released state and Fear (docs/knuckle/vfx.md). Stateless, so they hold when the match does.
 */
import type { Fighter } from '../../core/Fighter';
import type { Fist } from '../../core/Match';
import { clamp, lerp, noise, shard, type Layers, type Pen } from './brush';

/** A filled convex outline in the fist's own frame. */
type Shape = (points: readonly (readonly [number, number])[], tone: number, alpha: number) => void;

/**
 * A fist seen from the side, thrown along `angle`: forearm, palm, three curled fingers with
 * dark creases between them, and the thumb across. The outline keeps it legible when small.
 */
function fist(pen: Pen, x: number, y: number, angle: number, size: number, color: number, edge: number, alpha: number): void {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  // Mirrored when thrown leftward, so the thumb stays underneath.
  const flip = cos < 0 ? -1 : 1;
  const fill: Shape = (points, tone, a) => {
    const p = points.map(([u, v]) => [x + (u * cos - v * flip * sin) * size, y + (u * sin + v * flip * cos) * size]);
    pen.fillStyle(tone, a);
    for (let i = 1; i < p.length - 1; i++) pen.fillTriangle(p[0][0], p[0][1], p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]);
  };
  const dark = 0x2a0810;
  fill([[-2.5, -0.2], [-0.6, -0.5], [-0.6, 0.45], [-2.5, 0.2]], color, alpha * 0.5);
  fill([[-0.8, -0.8], [-0.45, -1.02], [0.75, -1.02], [1.1, -0.65], [1.1, 0.55], [0.7, 0.98], [-0.45, 0.98], [-0.8, 0.65]], dark, alpha);
  fill([[-0.66, -0.72], [-0.38, -0.88], [0.45, -0.88], [0.45, 0.84], [-0.38, 0.84], [-0.66, 0.55]], color, alpha);
  for (const v of [-0.88, -0.28, 0.32])
    fill([[0.3, v + 0.05], [0.72, v], [0.96, v + 0.14], [0.96, v + 0.42], [0.72, v + 0.52], [0.3, v + 0.48]], edge, alpha);
  fill([[-0.35, 0.3], [0.2, 0.2], [0.58, 0.38], [0.45, 0.66], [-0.3, 0.72]], dark, alpha * 0.9);
  fill([[-0.28, 0.36], [0.18, 0.29], [0.46, 0.42], [0.38, 0.58], [-0.24, 0.62]], edge, alpha);
}

/** Where each fist of a barrage starts (behind the user, above the feet) and where it lands. */
const BACK = [36, 74, 52, 92, 30, 66, 86, 48];
const FROM = [150, 54, 116, 30, 172, 84, 132, 66];
const TO = [98, 52, 76, 40, 104, 62, 88, 70];

export function drawFists(l: Layers, fists: readonly Fist[], fighters: readonly [Fighter, Fighter]): void {
  for (const f of fists) {
    if (f.delay > 0) continue;
    const target = fighters[1 - f.owner];
    const facing = target.x >= f.x ? 1 : -1;
    const i = f.index % 8;
    const p = clamp((f.t + 1) / f.flight);
    const arm = f.kind === 'arm';
    const from = { x: f.x - facing * (arm ? 30 : BACK[i]), y: f.y - (arm ? 118 : FROM[i]) };
    const to = { x: target.x - facing * 8, y: target.y - (arm ? 84 : TO[i]) };
    const bow = arm ? -14 : (i % 2 ? 1 : -1) * (10 + 2 * i);
    // Slow to leave, fastest on arrival.
    const at = (u: number) => ({ x: lerp(from.x, to.x, u ** 1.5), y: lerp(from.y, to.y, u ** 1.5) + Math.sin(u * Math.PI) * bow });
    const now = at(p);
    const before = at(Math.max(0, p - 0.12));
    const angle = Math.atan2(now.y - before.y, now.x - before.x);
    // Every third fist clashes: cold, against the warm rest.
    const cold = !arm && i % 3 === 2;
    const color = arm ? 0xd8203f : cold ? 0x2aa8f0 : i % 3 ? 0xff6a1f : 0xe8408c;
    const edge = arm ? 0xffb347 : cold ? 0xd8f6ff : 0xffdf8a;
    const size = arm ? 18 : 15;
    for (let k = 3; k >= 1; k--) {
      const q = at(Math.max(0, p - 0.13 * k));
      shard(l.back, q.x, q.y, angle, size * (3.4 - k * 0.5), size * (0.55 - k * 0.1), color, 0.6 - k * 0.14);
    }
    fist(l.body, now.x, now.y, angle, size, color, edge, 0.97);
    shard(l.glow, now.x + Math.cos(angle) * size, now.y + Math.sin(angle) * size, angle, size * 1.6, 3, edge, 0.6);
    if (p >= 0.9) for (let k = 0; k < 5; k++) shard(l.body, to.x + Math.cos(k * 1.26 + i) * 22, to.y + Math.sin(k * 1.26 + i) * 22, k * 1.26 + i, 20, 3.4, k % 2 ? edge : color, 0.9);
  }
}

/** Two extra pairs of arms behind the shoulders, cracking more as strain climbs. */
function asuraArms(l: Layers, f: Fighter, strain: number, frame: number): void {
  const x = f.x - f.facing * 12;
  const y = f.y - 92;
  const hot = clamp(strain / 6);
  for (let i = 0; i < 4; i++) {
    const side = i < 2 ? -1 : 1;
    const high = i % 2 === 0;
    const sway = Math.sin(frame / 14 + i * 1.7) * 5;
    const ex = x - f.facing * (26 + (side > 0 ? 8 : 0)) + side * 4;
    const ey = y - (high ? 20 : -20) + sway * 0.5;
    const hx = x + f.facing * (side > 0 ? 6 : -40) - f.facing * (high ? 4 : 12);
    const hy = y - (high ? 58 : -34) + sway;
    shard(l.back, (x + ex) / 2, (y + ey) / 2, Math.atan2(ey - y, ex - x), Math.hypot(ex - x, ey - y) * 1.5, 6, 0xb01838, 0.55);
    shard(l.back, (ex + hx) / 2, (ey + hy) / 2, Math.atan2(hy - ey, hx - ex), Math.hypot(hx - ex, hy - ey) * 1.3, 5, 0xd8203f, 0.6);
    fist(l.back, hx, hy, Math.atan2(hy - ey, hx - ex), 10, 0xff4060, 0xffb347, 0.75);
  }
  for (let i = 0; i < 4 + strain * 2; i++) {
    const u = (noise(i) + frame * (0.012 + hot * 0.02)) % 1;
    shard(l.body, f.x + (noise(i + 9) - 0.5) * 60, f.y - 6 - u * 130, -Math.PI / 2 + (noise(i + 3) - 0.5), 8 + 10 * noise(i + 5), 2.4,
      i < strain ? 0x4a1a8a : i % 2 ? 0xff3355 : 0xffb347, 1 - u);
  }
}

/** Released: the arms have gone to embers, two fists circling and waiting for the next punch. */
function released(l: Layers, f: Fighter, frames: number, frame: number): void {
  const fading = clamp(frames / 60);
  for (let i = 0; i < 2; i++) {
    const a = frame / 11 + i * Math.PI;
    const behind = Math.sin(a) < 0;
    fist(behind ? l.back : l.body, f.x + Math.cos(a) * 34, f.y - 76 + Math.sin(a) * 9, f.facing > 0 ? 0 : Math.PI, 8, i ? 0x35c8ff : 0xff6a1f, 0xffe9a0, 0.85 * fading);
  }
  for (let i = 0; i < 8; i++) {
    const u = (noise(i + 20) + frame * 0.02) % 1;
    shard(l.glow, f.x + (noise(i) - 0.5) * 54, f.y - 20 - u * 100, -Math.PI / 2, 10, 2, i % 2 ? 0x8fd8ff : 0xffc23a, (1 - u) * fading);
  }
}

export function drawArts(l: Layers, f: Fighter, frame: number): void {
  if (f.hp <= 0) return;
  if (f.asura) asuraArms(l, f, f.asura.strain, frame);
  if (f.release) released(l, f, f.release.frames, frame);
  if (f.fear.frames > 0) {
    for (let i = 0; i < 3; i++) {
      const x = f.x + (i - 1) * 20;
      const y = f.y - 158 - (i === 1 ? 8 : 0) + Math.sin(frame / 5 + i * 2) * 2;
      shard(l.body, x, y, Math.PI / 2, 20, 4, 0x7a3cff, 0.95);
      shard(l.glow, x, y, Math.PI / 2, 10, 1.6, 0xe4d0ff, 0.9);
    }
  }
}
