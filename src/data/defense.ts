/**
 * Every Guard and Evasion number, and how class, sub-weapon and equipment combine.
 * Values are this game's own starting points, not Toram's: docs/defense-resources-design.md.
 */
import type { ClassDef, DefenseModifiers, DefenseStats, Equipment, GuardDef, SubDef } from '../core/types';

export const DEFENSE = {
  dodge: {
    /** Frames between dodges, however many charges are left. */
    cooldownFrames: 40,
    /** Frames to refill one charge at recharge 1. */
    rechargeFrames: 150,
    maxCharges: 3,
  },
  guard: {
    /** The gauge runs 0..max. */
    max: 100,
    /** A blocked hit costs `hitCost` + `damageCost` per 1% of max HP it would have done. */
    hitCost: 3,
    damageCost: 3,
    holdPerSecond: 6,
    /** Frames without guarding or blocking before the gauge refills. */
    delayFrames: 90,
    /** After a break, Guard stays locked until the gauge is back to this. */
    unlockAt: 50,
    armorBreakCost: 2,
    maxReduction: 0.95,
    /** Seconds of stun when a hit breaks the guard, in frames. */
    breakStun: 70,
  },
  /** Recharge speed can't be modified below this fraction of normal. */
  minRecharge: 0.25,
};

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/**
 * Adds up everything a fighter has on. Modifiers stack by addition, so one more
 * armor piece is one more entry here, and the order never matters.
 */
export function defenseStats(cls: ClassDef, sub: SubDef, equipment: readonly Equipment[] = []): DefenseStats {
  const sources: DefenseModifiers[] = [sub.defense ?? {}, ...equipment.map((e) => e.defense)];
  const sum = (key: keyof Omit<DefenseModifiers, 'grantsGuard'>) =>
    sources.reduce((total, m) => total + (Number.isFinite(m[key]) ? (m[key] as number) : 0), 0);
  const base: GuardDef | undefined = cls.guard ?? sources.find((m) => m.grantsGuard)?.grantsGuard;
  return {
    evasionCharges: clamp(Math.round(cls.evasionCharges + sum('evasionCharges')), 0, DEFENSE.dodge.maxCharges),
    evasionRecharge: Math.max(DEFENSE.minRecharge, 1 + sum('evasionRecharge')),
    guard: base ? {
      ...base,
      reduction: clamp(base.reduction + sum('guardReduction'), 0, DEFENSE.guard.maxReduction),
      rechargePerSecond: base.rechargePerSecond * Math.max(DEFENSE.minRecharge, 1 + sum('guardRecharge')),
    } : null,
    guardCost: Math.max(0.25, 1 + sum('guardCost')),
    autoGuardChance: sum('autoGuardChance'),
  };
}
