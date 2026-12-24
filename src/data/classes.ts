import type { ClassId } from "../combat/types";

export interface ClassDefinition {
  id: ClassId;
  name: string;
  color: number;
  description: string;

  maxHP: number;
  maxMP: number;

  autoGuard: boolean;
  shieldBlock: boolean;
  dodgeExempt: boolean;

  motionSpeedMultiplier: number;

  // Equipment and future mobility modifiers.
  guardSkillMultiplier: number;
  guardMobilityMultiplier: number;
  guardDamageReductionBonus: number;
  shieldRecoveryMultiplier: number;
}

export const CLASSES: Record<ClassId, ClassDefinition> = {
  katana: {
    id: "katana",
    name: "Katana",
    color: 0xff8a2a,
    description: "Fast iaido attacks and Zante deflection.",
    maxHP: 1000,
    maxMP: 100,
    autoGuard: false,
    shieldBlock: false,
    dodgeExempt: false,
    motionSpeedMultiplier: 1.12,
    guardSkillMultiplier: 1,
    guardMobilityMultiplier: 1,
    guardDamageReductionBonus: 0,
    shieldRecoveryMultiplier: 1,
  },

  sword: {
    id: "sword",
    name: "Sword",
    color: 0x3fc4ff,
    description: "Balanced attacks and flexible combinations.",
    maxHP: 1000,
    maxMP: 100,
    autoGuard: true,
    shieldBlock: false,
    dodgeExempt: false,
    motionSpeedMultiplier: 1,
    guardSkillMultiplier: 1,
    guardMobilityMultiplier: 1,
    guardDamageReductionBonus: 0,
    shieldRecoveryMultiplier: 1,
  },

  twoHandSword: {
    id: "twoHandSword",
    name: "Two-Hand Sword",
    color: 0xb45cff,
    description: "Heavy armor, Shield HP and devastating attacks.",
    maxHP: 1150,
    maxMP: 100,
    autoGuard: false,
    shieldBlock: true,
    dodgeExempt: false,
    motionSpeedMultiplier: 0.88,
    guardSkillMultiplier: 1,
    guardMobilityMultiplier: 1,
    guardDamageReductionBonus: 0,
    shieldRecoveryMultiplier: 1,
  },

  halberd: {
    id: "halberd",
    name: "Halberd",
    color: 0x43d9a0,
    description: "Long-range weapon and space control.",
    maxHP: 1000,
    maxMP: 100,
    autoGuard: false,
    shieldBlock: false,
    dodgeExempt: false,
    motionSpeedMultiplier: 1,
    guardSkillMultiplier: 1,
    guardMobilityMultiplier: 1,
    guardDamageReductionBonus: 0,
    shieldRecoveryMultiplier: 1,
  },

  mage: {
    id: "mage",
    name: "Mage",
    color: 0xff5fa8,
    description: "Ranged magic and powerful zoning.",
    maxHP: 900,
    maxMP: 120,
    autoGuard: false,
    shieldBlock: false,
    dodgeExempt: false,
    motionSpeedMultiplier: 0.95,
    guardSkillMultiplier: 1,
    guardMobilityMultiplier: 1,
    guardDamageReductionBonus: 0,
    shieldRecoveryMultiplier: 1,
  },

  marksman: {
    id: "marksman",
    name: "Marksman",
    color: 0xe8d23a,
    description: "Bow and bowgun ranged combat.",
    maxHP: 920,
    maxMP: 110,
    autoGuard: false,
    shieldBlock: false,
    dodgeExempt: false,
    motionSpeedMultiplier: 1.05,
    guardSkillMultiplier: 1,
    guardMobilityMultiplier: 1,
    guardDamageReductionBonus: 0,
    shieldRecoveryMultiplier: 1,
  },
};

export const CLASS_IDS = Object.keys(CLASSES) as ClassId[];
