/**
 * Body surfaces bent around the shared skeleton. Pure math, no Phaser.
 * Every piece is a `Sheet`: two equally long edges, filled between.
 */
import type { Point } from '../skeleton';

export interface Sheet { left: Point[]; right: Point[] }

/** Half widths along a bone chain: [position, front, back]. */
export type Profile = readonly (readonly [s: number, front: number, back: number])[];

/** A center line: where it is at `s`, and the unit direction of travel there. */
export type Spine = (s: number) => { x: number; y: number; dx: number; dy: number };

const smooth = (t: number) => t * t * (3 - 2 * t);

export function widthAt(profile: Profile, s: number): [front: number, back: number] {
  let a = profile[0];
  for (const b of profile) {
    if (s <= b[0]) {
      const t = b[0] === a[0] ? 1 : smooth(Math.max(0, (s - a[0]) / (b[0] - a[0])));
      return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    }
    a = b;
  }
  return [a[1], a[2]];
}

const unit = (x: number, y: number): [number, number] => {
  const d = Math.hypot(x, y) || 1;
  return [x / d, y / d];
};

/**
 * Two bones as one smooth line: `s` 0 is the root, 1 the middle joint, 2 the end.
 * Near the middle joint the line rounds the corner, so a bent elbow or knee stays
 * one continuous surface and keeps its thickness.
 */
export function limbSpine(a: Point, b: Point, c: Point): Spine {
  const [ux, uy] = unit(b.x - a.x, b.y - a.y);
  const [vx, vy] = unit(c.x - b.x, c.y - b.y);
  const first = Math.hypot(b.x - a.x, b.y - a.y);
  const second = Math.hypot(c.x - b.x, c.y - b.y);
  const r = Math.min(first, second) * 0.32;
  const from = { x: b.x - ux * r, y: b.y - uy * r };
  const to = { x: b.x + vx * r, y: b.y + vy * r };
  return (s) => {
    const d = s <= 1 ? s * first : first + (s - 1) * second;
    if (r > 0 && Math.abs(d - first) < r) {
      const t = (d - first + r) / (2 * r);
      const u = 1 - t;
      let tx = u * (b.x - from.x) + t * (to.x - b.x);
      let ty = u * (b.y - from.y) + t * (to.y - b.y);
      // A fully folded joint has no direction at its midpoint; borrow the next bone's.
      if (Math.hypot(tx, ty) < 0.05) [tx, ty] = [vx, vy];
      const [dx, dy] = unit(tx, ty);
      return { x: u * u * from.x + 2 * u * t * b.x + t * t * to.x, y: u * u * from.y + 2 * u * t * b.y + t * t * to.y, dx, dy };
    }
    return d < first
      ? { x: a.x + ux * d, y: a.y + uy * d, dx: ux, dy: uy }
      : { x: b.x + vx * (d - first), y: b.y + vy * (d - first), dx: vx, dy: vy };
  };
}

/** A curved back from hips to neck: the pelvis tilts less than the chest. */
export function torsoSpine(hip: Point, neck: Point, pelvis: number): Spine {
  const reachLen = Math.hypot(neck.x - hip.x, neck.y - hip.y) * 0.46;
  const mid = { x: hip.x + Math.sin(pelvis) * reachLen, y: hip.y - Math.cos(pelvis) * reachLen };
  return (s) => {
    const t = s;
    const u = 1 - t;
    const [dx, dy] = unit(u * (mid.x - hip.x) + t * (neck.x - mid.x), u * (mid.y - hip.y) + t * (neck.y - mid.y));
    return { x: u * u * hip.x + 2 * u * t * mid.x + t * t * neck.x, y: u * u * hip.y + 2 * u * t * mid.y + t * t * neck.y, dx, dy };
  };
}

export interface RibbonOptions {
  /** +1 if "front" is to the right of travel going down (limbs), -1 going up (torso). */
  side: 1 | -1;
  /** Scales every width. */
  width?: number;
  /** Added to both sides, for cloth worn over skin. */
  pad?: number;
  /** Extra width growing toward the end, for loose sleeves and cuffs. */
  flare?: number;
  /** Round the start or end over, as a shoulder or wrist. */
  capStart?: boolean;
  capEnd?: boolean;
  steps?: number;
}

export function ribbon(spine: Spine, profile: Profile, from: number, to: number, o: RibbonOptions): Sheet {
  const { side, width = 1, pad = 0, flare = 0, capStart = false, capEnd = false } = o;
  // Short stretches need fewer segments; two bones' worth gets the full count.
  const steps = o.steps ?? Math.max(4, Math.ceil(Math.abs(to - from) * 6));
  const left: Point[] = [];
  const right: Point[] = [];
  const row = (s: number, forward: number, shrink: number) => {
    const at = spine(s);
    const [front, back] = widthAt(profile, s);
    const extra = pad + flare * ((s - from) / (to - from || 1)) ** 2;
    const f = (front * width + extra) * shrink;
    const b = (back * width + extra) * shrink;
    const [nx, ny] = [at.dy * side, -at.dx * side];
    const [x, y] = [at.x + at.dx * forward, at.y + at.dy * forward];
    left.push({ x: x - nx * b, y: y - ny * b });
    right.push({ x: x + nx * f, y: y + ny * f });
  };
  const cap = (s: number, sign: -1 | 1) => {
    const [front, back] = widthAt(profile, s);
    const r = ((front + back) / 2) * width + pad + (sign > 0 ? flare : 0);
    const angles = sign < 0 ? [1.35, 0.95, 0.5] : [0.5, 0.95, 1.35];
    for (const a of angles) row(s, sign * r * Math.sin(a), Math.cos(a));
  };
  if (capStart) cap(from, -1);
  for (let i = 0; i <= steps; i++) row(from + ((to - from) * i) / steps, 0, 1);
  if (capEnd) cap(to, 1);
  return { left, right };
}

/** A flat patch lying on a spine: each corner is [s, v], v from -1 (back) to 1 (front). */
export function patch(
  spine: Spine, profile: Profile, side: 1 | -1, width: number,
  lower: readonly [number, number][], upper: readonly [number, number][],
): Sheet {
  const place = ([s, v]: [number, number]): Point => {
    const at = spine(s);
    const [front, back] = widthAt(profile, s);
    const offset = v * (v > 0 ? front : back) * width;
    return { x: at.x + at.dy * side * offset, y: at.y - at.dx * side * offset };
  };
  return { left: lower.map(place), right: upper.map(place) };
}

export interface SkirtShape {
  /** Waist edge, back then front. */
  waist: [Point, Point];
  /** Hip, knee and ankle of each leg. */
  legs: [Point, Point, Point][];
  length: number;
  flare: number;
  /** Uneven hem depths from back to front, as parts of the length. */
  hem: readonly number[];
  /** Sideways trail of the hem from movement. */
  trail: number;
}

/** A skirt, hakama or robe. Its hem is carried by the legs, so they can't poke through. */
export function skirtSheet(o: SkirtShape): Sheet {
  const onLeg = ([hip, knee, ankle]: [Point, Point, Point], d: number): Point => {
    const spine = limbSpine(hip, knee, ankle);
    const thigh = Math.hypot(knee.x - hip.x, knee.y - hip.y);
    const shin = Math.hypot(ankle.x - knee.x, ankle.y - knee.y);
    return spine(Math.min(2, d <= thigh ? d / thigh : 1 + (d - thigh) / shin));
  };
  const n = o.hem.length;
  const top: Point[] = [];
  const bottom: Point[] = [];
  const [a, b] = o.legs.map((leg) => onLeg(leg, o.length));
  let [rear, lead] = a.x < b.x ? [a, b] : [b, a];
  // A long robe has to wrap the knees too: a folded leg's ankle can sit inside its own knee.
  for (const [hip, knee] of o.legs) {
    if (o.length <= Math.hypot(knee.x - hip.x, knee.y - hip.y)) continue;
    if (knee.x - 3 < rear.x) rear = { x: knee.x - 3, y: Math.max(rear.y, knee.y) };
    if (knee.x + 3 > lead.x) lead = { x: knee.x + 3, y: Math.max(lead.y, knee.y) };
  }
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    top.push({ x: o.waist[0].x + (o.waist[1].x - o.waist[0].x) * u, y: o.waist[0].y + (o.waist[1].y - o.waist[0].y) * u });
    const x = rear.x - o.flare + (lead.x - rear.x + o.flare * 2) * u - o.trail * (1 - u * 0.5);
    const y = Math.min(-2, rear.y + (lead.y - rear.y) * u + 2);
    bottom.push({ x: top[i].x + (x - top[i].x) * o.hem[i], y: top[i].y + (y - top[i].y) * o.hem[i] });
  }
  return { left: top, right: bottom };
}

/** A cape as a short chain: each link swings a little further than the one above. */
export function capeSheet(neck: Point, angle: number, swing: number, wave: number, length: number, width: number): Sheet {
  const links = 7;
  const left: Point[] = [];
  const right: Point[] = [];
  let [x, y] = [neck.x - 5 * width, neck.y + 2];
  for (let i = 0; i <= links; i++) {
    const t = i / links;
    // 0 hangs straight down; positive streams backward.
    // It drops from the shoulders first and streams out lower down, so the cloth curves.
    const a = angle * (0.5 + 0.75 * t) + swing * t + Math.sin(wave - t * 3) * 0.14 * t;
    const half = (5 + 11.5 * t) * width;
    const [dx, dy] = [-Math.sin(a), Math.cos(a)];
    const notch = i === links ? 4 : 0;
    left.push({ x: x - dy * half + dx * notch, y: y + dx * half + dy * notch });
    right.push({ x: x + dy * half - dx * notch * 0.4, y: y - dx * half - dy * notch * 0.4 });
    x += (dx * length) / links;
    y = Math.min(-1, y + (dy * length) / links);
  }
  return { left, right };
}
