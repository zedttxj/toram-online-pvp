import type { ComboTag } from "./types";

export interface ComboEntry {
  skillId: string;
  tag: ComboTag;
}

export interface ComboSlot {
  name: string;
  enabled: boolean;
  skills: ComboEntry[];
}

export const TAGS: ComboTag[] = [
  null,
  "Save",
  "Consecutive",
  "Smite",
  "Blood",
  "Invincible",
];

export interface ComboMath {
  mpMultiplier: number;
  damageMultiplier: number;
  mpOverride?: number;
  lifesteal: number;
  invincible: boolean;
  smite: boolean;
}

export function calculateComboMath(
  tag: ComboTag,
  position: number,
  baseCost: number,
): ComboMath {
  if (position === 0) {
    return {
      mpMultiplier: 1,
      damageMultiplier: 1,
      lifesteal: 0,
      invincible: false,
      smite: false,
    };
  }

  switch (tag) {
    case "Save":
      return {
        mpMultiplier: 0,
        damageMultiplier: position === 1 ? 0 : 0.1,
        mpOverride: 0,
        lifesteal: 0,
        invincible: false,
        smite: false,
      };

    case "Consecutive":
      return {
        mpMultiplier: Math.max(0.2, 1 - 0.25 * position),
        damageMultiplier: Math.max(0.4, 1 - 0.1 * position),
        lifesteal: 0,
        invincible: false,
        smite: false,
      };

    case "Smite":
      return {
        mpMultiplier: 1.5,
        damageMultiplier: 1.5,
        lifesteal: 0,
        invincible: false,
        smite: true,
      };

    case "Blood":
      return {
        mpMultiplier: 1,
        damageMultiplier: 1,
        lifesteal: 0.3,
        invincible: false,
        smite: false,
      };

    case "Invincible":
      return {
        mpMultiplier: 1.2,
        damageMultiplier: 1,
        lifesteal: 0,
        invincible: true,
        smite: false,
      };

    default:
      return {
        mpMultiplier: 1,
        damageMultiplier: 1,
        lifesteal: 0,
        invincible: false,
        smite: false,
      };
  }
}

export function getComboCost(
  baseCost: number,
  tag: ComboTag,
  position: number,
): number {
  const math = calculateComboMath(tag, position, baseCost);
  return Math.round(baseCost * math.mpMultiplier);
}

export function validateCombo(slots: ComboSlot[]): boolean {
  return slots.every((slot) => {
    if (slot.skills.length > 3) return false;
    if (slot.skills.length === 0) return true;
    return slot.skills[0].tag === null;
  });
}
