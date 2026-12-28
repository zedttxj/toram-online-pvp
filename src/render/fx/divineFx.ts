/**
 * Divine Slash, timed from Toram footage: spheres and a flat flare while charging,
 * ribbons of cuts spiralling around the caster, a white starburst as the damage
 * lands, then rock thrown up while the finish is held. Purely drawing, and a pure
 * function of the action frame, so hit-stop freezes it with the fighters.
 */

/** The part of Phaser's Graphics used here. */
export interface Pen {
  clear(): unknown;
  lineStyle(width: number, color: number, alpha: number): unknown;
  fillStyle(color: number, alpha: number): unknown;
  lineBetween(x1: number, y1: number, x2: number, y2: number): unknown;
  strokeCircle(x: number, y: number, r: number): unknown;
  fillCircle(x: number, y: number, r: number): unknown;
  fillTriangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number): unknown;
}

export interface Cast {
  frame: number;
  startup: number;
  x: number;
  y: number;
  facing: number;
}

const WHITE = 0xffffff;
const PALE = 0xbcd4ff;

const clamp = (t: number) => Math.min(1, Math.max(0, t));
/** Fixed scatter, so every cast looks the same and needs no random numbers. */
const noise = (i: number) => (Math.abs(Math.sin(i * 91.7)) * 43758.5) % 1;

/** A curved blade of light: thick in the middle, pointed at both ends. */
function ribbon(back: Pen, front: Pen, cx: number, cy: number, rx: number, from: number, span: number, width: number, alpha: number): void {
  const STEPS = 18;
  const point = (i: number, grow: number) => {
    const turn = from + (span * i) / STEPS;
    const r = rx + grow;
    return { x: cx + Math.cos(turn) * r, y: cy + Math.sin(turn) * r * 0.27, near: Math.sin(turn) > 0 };
  };
  for (let i = 0; i < STEPS; i++) {
    const [w0, w1] = [i, i + 1].map((n) => Math.sin((Math.PI * n) / STEPS) * width);
    const [a, b, c, d] = [point(i, 0), point(i + 1, 0), point(i + 1, w1), point(i, w0)];
    // The far half of each loop passes behind the caster.
    const pen = a.near ? front : back;
    // Brightest at the leading end.
    pen.fillStyle(i > STEPS * 0.55 ? WHITE : PALE, alpha * (0.35 + 0.65 * (i / STEPS)));
    pen.fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y);
    pen.fillTriangle(a.x, a.y, c.x, c.y, d.x, d.y);
  }
}

/** A needle of light leaving (x, y). */
function ray(pen: Pen, x: number, y: number, turn: number, from: number, to: number, width: number, alpha: number): void {
  const [dx, dy] = [Math.cos(turn), Math.sin(turn)];
  pen.fillStyle(WHITE, alpha);
  pen.fillTriangle(
    x + dx * from - dy * width, y + dy * from + dx * width,
    x + dx * from + dy * width, y + dy * from - dx * width,
    x + dx * to, y + dy * to,
  );
}

export function drawDivine(back: Pen, front: Pen, cast: Cast | null): void {
  back.clear();
  front.clear();
  if (!cast) return;
  const { frame, startup, x, y, facing } = cast;
  const chest = y - 62;
  const after = frame - startup;

  // Charge: nested spheres swell out, crossed by one flat line of light.
  if (frame < startup * 0.75) {
    const fade = 1 - clamp((frame - startup * 0.5) / (startup * 0.25));
    for (const [lag, size] of [[0, 150], [5, 112], [10, 70]]) {
      const u = clamp((frame - lag) / 14);
      if (u <= 0) continue;
      const r = size * (1 - (1 - u) ** 3);
      back.fillStyle(PALE, 0.07 * fade);
      back.fillCircle(x, chest, r);
      front.lineStyle(3, WHITE, 0.75 * fade);
      front.strokeCircle(x, chest, r);
    }
    const reach = 420 * clamp(frame / 12);
    front.lineStyle(7, PALE, 0.35 * fade);
    front.lineBetween(x - reach, chest, x + reach, chest);
    front.lineStyle(2, WHITE, 0.95 * fade);
    front.lineBetween(x - reach, chest, x + reach, chest);
    front.fillStyle(WHITE, 0.8 * fade);
    front.fillCircle(x, chest, 10 + 6 * Math.sin(frame / 2));
  }

  // The cuts: loops that widen and spin faster until the burst.
  const spin = frame - 10;
  if (spin > 0 && after < 6) {
    const build = clamp(spin / (startup - 14));
    const fade = 1 - clamp(after / 6);
    for (let i = 0; i < 6; i++) {
      const born = clamp((spin - i * 3) / 8);
      if (born <= 0) continue;
      const turn = facing * (spin * (0.2 + 0.1 * build) + i * 2.4);
      const rx = 52 + i * 25 + 40 * build;
      ribbon(back, front, x, y - 10 - (i % 3) * 13, rx, turn, facing * (2.2 + 1.4 * born), (18 + 30 * born) * (i % 2 ? 0.55 : 1), 0.75 * born * fade);
    }
    // Firelight pooling under the caster.
    for (const r of [78, 52, 28]) {
      back.fillStyle(0xff8a2a, 0.14 * clamp(spin / 10) * fade);
      back.fillCircle(x, y + 4 - r * 0.2, r);
    }
  }

  if (after < 0) return;
  const hx = x + facing * 92;
  // Impact: a starburst from the target.
  if (after < 16) {
    const u = clamp((after + 2) / 7);
    const fade = 1 - clamp((after - 6) / 10);
    for (let i = 0; i < 30; i++) {
      const turn = (i / 30) * Math.PI * 2 + noise(i) * 0.2;
      ray(front, hx, chest, turn, 14 + 90 * clamp(after / 16), (110 + 290 * noise(i + 7)) * u, 3 + 6 * noise(i + 3), 0.85 * fade);
    }
    front.fillStyle(WHITE, 0.9 * (1 - clamp(after / 9)));
    front.fillCircle(hx, chest, 30 + after * 9);
  }
  // Dome and thrown rock while the finish is held.
  const u = clamp(after / 40);
  if (u >= 1) return;
  front.lineStyle(4, PALE, 0.7 * (1 - u));
  front.strokeCircle(hx, chest, 60 + 130 * (1 - (1 - u) ** 2));
  for (let i = 0; i < 12; i++) {
    const side = (noise(i + 20) - 0.5) * 2;
    const rock = 9 + 16 * noise(i + 40);
    const px = hx + side * (40 + 170 * u);
    const py = y - 8 - (150 + 170 * noise(i + 60)) * u + 150 * u * u;
    const t = i + after * 0.12;
    const corner = (n: number) => [px + Math.cos(t + n * 1.57) * rock, py + Math.sin(t + n * 1.57) * rock] as const;
    back.fillStyle(i % 2 ? 0x8a8175 : 0x6d665d, 1 - u * u * u);
    back.fillTriangle(...corner(0), ...corner(1), ...corner(2));
    back.fillTriangle(...corner(0), ...corner(2), ...corner(3));
  }
}
