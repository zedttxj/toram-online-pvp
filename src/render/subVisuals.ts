/**
 * How each sub-weapon looks. Cosmetic only, and separate from who may equip it
 * (data/compatibility.ts). A sub-weapon with no entry isn't drawn.
 */
import type { ClassId, SubId } from '../core/types';

/** A spot on the torso: offset from the neck, turning with the lean. */
export interface Mount { x: number; y: number; rotation: number }

export type SubVisual =
  /** A second sword in the off hand, with its own stance and attacks. */
  | { kind: 'dual' }
  /** A pair carried on the body and drawn into both hands for certain skills. */
  | {
    kind: 'drawn';
    texture: string;
    /** Skills that draw the pair. */
    drawFor: string[];
    /** Resting places: [near hand's piece, far hand's piece]. */
    rest: [Mount, Mount];
    /** Where the main weapon goes while both hands are busy. */
    weaponRest: Mount;
  };

const VISUALS: Partial<Record<SubId, SubVisual>> = {
  daggers: {
    kind: 'drawn',
    texture: 'sub-dagger',
    drawFor: ['knife_flurry', 'throwing_knife', 'poison_dagger', 'flincher_knife', 'arcane_strike', 'death_reception'],
    rest: [{ x: -4, y: 27, rotation: 1.75 }, { x: -12, y: 25, rotation: 2.0 }],
    weaponRest: { x: 13, y: -9, rotation: 2.2 },
  },
  shield: {
    kind: 'drawn',
    texture: 'sub-shield',
    drawFor: ['hunt_shield'],
    rest: [{ x: -13, y: 14, rotation: 0 }, { x: -15, y: 6, rotation: 0.15 }],
    weaponRest: { x: 13, y: -9, rotation: 2.2 },
  },
  dualsword: { kind: 'dual' },
  knuckles: {
    kind: 'drawn',
    texture: 'sub-knuckle',
    drawFor: ['knuckle_rush'],
    rest: [{ x: -13, y: 17, rotation: 1.9 }, { x: -17, y: 5, rotation: 1.9 }],
    weaponRest: { x: 13, y: -9, rotation: 2.2 },
  },
};

/** Add a class here when a sub-weapon should sit or behave differently on it. */
const BY_CLASS: Partial<Record<ClassId, Partial<Record<SubId, SubVisual>>>> = {};

export const subVisual = (cls: ClassId, sub: SubId): SubVisual | null => BY_CLASS[cls]?.[sub] ?? VISUALS[sub] ?? null;
