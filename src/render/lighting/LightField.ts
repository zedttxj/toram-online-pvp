import * as Phaser from 'phaser';
import { hitWeight, Weight } from '../../data/weight';
import { FLOOR_Y } from '../../config';
import type { Match } from '../../core/Match';
import { ELEMENT, GROUND_SCAR, type Power, skillLight } from '../../data/lighting';
import { themeFor } from '../../data/fx';
import type { GameEvent } from '../../core/types';
import { BowGlow, bowRims, bowSteady } from './bowLight';
import { type LightState, type LocalLight, lightingOn, MAX_LIGHTS } from './LitRig';

/** A light in the arena. With `x2` it is a line from x to x2, such as a beam. */
interface WorldLight extends LocalLight {
  x2?: number;
}

interface Pulse extends WorldLight {
  start: number;
  life: number;
}

interface Impact {
  x: number;
  y: number;
  color: number;
  power: Power;
  start: number;
}

/** Brightness, reach and length of a burst of light, by skill power. */
const BURST: [number, number, number][] = [[0, 0, 0], [0.4, 130, 10], [0.75, 210, 18], [1, 300, 26]];
/** How strong the white-hot mark on the target is, by power. */
const MARK = [0, 0.3, 0.7, 0.9];
/** Frames the mark takes to spread and fade. */
const MARK_FRAMES = 14;

/**
 * Every light the fighters can be lit by. Combat events add short bursts, and whatever
 * is still on screen (projectiles, beams, charging spells) shines while it lasts.
 * It only reads the match, so nothing here can change a fight.
 */
export class LightField {
  private pulses: Pulse[] = [];
  private steady: WorldLight[] = [];
  private readonly impacts: (Impact | null)[] = [null, null];
  private readonly on: boolean;
  private readonly bow: BowGlow;

  constructor(private readonly scene: Phaser.Scene) {
    this.on = lightingOn(scene);
    this.bow = new BowGlow(scene);
  }

  /** Wall-clock frames, so light keeps moving through hit-stop. */
  private now(): number {
    return (this.scene.time.now * 60) / 1000;
  }

  private burst(x: number, y: number, color: number, power: Power, floor = false): void {
    const [strength, radius, life] = BURST[power];
    if (!strength) return;
    this.pulses.push({ x, y, color, power: strength, radius, life, start: this.now() });
    if (!floor || power < 2) return;
    // A pool on the ground ties the light to the arena.
    const pool = this.scene.add.image(x, FLOOR_Y + 6, 'fxGlow').setTint(color).setBlendMode('ADD')
      .setDepth(8).setScale(radius / 40, radius / 220).setAlpha(0.45 * strength);
    this.scene.tweens.add({ targets: pool, alpha: 0, duration: life * 22, onComplete: () => pool.destroy() });
  }

  /** Short glowing splits in the floor, fading within a second. */
  private scar(x: number, color: number, size: number): void {
    const g = this.scene.add.graphics().setBlendMode('ADD').setDepth(8.5).setPosition(x, FLOOR_Y + 3);
    for (let i = 0; i < 7; i++) {
      const side = i % 2 ? 1 : -1;
      let px = side * i * 3;
      let py = (i % 3) * 2;
      for (let k = 1; k <= 3; k++) {
        const nx = px + side * (12 + ((i * 7 + k * 5) % 11)) * size;
        const ny = py + (((i + k) % 3) - 0.6) * 5;
        g.lineStyle(i < 3 ? 5 : 3.5, color, 0.6).lineBetween(px, py, nx, ny);
        // A hot core, so a dark theme colour still reads on the stone.
        g.lineStyle(1.5, 0xffe6c0, 0.9).lineBetween(px, py, nx, ny);
        px = nx;
        py = ny;
      }
    }
    this.scene.tweens.add({ targets: g, alpha: 0, delay: 180, duration: 620, onComplete: () => g.destroy() });
  }

  play(e: GameEvent): void {
    if (!this.on) return;
    // The Bow adds its second colour, and light on the ground and the air around.
    for (const { x, y, color, power } of bowRims(e)) this.burst(x, y, color, power);
    this.bow.play(e);
    if (e.type === 'slash' || e.type === 'cast' || e.type === 'buff' || e.type === 'blink') {
      const { power } = skillLight(e.src.skill, e.src.smite);
      const color = themeFor(e.src.cls, e.src.id, e.src.skill).edge;
      const x = e.type === 'slash' ? e.x + e.facing * Math.min(e.range * 0.45, 120) : e.x;
      const y = e.type === 'buff' || e.type === 'blink' ? e.y - 60 : e.y;
      // The Bow draws its own floor light (bowLight.ts).
      this.burst(x, y, color, power, e.type !== 'blink' && e.src.cls !== 'marksman' && e.src.cls !== 'bowgun');
      const scar = e.src.skill ? GROUND_SCAR[e.src.skill] : undefined;
      // Where the blow is aimed; Asura's opens under the feet.
      if (scar) this.scar(e.type === 'slash' ? e.x + e.facing * (e.src.skill === 'chariot_release' ? 60 : 80) : e.x, color, scar);
    }
    if (e.type === 'hit' && !e.resisted) {
      let { power } = skillLight(e.src.skill, e.src.smite);
      // A heavy hit of any kind earns at least a brief flash.
      if (hitWeight(e.src, e.more) >= Weight.Heavy && power < 1) power = 1;
      if (!power) return;
      const color = themeFor(e.src.cls, e.src.id, e.src.skill).edge;
      // Struck on the side facing the attacker.
      const x = e.x - e.dir * 12;
      this.burst(x - e.dir * 30, e.y - 6, color, power, e.src.cls !== 'marksman' && e.src.cls !== 'bowgun');
      this.impacts[e.target] = { x, y: e.y, color, power, start: this.now() };
    }
    if (e.type === 'deflect') this.burst(e.x, e.y, 0xfff2c0, 2);
    if (e.type === 'block' || e.type === 'guard') this.burst(e.x, e.y, 0x9fd4ff, 1);
    if (e.type === 'break') this.burst(e.x, e.y, 0xffffff, 2);
  }

  /** Rebuilds the lights that last as long as something is on screen. */
  collect(match: Match): void {
    this.steady = [];
    if (!this.on) return;
    this.steady.push(...bowSteady(match));
    this.bow.sync(match);
    for (const f of match.fighters) {
      const a = f.action;
      const color = themeFor(f.def.id, f.id, a?.def.id ?? null).edge;
      if (a && a.frame < a.def.startup) {
        const { power } = skillLight(a.def.id);
        const ramp = a.frame / a.def.startup;
        if (power >= 2) this.steady.push({ x: f.x + f.facing * 34, y: f.y - 76, color, power: ramp * (power === 3 ? 0.7 : 0.45), radius: 150 });
      }
      if (a?.def.area && a.frame >= a.def.startup && a.frame < a.def.startup + a.def.active) {
        this.steady.push({ x: a.areaX, y: FLOOR_Y - 60, color, power: 0.7, radius: a.def.area.radius + 90 });
      }
      if (a?.def.id === 'magic_cannon' && a.frame >= a.def.startup && a.frame < a.def.startup + a.def.active) {
        this.steady.push({ x: f.x + f.facing * 40, x2: f.x + f.facing * a.def.range, y: f.y - 62, color, power: 1, radius: 190 });
      }
      if (f.charge !== null) this.steady.push({ x: f.x - f.facing * 30, y: f.y - 128, color: 0xffa63a, power: 0.35 + Math.min(200, f.charge) / 350, radius: 130 });
      if (f.barrier) this.steady.push({ x: f.barrier.x, y: FLOOR_Y - 90, color: 0x7fd4ff, power: 0.3, radius: f.barrier.radius + 60 });
      if (a?.def.id === 'chariot_release' && a.frame >= a.def.startup && a.frame < a.def.startup + 14) {
        this.steady.push({ x: f.x + f.facing * 46, x2: f.x + f.facing * a.def.beam!.range[0], y: f.y - 70, color, power: 0.8, radius: 170 });
      }
      if (f.asura) this.steady.push({ x: f.x - f.facing * 34, y: f.y - 70, color: 0xff3355, power: 0.35, radius: 120 });
      if (f.ghost) this.steady.push({ x: f.ghost.x, y: f.ghost.y - 60, color: 0x8fa8ff, power: 0.4, radius: 120 });
      if (f.aura.frames > 0) this.steady.push({ x: f.x, y: f.y - 20, color: 0xffd23f, power: 0.3, radius: 110 });
    }
    // Each phantom fist carries a little light of its own.
    for (const fist of match.fists) {
      if (fist.delay > 0) continue;
      const target = match.fighters[1 - fist.owner];
      const u = (fist.t + 1) / fist.flight;
      this.steady.push({ x: fist.x + (target.x - fist.x) * u, y: fist.y - 70, color: fist.kind === 'arm' ? 0xff3355 : 0xff8a3c, power: 0.18, radius: 80 });
    }
    for (const p of match.projectiles) {
      const { power } = skillLight(p.def.id, p.smite);
      if (!power) continue;
      const color = themeFor(match.fighters[p.owner].def.id, p.owner, p.def.id).edge;
      this.steady.push({ x: p.x, y: p.y, color, power: 0.25 + power * 0.2, radius: 60 + power * 40 });
    }
  }

  /** The strongest lights at a point, placed where they are closest to it. */
  near(x: number, y: number): LocalLight[] {
    const now = this.now();
    // A restarted scene clock must never leave a light stronger than it began.
    this.pulses = this.pulses.filter((p) => now >= p.start && now - p.start < p.life);
    const fading = this.pulses.map((p) => ({ ...p, power: p.power * (1 - (now - p.start) / p.life) ** 1.5 }));
    return [...fading, ...this.steady]
      .map((l) => {
        const at = l.x2 === undefined ? l.x : Phaser.Math.Clamp(x, Math.min(l.x, l.x2), Math.max(l.x, l.x2));
        return { x: at, y: l.y, color: l.color, power: l.power, radius: l.radius };
      })
      .map((l) => ({ l, weight: l.power * (1 - Math.hypot(l.x - x, l.y - y) / l.radius) }))
      .filter((o) => o.weight > 0)
      .sort((a, b) => b.weight - a.weight)
      .slice(0, MAX_LIGHTS)
      .map((o) => o.l);
  }

  /** The mark spreading over a fighter who was just hit. */
  impactOn(target: 0 | 1): (NonNullable<LightState['impact']> & { power: Power; age: number }) | null {
    const hit = this.impacts[target];
    if (!hit) return null;
    const age = this.now() - hit.start;
    if (age < 0 || age >= MARK_FRAMES) return null;
    const t = age / MARK_FRAMES;
    return {
      x: hit.x, y: hit.y, color: hit.color, power: hit.power, age,
      radius: 6 + 62 * t ** 0.6,
      amount: MARK[hit.power] * (1 - t) ** 1.4,
    };
  }
}

/** The energy gathering over a caster during the windup of a strong skill. */
export function windupEnergy(skill: string, progress: number, color: number): LightState['energy'] {
  const { power, element } = skillLight(skill);
  if (power < 2) return undefined;
  return { color, amount: (power === 3 ? 0.85 : 0.5) * progress, element: ELEMENT[element] };
}
