import * as Phaser from 'phaser';
import { FLOOR_Y } from '../../config';
import type { Fighter } from '../../core/Fighter';
import { AURA, AURA_STYLE, type AuraLevel, type AuraStyle, type MoteShape } from '../../data/auras';
import { themeFor } from '../../data/fx';
import { inked, isWebGL } from '../../textures/paint';
import type { LocalLight } from '../lighting/LitRig';
import { AuraClock, type AuraBeat } from './auraPhase';
import { mix, palette, type Palette } from './palette';

/** Where the aura is drawn this frame: the floor point under the fighter and the body above it. */
export interface AuraPlace {
  x: number;
  /** Height of the feet. Above the floor in a jump or somersault. */
  feet: number;
  facing: 1 | -1;
  /** 0 hides the aura along with a fighter who has all but vanished. */
  alpha: number;
}

/** Floor effects are squashed by this much to lie on the ground. */
const FLAT = 0.26;
/** Behind the fighters (depth 10) and above their shadows (8), so nothing is ever covered. */
const DEPTH = 8.6;
/** The middle of the body, above the feet: where energy gathers and bursts from. */
const CORE = -62;
const TAU = Math.PI * 2;

/** A repeatable random number from 0 to 1. */
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const ease = (t: number) => t * t * (3 - 2 * t);
const clamp = (t: number) => Math.min(1, Math.max(0, t));

/** White particle shapes, tinted per fighter. Made once per game and shared. */
function shapeTexture(scene: Phaser.Scene, shape: MoteShape): string {
  const key = `aura-${shape}`;
  if (scene.textures.exists(key)) return key;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  const points: Record<MoteShape, number[]> = {
    // Long and soft, flying point first along x.
    petal: [2, 12, 14, 6, 30, 8, 46, 12, 30, 16, 14, 18],
    diamond: [12, 12, 24, 3, 36, 12, 24, 21],
    // Lopsided and jagged, so a burst of them never looks arranged.
    shard: [1, 14, 17, 9, 20, 2, 27, 10, 47, 11, 29, 15, 31, 22, 19, 16],
  };
  const p = points[shape];
  const outline = Array.from({ length: p.length / 2 }, (_, i) => new Phaser.Math.Vector2(p[i * 2], p[i * 2 + 1]));
  g.lineStyle(5, 0xffffff, 0.28).strokePoints(outline, true);
  g.fillStyle(0xffffff, 1).fillPoints(outline, true);
  g.generateTexture(key, 48, 24);
  g.destroy();
  return key;
}

/** A particle. Positions are offsets from the fighter's feet, so it travels with them. */
interface Particle {
  image: Phaser.GameObjects.Image;
  x: number;
  y: number;
  /** Where it was when the phase changed, and how it was moving. */
  fromX: number;
  fromY: number;
  vx: number;
  vy: number;
}

interface Shard {
  image: Phaser.GameObjects.Image;
  angle: number;
  speed: number;
  age: number;
  life: number;
  color: number;
}

/**
 * The energy around one fighter, in layers: a floor pool and wisps, ribbons
 * winding up the body, flowing particles, and on release a jagged shock and
 * flying shards. AuraClock says which movement it is in; particles carry their
 * positions from one to the next, so nothing jumps. It reads the fighter and
 * never writes to it.
 */
export class CharacterAura {
  private readonly style: AuraStyle;
  private readonly clock = new AuraClock();
  private readonly lines: Phaser.GameObjects.Graphics;
  private readonly pool: Phaser.GameObjects.Image;
  private readonly glow: Phaser.GameObjects.Image;
  private readonly motes: Particle[];
  private readonly shards: Shard[];
  private colors!: Palette;
  private color = 0xffffff;
  private time = 0;
  private phase: AuraBeat['phase'] = 'rest';
  /** Seconds since the last release, and how big it was. */
  private shock = 9;
  private shockPower = 0;
  private bursts = 0;
  private at: AuraPlace = { x: 0, feet: FLOOR_Y, facing: 1, alpha: 0 };
  /** Keeps a skill's color while the energy settles after it. */
  private lastSkill: string | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    cls: Fighter['def']['id'],
    private readonly side: 0 | 1,
    private readonly quality: AuraLevel,
  ) {
    this.style = AURA_STYLE[cls];
    // Two of the same class never breathe in step.
    this.time = side * 1.3;
    const base = themeFor(cls, side).edge;
    const image = (key: string) =>
      scene.add
        // Canvas can't tint, so it gets a copy in the class color.
        .image(0, 0, isWebGL(scene) ? key : inked(scene, key, base))
        .setBlendMode('ADD')
        .setDepth(DEPTH)
        .setVisible(false);
    this.pool = image('fxGlow');
    this.glow = image('fxGlow');
    this.lines = scene.add.graphics().setBlendMode('ADD').setDepth(DEPTH);
    const full = quality === 'full';
    const own = shapeTexture(scene, this.style.shape);
    const jagged = shapeTexture(scene, 'shard');
    this.motes = Array.from({ length: full ? AURA.motes : 0 }, (_, i) => ({
      // Two of the class's shape to each soft dot.
      image: image(i % 3 === 2 ? 'fxGlow' : own),
      x: 0, y: CORE, fromX: 0, fromY: CORE, vx: 0, vy: 0,
    }));
    this.shards = Array.from({ length: full ? AURA.shards : 0 }, () => ({
      image: image(jagged), angle: 0, speed: 0, age: 1, life: 1, color: 0xffffff,
    }));
  }

  /** `dt` in seconds. */
  sync(f: Fighter, place: AuraPlace, dt: number): void {
    this.at = place;
    this.time += dt;
    this.shock += dt;
    const beat = this.clock.step(f, dt);
    this.colors = palette(themeFor(f.def.id, this.side, f.charging?.id ?? f.action?.def.id ?? this.lastSkill));
    if (f.charging || f.action) this.lastSkill = f.charging?.id ?? f.action!.def.id;
    else if (beat.phase === 'rest') this.lastSkill = null;
    this.color = this.tone(0, beat.clash);

    if (beat.phase !== this.phase || beat.burst) this.changePhase(beat);

    const shown = beat.level > 0.02 && place.alpha > 0.2;
    const breath = Math.sin((this.time / this.style.breath) * TAU);
    /** Fades the floor effects as the fighter leaves the ground. */
    const grounded = 1 - clamp((FLOOR_Y - place.feet) / 150) * 0.7;
    const strength = place.alpha * clamp(beat.level / AURA.idle);
    /** A sharp pop at the instant of release. */
    const flash = clamp(1 - this.shock / 0.18) * this.shockPower;

    this.paint(this.pool, this.color);
    this.pool.setVisible(shown)
      .setPosition(place.x, place.feet + 2)
      .setScale(1.6 + beat.level * 0.8 + breath * 0.08 + flash * 0.5, 0.34 + beat.level * 0.12)
      .setAlpha((0.3 + beat.level * 0.3 + breath * 0.08) * strength * grounded);

    // The glow tightens into a bright core while gathering, then blows wide.
    const tight = beat.gather * (1 - beat.clash);
    this.paint(this.glow, this.color);
    this.glow.setVisible(shown && this.quality === 'full')
      .setPosition(place.x, place.feet + CORE)
      .setScale(1.6 - tight * 0.5 + breath * 0.1 + flash * 1.2, 2.4 - tight * 0.7 + breath * 0.18 + flash * 0.9)
      .setAlpha(Math.min(0.6, AURA.glow * (0.4 + beat.level + tight * 0.4) + flash * 0.14) * strength);

    this.lines.clear().setVisible(shown);
    if (shown) {
      this.drawFloor(beat, strength * grounded);
      if (this.quality === 'full') this.drawRibbons(beat, strength, breath);
      this.drawShock(strength * grounded);
    }
    this.motes.forEach((mote, i) => {
      this.moveMote(mote, i, beat, dt);
      mote.image.setVisible(shown);
    });
    this.moveShards(dt, strength);
  }

  /** One of three related colors, sliding to its clashing partner as the energy destabilizes. */
  private tone(i: number, clash: number): number {
    const k = i % 3;
    return mix(this.colors.calm[k], this.colors.clash[k], clamp(clash * 1.15 - k * 0.05));
  }

  private paint(image: Phaser.GameObjects.Image, color: number): void {
    if (isWebGL(this.scene)) image.setTint(color);
  }

  private changePhase(beat: AuraBeat): void {
    this.phase = beat.phase;
    for (const [i, m] of this.motes.entries()) {
      m.fromX = m.x;
      m.fromY = m.y;
      if (beat.phase === 'release') {
        // Each leaves at its own odd angle and speed: the harmony breaks.
        const n = i + this.bursts * 31;
        const angle = Math.atan2(m.y - CORE, m.x) + (hash(n) - 0.5) * 2.2;
        const speed = (150 + hash(n + 0.5) * 320) * (0.5 + beat.power * 0.5);
        m.vx = Math.cos(angle) * speed;
        m.vy = Math.sin(angle) * speed * 0.75;
      }
    }
    if (beat.phase !== 'release') return;
    this.bursts++;
    this.shock = 0;
    this.shockPower = beat.power;
    const count = Math.round(this.shards.length * (0.3 + beat.power * 0.7));
    this.shards.forEach((s, i) => {
      if (i >= count) return;
      const n = i * 7 + this.bursts * 13;
      // Uneven spacing on purpose: clumps and gaps read as violence.
      s.angle = hash(n) * TAU;
      s.speed = (190 + hash(n + 1) * 300) * (0.55 + beat.power * 0.45);
      s.age = 0;
      s.life = 0.2 + hash(n + 2) * 0.22;
      s.color = this.colors.clash[i % 3];
    });
  }

  /** Where a particle belongs when at rest: each class has its own way of drifting. */
  private home(i: number, breath: number): { x: number; y: number; fade: number } {
    const { facing } = this.at;
    const seed = (i * 0.618034) % 1;
    const p = (this.time * (0.2 + seed * 0.16) + seed * 7) % 1;
    const side = hash(i) * 2 - 1;
    const fade = Math.sin(p * Math.PI);
    switch (this.style.mote) {
      case 'orbit': {
        const around = p * TAU;
        return { x: Math.cos(around) * 42, y: -24 - seed * 80 + Math.sin(around) * 9, fade: 0.45 + 0.55 * Math.max(0, Math.sin(around)) };
      }
      case 'drift':
        return { x: facing * (22 - p * 76) + side * 14, y: -16 - seed * 90 - p * 24 + Math.sin(p * Math.PI * 4) * 6, fade };
      case 'spark':
        return { x: side * 40 + Math.sin(this.time * 9 + i * 2) * 4, y: -10 - p * 108 + Math.cos(this.time * 11 + i) * 4, fade: fade * (0.6 + 0.4 * Math.sin(this.time * 14 + i * 3)) };
      case 'sink':
        return { x: side * 44 + Math.sin(p * TAU + i) * 8, y: -128 + p * 118, fade };
      default:
        return { x: side * (38 - p * 14) + breath * 2, y: -p * 122, fade };
    }
  }

  private moveMote(m: Particle, i: number, beat: AuraBeat, dt: number): void {
    const seed = hash(i + 4);
    const home = this.home(i, Math.sin((this.time / this.style.breath) * TAU));
    const beforeX = m.x, beforeY = m.y;
    let alpha = home.fade * 0.8;
    let length = 0.55;
    if (beat.phase === 'gather') {
      // Three evenly spaced arms spiral inward on one shared pulse.
      const arm = (i % 3) * (TAU / 3);
      const along = (this.time * 0.9 + Math.floor(i / 3) / Math.ceil(this.motes.length / 3)) % 1;
      const radius = (1 - along) * (78 - beat.gather * 30) + 9;
      const angle = arm + along * 4.2 + this.time * Math.sign(this.style.spin) * 2.4;
      const blend = ease(clamp(beat.t / 0.14));
      m.x = Phaser.Math.Linear(m.fromX, Math.cos(angle) * radius, blend);
      m.y = Phaser.Math.Linear(m.fromY, CORE + Math.sin(angle) * radius * 1.15, blend);
      const pulse = 0.82 + 0.18 * Math.sin(this.time * (8 + beat.gather * 10));
      alpha = clamp(along * 3) * clamp((1 - along) * 5) * pulse * (0.55 + beat.gather * 0.45);
      length = 0.6 + beat.gather * 0.25;
    } else if (beat.phase === 'release') {
      const drag = Math.exp(-dt * 6);
      m.vx *= drag;
      m.vy *= drag;
      const jitter = Math.floor(this.time * 30) * 17 + i;
      m.x += m.vx * dt + (hash(jitter) - 0.5) * 5;
      m.y += m.vy * dt + (hash(jitter + 0.3) - 0.5) * 5;
      alpha = 1;
      length = 1.05;
    } else if (beat.phase === 'recover') {
      // Coast on what is left of the burst while easing home.
      const k = ease(clamp(beat.t / AURA.recover));
      const drag = Math.exp(-dt * 7);
      m.vx *= drag;
      m.vy *= drag;
      m.fromX += m.vx * dt;
      m.fromY += m.vy * dt;
      m.x = Phaser.Math.Linear(m.fromX, home.x, k);
      m.y = Phaser.Math.Linear(m.fromY, home.y, k);
      alpha = Phaser.Math.Linear(0.9, home.fade * 0.8, k);
      length = Phaser.Math.Linear(0.8, 0.55, k);
    } else {
      m.x = home.x;
      m.y = home.y;
    }
    const image = m.image;
    this.paint(image, this.tone(i, beat.clash));
    image.setPosition(this.at.x + m.x, this.at.feet + m.y).setAlpha(clamp(alpha * this.at.alpha));
    const size = 0.75 + seed * 0.5;
    if (i % 3 === 2) image.setScale(0.14 * size).setRotation(0);
    else {
      image.setScale(length * size * 0.62, size * (beat.phase === 'release' ? 0.38 : 0.52));
      const dx = m.x - beforeX, dy = m.y - beforeY;
      // Point the way it is going.
      if (dx * dx + dy * dy > 0.04) image.setRotation(Math.atan2(dy, dx));
    }
  }

  private moveShards(dt: number, strength: number): void {
    for (const s of this.shards) {
      s.age += dt;
      const t = s.age / s.life;
      s.image.setVisible(t < 1 && strength > 0);
      if (t >= 1) continue;
      const out = 14 + s.speed * s.life * (1 - (1 - t) ** 2.4) * 0.62;
      this.paint(s.image, s.color);
      s.image
        .setPosition(this.at.x + Math.cos(s.angle) * out, Math.min(FLOOR_Y, this.at.feet + CORE + Math.sin(s.angle) * out * 0.8))
        .setRotation(s.angle)
        .setScale(1.25 * (1 - t * 0.6), 0.75 * (1 - t))
        .setAlpha((1 - t * t) * strength);
    }
  }

  /** A stroke through points that swells and fades along its length. */
  private stroke(points: [number, number][], color: number, width: number, alpha: number): void {
    for (let i = 1; i < points.length; i++) {
      const swell = Math.sin(((i - 0.5) / (points.length - 1)) * Math.PI);
      this.lines.lineStyle(width * (0.3 + swell), color, clamp(alpha * (0.25 + swell * 0.75)));
      this.lines.lineBetween(...points[i - 1], ...points[i]);
    }
  }

  /**
   * Wisps on the ground, of unequal length. Idle they wander; gathering they fall
   * into step and close in; settling they spread out again like a soft ripple.
   */
  private drawFloor(beat: AuraBeat, strength: number): void {
    const { x, feet } = this.at;
    const dir = Math.sign(this.style.spin);
    for (let w = 0; w < 4; w++) {
      const sync = beat.gather;
      const wander = 0.55 + 0.45 * hash(w) + Math.sin(this.time * 0.7 + w * 2) * 0.12;
      // All four close in together, one wave after another on the same beat.
      const closing = 1 - ((this.time * 1.5 + w * 0.25) % 1);
      let radius = this.style.reach * Phaser.Math.Linear(wander * 0.75, 0.2 + closing * 0.85, sync);
      if (beat.phase === 'recover') radius *= 1 + Math.sin(clamp(beat.t / AURA.recover) * Math.PI) * 0.35 * this.shockPower;
      const start = Phaser.Math.Linear(hash(w + 9) * TAU + this.time * dir * (0.5 + w * 0.23), w * (TAU / 4) + this.time * dir * 2.6, sync);
      const sweep = Phaser.Math.Linear(0.8 + hash(w + 3) * 1.3, 1.25, sync);
      const points = Array.from({ length: 9 }, (_, i): [number, number] => {
        const a = start + (sweep * i) / 8;
        return [x + Math.cos(a) * radius, feet + 3 + Math.sin(a) * radius * FLAT];
      });
      this.stroke(points, this.tone(w, beat.clash), 2.2, (0.5 + beat.level * 0.4) * (1 - beat.clash * 0.7) * strength);
    }
  }

  /**
   * Energy winding up the body. In resonance the ribbons are evenly spaced and
   * smooth; in dissonance they fall out of step, kink and cross.
   */
  private drawRibbons(beat: AuraBeat, strength: number, breath: number): void {
    const { x, feet } = this.at;
    const { strands, twist, spin } = this.style;
    const tick = Math.floor(this.time * 24);
    const wild = beat.clash;
    const flash = clamp(1 - this.shock / 0.18) * this.shockPower;
    for (let s = 0; s < strands; s++) {
      const phase = (s * TAU) / strands + wild * (hash(s + this.bursts) - 0.5) * 3;
      const turnRate = this.time * spin * TAU * (1 + beat.gather * 1.4);
      const points = Array.from({ length: 15 }, (_, i): [number, number] => {
        const h = i / 14;
        const around = h * twist * Math.PI + turnRate + phase;
        const radius = (Phaser.Math.Linear(36, 19 + 12 * (1 - h), beat.gather) + breath * 3 + flash * 30) * (0.55 + 0.45 * Math.sin(h * Math.PI));
        const kink = wild * (hash(tick * 31 + s * 7 + Math.floor(i / 2)) - 0.5) * 34;
        return [x + Math.cos(around) * radius + kink, feet - 4 - h * 118 + Math.sin(around) * 6 + kink * 0.4];
      });
      const alpha = 0.14 + beat.gather * 0.46 + wild * 0.34;
      const color = this.tone(s, wild);
      this.stroke(points, color, 3.6 - wild * 1.2, alpha * strength);
      // A thin bright thread down the middle gives each ribbon depth.
      this.stroke(points, mix(color, 0xffffff, 0.65), 1, alpha * strength * 0.9);
    }
  }

  /** Two jagged rings in opposing colors, out of step with each other. */
  private drawShock(strength: number): void {
    const { x, feet } = this.at;
    const life = 0.38;
    for (let ring = 0; ring < 2; ring++) {
      const t = (this.shock - ring * 0.05) / life;
      if (t < 0 || t >= 1) continue;
      const radius = 18 + this.style.reach * (0.8 + this.shockPower * 0.9) * (1 - (1 - t) ** 3) * (ring ? 0.72 : 1);
      const n = 22;
      const points = Array.from({ length: n + 1 }, (_, i): [number, number] => {
        const k = i % n;
        const a = (k / n) * TAU + ring * 0.3 + (hash(k + this.bursts * 5 + ring) - 0.5) * 0.2;
        const r = radius * (0.74 + hash(k * 3 + ring * 41 + this.bursts) * 0.52);
        return [x + Math.cos(a) * r, feet + 3 + Math.sin(a) * r * FLAT];
      });
      this.lines.lineStyle((4.5 - ring * 2) * (1 - t * 0.6), this.colors.clash[ring * 2], clamp((1 - t) * strength));
      for (let i = 1; i <= n; i++) {
        // Broken in places, so it never reads as a tidy circle.
        if (hash(i * 11 + this.bursts + ring) > 0.18) this.lines.lineBetween(...points[i - 1], ...points[i]);
      }
    }
  }

  /** The aura lights its own fighter through the character shader as it builds and bursts. */
  light(): LocalLight | null {
    const beat = this.clock.beat;
    const surge = (beat.level - AURA.idle) / (1 - AURA.idle);
    if (surge < 0.1 || this.at.alpha <= 0.2) return null;
    const flash = clamp(1 - this.shock / 0.2) * this.shockPower;
    return { x: this.at.x + this.at.facing * 6, y: this.at.feet - 8, color: this.color, power: AURA.light * surge + flash * 0.1, radius: 120 + flash * 50 };
  }

  destroy(): void {
    for (const object of [this.pool, this.glow, this.lines]) object.destroy();
    for (const p of [...this.motes, ...this.shards]) p.image.destroy();
  }
}
