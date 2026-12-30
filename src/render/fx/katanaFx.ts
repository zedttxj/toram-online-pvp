/**
 * Signature effects for Kasumisetsu Getsuka, Tenryu Ransei and Zantei Settetsu, after the Toram
 * footage (docs/animation/katana-skill-vfx-and-animation-reference.md). Each hit is
 * drawn from the same `at` list the damage uses, so cut and number stay together.
 * Drawn on the caster's layers, which the caller has already cleared.
 */
import { clamp, crescent, easeOut, type Ink, type Layers, noise, shard } from './brush';

export interface SkillCast {
  id: string;
  frame: number;
  startup: number;
  /** Frames after startup on which each hit lands. */
  at: readonly number[];
  x: number;
  y: number;
  facing: number;
  /** How high the caster is drawn. */
  lift?: number;
}

/** Misty rose: pale, translucent cuts. */
const BLOSSOM: Ink = { rim: 0x7a2450, body: 0xff77b0, inner: 0xffb8d6, edge: 0xffe0ee, core: 0xffffff };
/** Dragon gold: hard and bright, with a dark edge. */
const DRAGON: Ink = { rim: 0x5a3400, body: 0xffb52e, inner: 0xffd976, edge: 0xfff1c4, core: 0xffffff };
/** Cold steel: Zantei keeps its own cyan so it is not mistaken for Tenryu. */
const FROST: Ink = { rim: 0x06404f, body: 0x2fc6d8, inner: 0x8ff0f5, edge: 0xdcfdff, core: 0xffffff };

/** A petal: two blunt splinters, turning over as it falls. */
function petal(l: Layers, x: number, y: number, seed: number, age: number, alpha: number): void {
  const turn = seed * 6.28 + age * 0.13;
  const flip = Math.abs(Math.sin(age * 0.17 + seed * 9));
  shard(l.body, x, y, turn, 11 + 6 * noise(seed * 200), 1 + 3.6 * flip, seed > 0.5 ? BLOSSOM.body : BLOSSOM.inner, alpha);
  shard(l.glow, x, y, turn, 6, 1.4 * flip, BLOSSOM.edge, alpha * 0.8);
}

// Tilt, height and length of each Kasumisetsu cut, matching the body's
// down, level, rising and overhead strokes. The fifth is the Zan'i follow-up.
const BLOSSOM_CUTS = [
  { tilt: 0.55, lift: 8, size: 92 },
  { tilt: -0.08, lift: 0, size: 104 },
  { tilt: -0.62, lift: -6, size: 98 },
  { tilt: 1.25, lift: 10, size: 88 },
  { tilt: 0.12, lift: 4, size: 150 },
];

function kasumisetsu(l: Layers, c: SkillCast): void {
  const { frame, facing, x, y } = c;
  const t = frame - c.startup;
  const hx = x + facing * 88;
  const chest = y - 62;

  // A veil forms round the caster: broken arcs turning into a dome, not a ring.
  const veil = clamp(frame / 8) * (1 - clamp((t - 2) / 12));
  if (veil > 0) {
    const r = 46 + 58 * easeOut(frame / c.startup);
    for (let i = 0; i < 6; i++) {
      const turn = i * 1.05 + facing * frame * (0.11 + 0.014 * i);
      const squash = 0.55 + 0.45 * noise(i + 3);
      crescent(l, x, y - 56, r * (0.82 + 0.2 * noise(i)), r * squash, (noise(i + 9) - 0.5) * 1.6,
        turn, facing * 1.9, 8.5, veil * 0.85, true, BLOSSOM);
    }
    shard(l.glow, x + 80, chest, 0, 170 * veil, 1.8, BLOSSOM.inner, veil);
    shard(l.glow, x - 80, chest, Math.PI, 170 * veil, 1.8, BLOSSOM.inner, veil);
  }

  c.at.forEach((hit, i) => {
    const age = t - hit;
    if (age < -1 || age > 20) return;
    const followUp = i >= 4;
    const cut = BLOSSOM_CUTS[Math.min(i, 4)];
    const grow = easeOut((age + 2) / 5);
    const tilt = facing * cut.tilt;
    const rx = cut.size;
    const ry = rx * 0.24;
    const start = Math.PI / 2 - facing * 1.4;
    crescent(l, hx - Math.sin(-tilt) * ry, chest + cut.lift - ry * Math.cos(tilt), rx, ry, tilt,
      start, facing * 2.6 * grow, (followUp ? 34 : 18) * (1 - clamp((age - 7) / 13)), 0.85 * (1 - clamp((age - 9) / 11)), false, BLOSSOM);
    const glint = 1 - clamp(age / 7);
    for (let p = 0; p < 4; p++) shard(l.glow, hx, chest + cut.lift, tilt + (p * Math.PI) / 2, (p % 2 ? 40 : 100) * glint, 3.5 * glint, BLOSSOM.core, glint);
  });

  // Petals: a few with every cut, a storm with the follow-up.
  c.at.forEach((hit, i) => {
    const age = t - hit;
    if (age < 0) return;
    const count = i >= 4 ? 46 : 6;
    const fade = 1 - clamp((c.startup + 52 - frame) < 18 ? 1 - (c.startup + 52 - frame) / 18 : 0);
    for (let p = 0; p < count; p++) {
      const k = i * 17 + p;
      const turn = noise(k + 40) * Math.PI * 2;
      const reach = (24 + (i >= 4 ? 130 : 70) * noise(k + 60)) * easeOut(age / 16);
      const px = hx + Math.cos(turn) * reach + Math.sin(age * 0.14 + k) * 9;
      const py = chest + Math.sin(turn) * reach * 0.7 + age * age * 0.035 * (0.5 + noise(k + 80));
      petal(l, px, Math.min(py, y - 2), noise(k + 100), age, fade);
    }
  });
}

interface Cut {
  tilt: number;
  /** Height of the loop against its width: small is a level cut, large an upright one. */
  flat: number;
  /** -1 runs the trail the other way, for a returning stroke. */
  way: 1 | -1;
}

const TENRYU_CUTS: readonly Cut[] = [
  { tilt: 0.3, flat: 0.34, way: 1 },
  { tilt: -0.75, flat: 0.42, way: 1 },
  { tilt: 0.7, flat: 0.4, way: 1 },
  { tilt: -0.05, flat: 0.2, way: 1 },
];
// In the order of the body's strokes: down-diagonal, rising, returning level, overhead drop.
const ZANTEI_CUTS: readonly Cut[] = [
  { tilt: 0.65, flat: 0.34, way: 1 },
  { tilt: -0.7, flat: 0.38, way: -1 },
  { tilt: -0.06, flat: 0.2, way: -1 },
  { tilt: 1.3, flat: 0.34, way: 1 },
];

/** A quick sword trail and a needle star for every hit: shared by Tenryu and Zantei. */
function sweeps(l: Layers, c: SkillCast, ink: Ink, cuts: readonly Cut[]): void {
  const { frame, facing, x, y } = c;
  const t = frame - c.startup;
  const hx = x + facing * 84;
  const chest = y - 62;
  c.at.forEach((hit, i) => {
    // The blade trail leads the hit by the same 3 frames as the body's cut.
    const lead = t - hit + 3;
    const age = t - hit;
    if (lead >= 0 && lead <= 9) {
      const grow = easeOut((lead + 1) / 4);
      const { tilt, flat, way } = cuts[i % cuts.length];
      const start = Math.PI / 2 + facing * way * 1.9;
      crescent(l, x + facing * 14, chest - 14, 112 + 8 * i, (112 + 8 * i) * flat, facing * tilt,
        start, -facing * way * 3.3 * grow, 17 * (1 - clamp((lead - 3) / 6)), 1 - clamp((lead - 4) / 5), true, ink);
    }
    // Impact: a needle star at a slightly different spot each time. No explosion.
    if (age >= 0 && age <= 9) {
      const fade = 1 - age / 10;
      const sx = hx + (noise(i + 12) - 0.5) * 44;
      const sy = chest + (noise(i + 24) - 0.5) * 48;
      for (let p = 0; p < 9; p++) {
        const turn = i * 0.7 + (p / 9) * Math.PI * 2 + (noise(p + i * 9) - 0.5) * 0.4;
        const long = (p % 3 === 0 ? 92 : 40) * easeOut((age + 2) / 4);
        const gap = 6 + age * 3;
        shard(l.body, sx + Math.cos(turn) * (gap + long * 0.7), sy + Math.sin(turn) * (gap + long * 0.7), turn, long, 2.6 * fade, ink.body, fade);
        shard(l.glow, sx + Math.cos(turn) * (gap + long * 0.7), sy + Math.sin(turn) * (gap + long * 0.7), turn, long * 0.8, 1.2 * fade, ink.core, fade);
      }
      for (let p = 0; p < 10; p++) {
        const turn = (p / 10) * Math.PI * 2 + age * 0.05;
        const r = 16 + age * 5;
        shard(l.glow, sx + Math.cos(turn) * r, sy + Math.sin(turn) * r, turn + Math.PI / 2, 15, 1.6 * fade, ink.edge, fade);
      }
    }
  });
}

const tenryu = (l: Layers, c: SkillCast): void => sweeps(l, c, DRAGON, TENRYU_CUTS);
const zantei = (l: Layers, c: SkillCast): void => sweeps(l, c, FROST, ZANTEI_CUTS);

export const KATANA_FX: Record<string, (l: Layers, c: SkillCast) => void> = { kasumisetsu, tenryu, zantei };
