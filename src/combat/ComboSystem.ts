import type {
  AttackInstance,
  ComboConfiguration,
  ComboTag,
  CombatActor,
  SkillDefinition,
} from "./types";

import { SKILLS } from "../data/skills";

export interface ComboModifier {
  damageMultiplier: number;
  mpMultiplier: number;
  additionalMPCost: number;
  invincible: boolean;
  lifesteal: boolean;
  punishableOnWhiff: boolean;
  startupMultiplier: number;
  recoveryMultiplier: number;
}

export class ComboSystem {
  private queued: Array<{
    skill: SkillDefinition;
    tag: ComboTag;
    position: number;
  }> = [];

  private nextFree = false;

  enabled = true;

  constructor(
    private readonly configuration: ComboConfiguration,
  ) {}

  static getModifier(
    tag: ComboTag,
    position: number,
  ): ComboModifier {
    const depth = Math.max(0, position - 1);

    const defaults: ComboModifier = {
      damageMultiplier: 1,
      mpMultiplier: 1,
      additionalMPCost: 0,
      invincible: false,
      lifesteal: false,
      punishableOnWhiff: false,
      startupMultiplier: 1,
      recoveryMultiplier: 1,
    };

    switch (tag) {
      case "save":
        return {
          ...defaults,
          damageMultiplier: position === 1 ? 1 : position === 2 ? 0 : 0.1,
          mpMultiplier: 0,
        };

      case "consecutive":
        return {
          ...defaults,
          damageMultiplier: Math.max(0.1, 1 - depth * 0.1),
          mpMultiplier: Math.max(0.25, 1 - depth * 0.2),
          recoveryMultiplier: Math.max(0.65, 1 - depth * 0.12),
        };

      case "smite":
        return {
          ...defaults,
          damageMultiplier: 1.5,
          additionalMPCost: 12,
          startupMultiplier: 1.2,
          recoveryMultiplier: 1.65,
          punishableOnWhiff: true,
        };

      case "blood":
        return {
          ...defaults,
          lifesteal: true,
        };

      case "invincible":
        return {
          ...defaults,
          invincible: true,
        };

      default:
        return defaults;
    }
  }

  start(slotIndex: 0 | 1): {
    skill: SkillDefinition;
    tag: ComboTag;
    position: number;
  } | null {
    this.queued = [];
    this.nextFree = false;

    const slot = this.configuration.slots[slotIndex];
    const steps = slot.steps.slice(0, 3);

    const first = steps[0];

    if (!first?.skillId) return null;

    const firstSkill = SKILLS[first.skillId];
    if (!firstSkill) return null;

    for (let i = 1; i < steps.length; i++) {
      const step = steps[i];

      if (!step.skillId) continue;

      const skill = SKILLS[step.skillId];
      if (!skill) continue;

      this.queued.push({
        skill,
        tag: step.tag,
        position: i + 1,
      });
    }

    return {
      skill: firstSkill,
      tag: "none",
      position: 1,
    };
  }

  consumeNext(): {
    skill: SkillDefinition;
    tag: ComboTag;
    position: number;
  } | null {
    if (!this.enabled) {
      this.queued = [];
      return null;
    }

    const next = this.queued.shift();
    if (!next) return null;

    if (this.nextFree) {
      next.tag = "save";
      this.nextFree = false;
    }

    if (next.tag === "save") {
      this.nextFree = true;
    }

    return next;
  }

  clear(): void {
    this.queued = [];
    this.nextFree = false;
  }

  get hasNext(): boolean {
    return this.queued.length > 0;
  }

  get remaining(): number {
    return this.queued.length;
  }
}

export function createAttackInstance(
  skill: SkillDefinition,
  tag: ComboTag,
  position: number,
): AttackInstance {
  const modifier = ComboSystem.getModifier(tag, position);

  return {
    skill,
    tag,
    comboPosition: position,
    elapsed: 0,
    startup: Math.ceil(skill.startup * modifier.startupMultiplier),
    active: skill.active,
    recovery: Math.ceil(skill.recovery * modifier.recoveryMultiplier),
    damage: skill.damage * modifier.damageMultiplier,
    mpCost: Math.max(
      0,
      skill.mpCost * modifier.mpMultiplier +
        modifier.additionalMPCost,
    ),
    landed: false,
    blocked: false,
    punished: false,
    deflectResolved: false,
  };
}
