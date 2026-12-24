import type {
  ClassId,
  SubWeaponId,
  ComboConfiguration,
  ComboStep,
  ComboTag,
  Loadout,
} from "../combat/types";

import { CLASS_SKILLS, SKILLS } from "./skills";

export const SUB_WEAPONS: SubWeaponId[] = [
  "knuckles",
  "arrows",
  "sword",
  "daggers",
];

export const TAGS: ComboTag[] = [
  "none",
  "save",
  "consecutive",
  "smite",
  "blood",
  "invincible",
];

export function createEmptyCombos(): ComboConfiguration {
  const emptyStep = (): ComboStep => ({
    skillId: null,
    tag: "none",
  });

  return {
    slots: [
      {
        steps: [emptyStep(), emptyStep(), emptyStep()],
      },
      {
        steps: [emptyStep(), emptyStep(), emptyStep()],
      },
    ],
  };
}

export function createDefaultLoadout(): Loadout {
  return {
    classId: "katana",
    subWeapon: "knuckles",
    combos: {
      slots: [
        {
          steps: [
            { skillId: "iaido", tag: "none" },
            { skillId: "quickCut", tag: "consecutive" },
            { skillId: "crescent", tag: "smite" },
          ],
        },
        {
          steps: [
            { skillId: "quickCut", tag: "none" },
            { skillId: "iaido", tag: "save" },
            { skillId: null, tag: "none" },
          ],
        },
      ],
    },
  };
}

export function validateLoadout(loadout: Loadout): string[] {
  const errors: string[] = [];

  if (
    loadout.subWeapon === "sword" &&
    loadout.classId !== "sword"
  ) {
    errors.push("Only Sword can equip the Sword sub-weapon.");
  }

  if (loadout.combos.slots.length !== 2) {
    errors.push("Exactly two combo slots are required.");
  }

  for (const [slotIndex, slot] of loadout.combos.slots.entries()) {
    if (slot.steps.length > 3) {
      errors.push(`Combo ${slotIndex + 1} exceeds three steps.`);
    }

    if (slot.steps[0]?.tag !== "none") {
      errors.push(`Combo ${slotIndex + 1}: Slot 1 cannot have a tag.`);
    }

    for (const step of slot.steps) {
      if (step.skillId && !SKILLS[step.skillId]) {
        errors.push(`Unknown skill: ${step.skillId}`);
      }

      if (step.skillId) {
        const classSkills = CLASS_SKILLS[loadout.classId];
        const isClassSkill = classSkills.includes(step.skillId);
        const isSubSkill =
          step.skillId ===
          ({
            knuckles: "knuckleStrike",
            arrows: "arrowShot",
            sword: "dualStrike",
            daggers: "daggerStrike",
          } as Record<SubWeaponId, string>)[loadout.subWeapon];

        const isSpecial =
          step.skillId === "poisonDeathReception" ||
          step.skillId === "arcaneStrike";

        if (!isClassSkill && !isSubSkill && !isSpecial) {
          errors.push(
            `${step.skillId} is not available in this loadout.`,
          );
        }

        if (
          step.skillId === "poisonDeathReception" &&
          !(
            loadout.classId === "sword" &&
            loadout.subWeapon === "arrows"
          )
        ) {
          errors.push(
            "Poison Death Reception requires Sword + Arrows.",
          );
        }

        if (
          step.skillId === "dualStrike" &&
          loadout.classId !== "sword"
        ) {
          errors.push("Dual Sword requires the Sword class.");
        }
      }
    }
  }

  return errors;
}

export function hasPoisonSynergy(loadout: Loadout): boolean {
  return (
    loadout.classId === "sword" &&
    loadout.subWeapon === "arrows"
  );
}

export function hasDualSwordMode(loadout: Loadout): boolean {
  return (
    loadout.classId === "sword" &&
    loadout.subWeapon === "sword"
  );
}

export function hasMPRecoveryMode(loadout: Loadout): boolean {
  return loadout.subWeapon === "daggers";
}

export function normalizeComboTags(
  combos: ComboConfiguration,
): ComboConfiguration {
  return {
    slots: combos.slots.map((slot) => ({
      steps: slot.steps.map((step, index) => ({
        skillId: step.skillId,
        tag: index === 0 ? "none" : step.tag,
      })),
    })) as ComboConfiguration["slots"],
  };
}

export function getAvailableSkillIds(
  classId: ClassId,
  subWeapon: SubWeaponId,
): string[] {
  const classSkills = [...CLASS_SKILLS[classId]];

  const subSkill: Record<SubWeaponId, string> = {
    knuckles: "knuckleStrike",
    arrows: "arrowShot",
    sword: "dualStrike",
    daggers: "daggerStrike",
  };

  const result = [...classSkills, subSkill[subWeapon], "arcaneStrike"];

  if (classId === "sword" && subWeapon === "arrows") {
    result.push("poisonDeathReception");
  }

  return result;
}
