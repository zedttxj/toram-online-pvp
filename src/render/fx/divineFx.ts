/**
 * Divine Slash: violet sky-light with a gold cutting edge. One flow of energy:
 * motes are drawn in, wound into blade-shaped cuts around the caster, pulled into
 * the target, released along the slash lines, then left to cool and drift away.
 * See docs/katana/divine-slash-vfx.md. Purely drawing, and a pure function of the
 * action frame, so hit-stop freezes it with the fighters.
 */

/** The part of Phaser's Graphics used here. */
export interface Pen {
  clear(): unknown;
  fillStyle(color: number, alpha: number): unknown;
  fillTriangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number): unknown;
}

export interface Cast {
  frame: number;
  startup: number;
  x: number;
  y: number;
  facing: number;
}

/** `back` is behind the fighters, `body` in front, `glow` in front and additive. */
export interface Layers {
  back: Pen;
  body: Pen;
  glow: Pen;
}

const RIM = 0x2a1466; // dark edge, so the shape reads on bright arenas
const VIOLET = 0x7a3cff;
const LILAC = 0xc9a8ff;
const GOLD = 0xffc24a;
const IVORY = 0xfff6da;

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const easeOut = (t: number) => 1 - (1 - clamp(t)) ** 3;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Fixed scatter: every cast looks alike and nothing is allocated per frame. */
const NOISE = Array.from({ length: 256 }, (_, i) => (Math.abs(Math.sin((i + 1) * 91.7)) * 43758.5) % 1);
const noise = (i: number) => NOISE[i & 255];

/** A splinter of light with a pointed head and a longer pointed tail. */
function shard(pen: Pen, x: number, y: number, turn: number, length: number, width: number, color: number, alpha: number): void {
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
function crescent(
  l: Layers, cx: number, cy: number, rx: number, ry: number, tilt: number,
  from: number, span: number, width: number, alpha: number, split: boolean,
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
    band(behind ? l.back : l.glow, VIOLET, a * 0.22, -1.3, 1.6, turn0, turn1, w0, w1);
    band(body, RIM, a * 0.8, -0.75, -0.3, turn0, turn1, w0, w1);
    band(body, VIOLET, a, -0.35, 0.45, turn0, turn1, w0, w1);
    band(body, LILAC, a, 0.45, 0.65, turn0, turn1, w0, w1);
    band(body, GOLD, a, 0.65, 0.86, turn0, turn1, w0, w1);
    band(behind ? l.back : l.glow, IVORY, a * 0.9, 0.82, 0.98, turn0, turn1, w0, w1);
  }
}

export function drawDivine(l: Layers, cast: Cast | null): void {
  l.back.clear();
  l.body.clear();
  l.glow.clear();
  if (!cast) return;
  const { frame, startup, x, y, facing } = cast;
  const after = frame - startup;
  const chest = y - 62;
  const hx = x + facing * 92;
  // Where the blade waits, at the hip.
  const gx = x - facing * 10;
  const gy = y - 48;
  // 0..1 over the last frames before the cut: everything is pulled into the target.
  const pull = clamp((frame - (startup - 12)) / 12) ** 2;

  // 1. Gathering: splinters spiral in to the sheathed blade.
  if (after < -6) {
    for (let i = 0; i < 34; i++) {
      const u = (frame - noise(i) * (startup - 22)) / 18;
      if (u <= 0 || u >= 1) continue;
      const reach = (1 - u * u) * (80 + 110 * noise(i + 30));
      const turn = noise(i + 60) * Math.PI * 2 + facing * u * 1.7;
      const px = gx + Math.cos(turn) * reach;
      const py = gy + Math.sin(turn) * reach * 0.65;
      const heading = Math.atan2(gy - py, gx - px) - facing * 0.55;
      shard(l.glow, px, py, heading, 16 + 40 * u * noise(i + 90), 2.4 + 2.8 * noise(i + 5), i % 4 === 0 ? GOLD : i % 3 === 0 ? IVORY : LILAC, Math.min(1, u * 3));
    }
    // A thin horizon of light, as in the footage, and a pinpoint on the hilt.
    const open = easeOut(frame / 12) * (1 - clamp((frame - 20) / 14));
    shard(l.glow, gx + 120, gy, 0, 240 * open, 2.2 * open, LILAC, open);
    shard(l.glow, gx - 120, gy, Math.PI, 240 * open, 2.2 * open, LILAC, open);
    const spark = 5 + 2 * Math.sin(frame * 0.9);
    for (let i = 0; i < 4; i++) shard(l.glow, gx, gy, (i * Math.PI) / 2 + 0.78, spark * 5, spark * 0.45, IVORY, 0.9);
  }

  // Ground light: pools under the caster, then runs into the target and dies there.
  const lit = clamp((frame - 8) / 16) * (1 - clamp((after - 4) / 20));
  if (lit > 0) {
    const runs = easeOut((frame - (startup - 14)) / 14);
    const cx = lerp(x, hx, runs);
    // Many low flickering streaks, so the light has a ragged edge and no outline.
    for (let i = 0; i < 24; i++) {
      const offset = (noise(i + 100) - 0.5) * 2;
      const length = (34 + 90 * noise(i + 120)) * (1 - Math.abs(offset) * 0.6) * lit;
      const flicker = 0.65 + 0.35 * Math.sin(frame * 0.45 + i * 2.1);
      shard(i % 5 === 0 ? l.glow : l.body, cx + offset * 110 + 18 * Math.sin(frame * 0.12 + i), y + 2 + (noise(i + 140) - 0.5) * 12,
        offset < 0 ? Math.PI : 0, length, 1.2 + 2.2 * noise(i + 160), i % 5 === 0 ? GOLD : i % 2 ? VIOLET : LILAC, 0.8 * lit * flicker);
    }
  }

  // 2. Winding up: cuts of different size and tilt, tightening into the target.
  const spin = frame - 9;
  if (spin > 0 && after < 3) {
    const build = easeOut(spin / (startup - 14));
    for (let i = 0; i < 5; i++) {
      const born = clamp((spin - i * 4) / 9);
      if (born <= 0) continue;
      const turn = facing * (spin * (0.17 + 0.012 * i + 0.1 * build) + i * 2.55);
      const rx = lerp((54 + i * 27) * (0.6 + 0.4 * build), 46 + i * 13, pull);
      const tilt = facing * ((noise(i + 11) - 0.5) * 0.5 - 0.1 * pull);
      const cx = lerp(x, hx, pull);
      const cy = lerp(y - 12 - (i % 3) * 17, chest, pull);
      crescent(l, cx, cy, rx, rx * lerp(0.25 + 0.09 * (i % 3), 0.5, pull), tilt,
        turn, facing * (1.7 + 1.5 * born) * (i % 2 ? 0.75 : 1), (13 + 17 * born) * (i % 2 ? 0.7 : 1), born, true);
      // Sparks thrown off the leading tip, along the way it is moving.
      const tip = turn + facing * (1.7 + 1.5 * born) * (i % 2 ? 0.75 : 1);
      for (let j = 0; j < 3; j++) {
        const drift = (frame * 1.9 + i * 7 + j * 5) % 15;
        shard(l.glow, cx + Math.cos(tip) * rx - Math.sin(tip) * facing * drift * 3 * (j - 1) * 0.4 + Math.cos(tip) * drift * 2.2,
          cy + Math.sin(tip) * rx * 0.3 - drift * (0.8 + j * 0.5), tip + (facing * Math.PI) / 2, 16 - drift, 1.8, j === 0 ? IVORY : GOLD, born * (1 - drift / 15));
      }
    }
  }
  if (after < 0) return;

  // 3. Release: three great cuts cross the target, one beat apart.
  for (let i = 0; i < 3; i++) {
    const age = after - i * 3;
    if (age < 0 || age > 17) continue;
    const grow = easeOut((age + 1) / 4);
    const tilt = facing * [-0.62, 0.5, -0.06][i];
    const rx = [196, 164, 244][i] * (0.8 + 0.2 * grow) + age * 1.5;
    const span = facing * 2.5 * grow;
    const start = facing > 0 ? Math.PI / 2 - 1.55 : Math.PI / 2 + 1.55;
    const ry = rx * [0.3, 0.26, 0.14][i];
    crescent(l, hx - Math.sin(-tilt) * ry, chest - ry * Math.cos(tilt) * 0.9, rx, ry, tilt, start, span,
      [46, 34, 27][i] * (1 - clamp((age - 6) / 12)), 1 - clamp((age - 8) / 9), false);
  }
  // A tight, pointed core: gold around ivory, long along the cut.
  const flash = 1 - clamp(after / 10);
  if (flash > 0) {
    const long = 60 + after * 14;
    for (const side of [0, Math.PI]) {
      shard(l.glow, hx, chest, side - facing * 0.62, long * 3.2, 9 * flash, GOLD, flash);
      shard(l.glow, hx, chest, side - facing * 0.62, long * 2, 4 * flash, IVORY, flash);
      shard(l.glow, hx, chest, side + facing * 0.5, long * 1.9, 6 * flash, LILAC, flash);
      shard(l.glow, hx, chest, side + Math.PI / 2, long, 7 * flash, VIOLET, flash);
    }
    for (let i = 0; i < 4; i++) shard(l.glow, hx, chest, (i * Math.PI) / 2 + 0.6, 54 * flash + 20, 15 * flash, IVORY, flash);
  }
  // Shockwave: broken slivers running outward, flattened on the ground.
  if (after < 20) {
    const r = 30 + 190 * easeOut(after / 20);
    const fade = 1 - after / 20;
    for (let i = 0; i < 16; i++) {
      const turn = (i / 16) * Math.PI * 2 + noise(i + 130) * 0.3;
      shard(i % 2 ? l.body : l.glow, hx + Math.cos(turn) * r, y - 4 + Math.sin(turn) * r * 0.2,
        Math.atan2(Math.cos(turn) * 0.2, -Math.sin(turn)), 22 + 46 * fade * noise(i + 150), 3 * fade, i % 3 === 0 ? GOLD : VIOLET, fade);
    }
  }

  // 4. Fragments fly mostly along the cuts, drag to a stop, cool and drift up.
  const life = after / 46;
  if (life >= 1) return;
  for (let i = 0; i < 52; i++) {
    const age = life / (0.45 + 0.55 * noise(i + 170));
    if (age >= 1) continue;
    const along = i % 3 === 0 ? -facing * 0.62 : i % 3 === 1 ? facing * 0.5 : noise(i + 190) * Math.PI;
    const turn = along + (i & 4 ? Math.PI : 0) + (noise(i + 210) - 0.5) * 0.55;
    const reach = (50 + 170 * noise(i + 230)) * easeOut(after / 17);
    const rise = Math.max(0, after - 10) * (0.5 + 1.1 * noise(i + 3));
    const sway = Math.sin(after * 0.16 + i) * 7 * age;
    const px = hx + Math.cos(turn) * reach + sway;
    const py = chest + Math.sin(turn) * reach * 0.75 - rise;
    const fast = 1 - clamp(after / 22);
    const heading = fast > 0 ? turn : -Math.PI / 2 + (noise(i) - 0.5);
    const color = age < 0.2 ? IVORY : age < 0.5 ? GOLD : age < 0.75 ? LILAC : VIOLET;
    const flicker = after > 18 ? 0.7 + 0.3 * Math.sin(after * 0.8 + i * 2) : 1;
    const length = (10 + 48 * fast * noise(i + 8)) * (1 - age * 0.45);
    const width = (2.4 + 3.8 * noise(i + 14)) * (1 - age * 0.8);
    const alpha = (1 - age * age) * flicker;
    // Solid colour keeps gold and violet on bright arenas; only the heart glows.
    shard(l.body, px, py, heading, length, width, age < 0.2 ? GOLD : color === LILAC ? VIOLET : color, alpha);
    shard(l.glow, px, py, heading, length * 0.55, width * 0.45, color, alpha);
  }
}
