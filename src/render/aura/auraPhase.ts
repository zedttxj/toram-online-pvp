/**
 * The three movements of an aura, worked out from the fighter alone. No drawing here.
 *
 * gather   resonance: energy draws in and synchronizes while a skill is prepared
 * release  dissonance: a brief clash and burst as it goes off
 * recover  resonance again: everything settles back
 * rest     the idle breathing
 */
import type { Fighter } from '../../core/Fighter';
import { AURA } from '../../data/auras';
import { skillLight } from '../../data/lighting';
import { SKILLS } from '../../data/skills';

export type AuraPhase = 'rest' | 'gather' | 'release' | 'recover';

export interface AuraBeat {
  phase: AuraPhase;
  /** Seconds in this phase. */
  t: number;
  /** How drawn in and synchronized the energy is, 0 to 1. */
  gather: number;
  /** How unstable it is, 0 to 1. Only a release raises it. */
  clash: number;
  /** Size of the skill being prepared or released, 0 to 1. */
  power: number;
  /** Overall brightness, 0 to 1. */
  level: number;
  /** True on the single step where a release begins. */
  burst: boolean;
}

/** Normal attacks have no entry in SKILL_LIGHT and leave the aura alone. */
const weight = (skill: string): number => [0, 0.55, 0.78, 1][skillLight(skill).power];

const ease = (t: number) => t * t * (3 - 2 * t);

export class AuraClock {
  readonly beat: AuraBeat = { phase: 'rest', t: 0, gather: 0, clash: 0, power: 0, level: AURA.idle, burst: false };
  /** The use of a skill that has already burst, so each bursts once. */
  private released: object | null = null;

  private enter(phase: AuraPhase): void {
    this.beat.phase = phase;
    this.beat.t = 0;
  }

  /** `dt` in seconds. */
  step(f: Fighter, dt: number): AuraBeat {
    const b = this.beat;
    b.t += dt;
    b.burst = false;
    if (f.hp <= 0) {
      this.enter('rest');
      b.gather = b.clash = b.power = b.level = 0;
      return b;
    }
    const a = f.action;
    const size = a ? weight(a.def.id) : 0;
    const winding = !!a && size > 0 && a.frame < a.def.startup;
    const releasing = !!a && size > 0 && a.frame >= a.def.startup && this.released !== a;
    const charge = f.charging;

    if (releasing) {
      this.released = a;
      this.enter('release');
      b.power = size;
      b.burst = true;
    } else if (charge || winding) {
      if (b.phase !== 'gather') this.enter('gather');
      b.power = charge ? 1 : size;
    } else if (b.phase === 'gather') {
      // Interrupted: the energy drains away without a burst.
      this.enter('recover');
    } else if (b.phase === 'release' && b.t > AURA.release) {
      this.enter('recover');
    } else if (b.phase === 'recover' && b.t > AURA.recover) {
      this.enter('rest');
    }

    // A stored cannon charge or a standing buff keeps the energy partly drawn in.
    const hum = f.charge !== null ? 0.3 + Math.min(200, f.charge) / 800 : f.aura.frames > 0 || f.asura || f.moonFrames > 0 ? 0.25 : 0;
    let goal = hum;
    if (b.phase === 'gather') {
      const full = charge ? SKILLS[charge.id]?.charged?.levels.at(-1) ?? 90 : 0;
      // A held charge tightens with each level; a windup follows the animation.
      goal = charge ? 0.45 + 0.55 * Math.min(1, charge.frames / full) : ease(Math.min(1, (a!.frame + 1) / Math.max(1, a!.def.startup)));
    }
    b.gather += (goal - b.gather) * Math.min(1, dt * (b.phase === 'gather' ? 18 : b.phase === 'release' ? 30 : 5));

    if (b.phase === 'release') b.clash = 1;
    else if (b.phase === 'recover' && b.clash > 0) b.clash = Math.max(0, b.clash - dt / (AURA.recover * 0.5));
    else b.clash = Math.max(0, b.clash - dt * 8);

    const idle = AURA.idle;
    b.level =
      b.phase === 'release' ? 0.6 + 0.4 * b.power
      : b.phase === 'gather' ? idle + (1 - idle) * b.gather * (0.6 + 0.4 * b.power)
      : b.phase === 'recover' ? Math.max(idle + hum * 0.5, b.level - dt * 0.9)
      : idle + hum * 0.5;
    return b;
  }
}
