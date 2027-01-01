/** Cosmetic only: the energy around a character. Nothing here touches combat. */
import type { ClassId } from '../core/types';

export type AuraLevel = 'full' | 'low' | 'off';
export const AURA_LEVELS: AuraLevel[] = ['full', 'low', 'off'];

/** How the particles move around the body at rest. */
export type MoteMotion = 'rise' | 'orbit' | 'drift' | 'spark' | 'sink';
/** What the particles look like. Every class mixes its own with soft dots. */
export type MoteShape = 'petal' | 'diamond' | 'shard';

export interface AuraStyle {
  mote: MoteMotion;
  shape: MoteShape;
  /** Ribbons of energy winding up the body. */
  strands: 2 | 3 | 4;
  /** Half turns a ribbon makes from feet to head. */
  twist: number;
  /** Turns per second of the ribbons. Negative turns the other way. */
  spin: number;
  /** Seconds for one idle breath. */
  breath: number;
  /** How far the floor effects spread, in pixels. */
  reach: number;
}

export const AURA_STYLE: Record<ClassId, AuraStyle> = {
  katana: { mote: 'drift', shape: 'petal', strands: 2, twist: 1.4, spin: 0.45, breath: 3.4, reach: 66 },
  sword: { mote: 'orbit', shape: 'diamond', strands: 2, twist: 2.4, spin: 0.35, breath: 2.8, reach: 62 },
  twohand: { mote: 'rise', shape: 'shard', strands: 3, twist: 1.2, spin: 0.25, breath: 3.8, reach: 74 },
  halberd: { mote: 'orbit', shape: 'petal', strands: 3, twist: 2, spin: -0.4, breath: 3.0, reach: 72 },
  mage: { mote: 'sink', shape: 'diamond', strands: 4, twist: 2.6, spin: 0.3, breath: 3.2, reach: 68 },
  marksman: { mote: 'rise', shape: 'petal', strands: 2, twist: 3, spin: -0.55, breath: 2.6, reach: 64 },
  bowgun: { mote: 'spark', shape: 'diamond', strands: 3, twist: 3.4, spin: 0.7, breath: 2.2, reach: 58 },
  knuckle: { mote: 'spark', shape: 'shard', strands: 2, twist: 1.8, spin: -0.8, breath: 1.9, reach: 62 },
};

/** Overall strengths and timings, in one place for tuning. */
export const AURA = {
  /** Brightness with nothing going on, out of 1. */
  idle: 0.3,
  /** Seconds the clash of a release lasts, then seconds to settle again. */
  release: 0.3,
  recover: 0.95,
  /** Flowing particles and burst shards per fighter. `low` has neither. */
  motes: 16,
  shards: 9,
  /** How far the aura fades back when skill effects light the same spot, 0 to 1. */
  duck: 0.65,
  /** The release flash on its own fighter: strength, and seconds to die away. */
  light: 0.22,
  flash: 0.16,
};
