import type { FighterClass, SubWeapon } from "./types";

export interface SubWeaponDefinition {
  id: SubWeapon;
  damage: number;
  attackSpeed: number;
  range: number;
  mpRecovery: number;
  postureDamage: number;
  description: string;
}

export const SUB_WEAPONS: Record<SubWeapon, SubWeaponDefinition> = {
  Knuckles: {
    id: "Knuckles",
    damage: 24,
    attackSpeed: 0.48,
    range: 65,
    mpRecovery: 5,
    postureDamage: 35,
    description: "Fast attacks, stun and posture-breaking utility.",
  },
  Arrows: {
    id: "Arrows",
    damage: 38,
    attackSpeed: 0.9,
    range: 320,
    mpRecovery: 4,
    postureDamage: 12,
    description: "Ranged piercing attacks and Poison synergy with Sword.",
  },
  Sword: {
    id: "Sword",
    damage: 55,
    attackSpeed: 0.75,
    range: 105,
    mpRecovery: 5,
    postureDamage: 20,
    description: "Unlocks Dual Sword mode for the Sword class only.",
  },
  Daggers: {
    id: "Daggers",
    damage: 9,
    attackSpeed: 0.4,
    range: 70,
    mpRecovery: 0,
    postureDamage: 8,
    description: "Very low damage; attacks restore substantial MP.",
  },
};

export function isCompatible(
  fighterClass: FighterClass,
  subWeapon: SubWeapon,
): boolean {
  return subWeapon !== "Sword" || fighterClass === "Sword";
}

export function getWeaponMode(
  fighterClass: FighterClass,
  subWeapon: SubWeapon,
): string {
  if (!isCompatible(fighterClass, subWeapon)) {
    return "INVALID LOADOUT";
  }

  if (fighterClass === "Sword" && subWeapon === "Sword") {
    return "DUAL SWORD";
  }

  if (fighterClass === "Sword" && subWeapon === "Arrows") {
    return "POISON SYNERGY";
  }

  if (subWeapon === "Daggers") {
    return "MP RECOVERY MODE";
  }

  return "STANDARD";
}
