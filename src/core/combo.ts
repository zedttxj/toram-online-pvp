/** Combo Point budget and tag rules, shared by players and AI. No rendering, no state of its own. */
import type { Combo, TagId } from './types';

export const MAX_CP = 20;
/** This game's MP for one Toram "MP bar" (100). */
export const MP_UNIT = 10;

/** One point per skill, one per tag. The opener can't be tagged. */
export const cpCost = (slots: Combo): number =>
  slots.reduce((sum, slot, i) => sum + (i > 0 && slot.tag !== 'none' ? 2 : 1), 0);

/** A skill may appear only once in a combo, whatever its tag. */
export const hasRepeatedSkill = (slots: Combo): boolean => new Set(slots.map((s) => s.skill)).size !== slots.length;

/** Keeps the first use of each skill. */
export const withoutRepeats = (slots: Combo): Combo =>
  slots.filter((slot, i) => slots.findIndex((s) => s.skill === slot.skill) === i);

/** The longest prefix that fits the budget. */
export function withinBudget(slots: Combo): Combo {
  let end = slots.length;
  while (end > 1 && cpCost(slots.slice(0, end)) > MAX_CP) end--;
  return slots.slice(0, end);
}

/** What one run of a combo has built up so far. */
export interface ComboRun {
  /** MP banked by Save. */
  reserve: number;
  /** Places of the Save tags used. */
  saves: number[];
  consecutive: number;
  smiteUsed: boolean;
  /** The next skill pays for a Smite. */
  smitePenalty: boolean;
  invincibleUsed: boolean;
  toughNext: boolean;
}

export const newRun = (): ComboRun => ({
  reserve: 0, saves: [], consecutive: 0, smiteUsed: false, smitePenalty: false, invincibleUsed: false, toughNext: false,
});

export interface Step {
  /** MP to take from the fighter. */
  cost: number;
  damage: number;
  run: ComboRun;
}

/**
 * Applies `tag` to the skill at `place` (0 = opener) of `length`. `base` is what the
 * skill would cost alone. Returns a new run, so a failed cast changes nothing.
 */
export function comboStep(before: ComboRun, tag: TagId, place: number, length: number, base: number): Step {
  const run: ComboRun = { ...before, saves: [...before.saves] };
  const last = place === length - 1;
  let damage = 1;
  let cost = base;
  if (run.smitePenalty) damage *= 0.5;
  run.smitePenalty = false;
  if (tag === 'smite' && !run.smiteUsed) {
    damage *= 1.5;
    run.smiteUsed = run.smitePenalty = true;
  }
  if (tag === 'save') run.saves.push(place);
  const saved = run.saves.reduce((sum, at) => sum + Math.max(0, 0.8 - 0.2 * (place - at)), 0);
  damage *= Math.max(0, 1 - saved);
  if (tag === 'consecutive') {
    run.consecutive++;
    damage *= 1 - Math.min(0.9, 0.1 * run.consecutive);
    cost = Math.max(0, cost - MP_UNIT * place);
  }
  if (tag === 'save' && !last) {
    run.reserve += cost;
    cost = 0;
  } else {
    const banked = Math.min(run.reserve, cost);
    run.reserve -= banked;
    cost -= banked;
    // MP still banked at the end is charged to the last skill.
    if (last) {
      cost += run.reserve;
      run.reserve = 0;
    }
  }
  return { cost, damage, run };
}
