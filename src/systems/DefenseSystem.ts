import type { Fighter } from "../entities/Fighter";
import { Events } from "../game/events";

export class DefenseSystem {
  static readonly BLOCK_REDUCTION = 0.9;
  static readonly BLOCK_MP_REFUND = 5;
  static readonly BLOCK_SHIELD_COST = 18;
  static readonly SHIELD_REGEN = 24;
  static readonly SHIELD_REGEN_DELAY = 1.5;

  static incomingDamage(
    attacker: Fighter,
    defender: Fighter,
    rawDamage: number,
  ): number {
    if (defender.isInvincible) {
      return 0;
    }

    if (defender.isDeflecting) {
      defender.stats.deflects++;
      defender.scene.events.emit(Events.DEFLECT, defender.x, defender.y);

      defender.scene.events.emit(
        Events.TAG,
        defender.x,
        defender.y - 80,
        "DEFLECT!",
      );

      attacker.takeDamage(175, defender, false);
      return 0;
    }

    if (defender.isDodging) {
      return 0;
    }

    if (defender.isBlocking && defender.config.blockEnabled) {
      const cost =
        this.BLOCK_SHIELD_COST *
        defender.config.guardSkillModifiers.blockDrainMultiplier;

      if (defender.stats.shield > 0) {
        defender.stats.shield = Math.max(0, defender.stats.shield - cost);

        defender.stats.mp = Math.min(
          defender.config.maxMP,
          defender.stats.mp + this.BLOCK_MP_REFUND,
        );

        defender.shieldRegenDelay = this.SHIELD_REGEN_DELAY;
        defender.stats.blocks++;

        defender.scene.events.emit(
          Events.TAG,
          defender.x,
          defender.y - 65,
          "BLOCKED",
        );

        return rawDamage * (1 - this.BLOCK_REDUCTION);
      }
    }

    if (defender.config.autoGuard) {
      defender.scene.events.emit(
        Events.TAG,
        defender.x,
        defender.y - 65,
        "GUARD",
      );

      return (
        rawDamage *
        defender.config.guardDamageMultiplier *
        defender.config.guardSkillModifiers.guardDamageMultiplier
      );
    }

    return rawDamage;
  }

  static updateShield(fighter: Fighter, delta: number): void {
    if (!fighter.config.blockEnabled) return;

    fighter.shieldRegenDelay = Math.max(0, fighter.shieldRegenDelay - delta);

    if (fighter.shieldRegenDelay === 0 && !fighter.isBlocking) {
      const modifier =
        fighter.config.guardSkillModifiers.shieldRegenerationMultiplier;

      fighter.stats.shield = Math.min(
        fighter.config.maxShield,
        fighter.stats.shield + this.SHIELD_REGEN * modifier * delta,
      );
    }
  }
}
