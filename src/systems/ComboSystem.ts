import type { ComboSlot } from "../data/combos";
import { calculateComboMath, getComboCost } from "../data/combos";
import { SKILLS } from "../data/skills";
import type { ComboTag } from "../data/types";
import type { Fighter } from "../entities/Fighter";
import { CombatSystem } from "./CombatSystem";

export class ComboSystem {
  private positions: [number, number] = [0, 0];
  private cooldowns: [number, number] = [0, 0];
  private chainDelay = 0;

  enabled = true;

  constructor(
    private readonly fighter: Fighter,
    private readonly combos: [ComboSlot, ComboSlot],
  ) {}

  update(delta: number): void {
    this.cooldowns[0] = Math.max(0, this.cooldowns[0] - delta);
    this.cooldowns[1] = Math.max(0, this.cooldowns[1] - delta);
    this.chainDelay = Math.max(0, this.chainDelay - delta);

    if (this.chainDelay > 0) return;

    for (let slot = 0; slot < 2; slot++) {
      if (this.cooldowns[slot] > 0) continue;

      const combo = this.combos[slot];
      if (!combo.enabled || combo.skills.length === 0) continue;

      const position = this.positions[slot];

      if (position >= combo.skills.length) {
        this.positions[slot] = 0;
        continue;
      }

      // Automatic chaining only when enabled.
      if (this.enabled && position > 0) {
        this.fighter.setRequest(slot);
      }

      if (!this.fighter.consumeComboRequest(slot)) continue;

      const entry = combo.skills[position];
      const skill = SKILLS[entry.skillId];

      if (!skill) continue;

      const tag = position === 0 ? null : entry.tag;
      const cost = getComboCost(skill.mpCost, tag, position);

      if (this.fighter.stats.mp < cost) continue;

      const math = calculateComboMath(tag, position, skill.mpCost);

      const accepted = CombatSystem.executeSkill(
        this.fighter,
        this.fighter.opponent,
        skill,
        {
          damageMultiplier: math.damageMultiplier,
          invincible: math.invincible,
          smite: math.smite,
          lifesteal: math.lifesteal,
          costOverride: cost,
        },
      );

      if (!accepted) continue;

      this.positions[slot]++;

      this.cooldowns[slot] = 0.25;

      this.chainDelay = skill.startup + skill.active + skill.recovery;

      if (tag) {
        this.fighter.scene.events.emit(
          "combat:tag",
          this.fighter.x,
          this.fighter.y - 70,
          tag.toUpperCase(),
        );
      }

      break;
    }
  }
  reset(): void {
    this.positions = [0, 0];
    this.cooldowns = [0, 0];
  }
}
