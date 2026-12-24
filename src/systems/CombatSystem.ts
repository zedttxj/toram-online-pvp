import Phaser from "phaser";
import type { SkillDefinition } from "../data/types";
import type { Fighter } from "../entities/Fighter";
import { DefenseSystem } from "./DefenseSystem";
import { StatusSystem } from "./StatusSystem";
import { Events } from "../game/events";

export interface SkillExecutionOptions {
  damageMultiplier?: number;
  invincible?: boolean;
  smite?: boolean;
  lifesteal?: number;
  costOverride?: number;
}

export class CombatSystem {
  static executeSkill(
    attacker: Fighter,
    defender: Fighter,
    skill: SkillDefinition,
    options: SkillExecutionOptions = {},
  ): boolean {
    if (
      skill.id === "poison_reception" &&
      (attacker.config.id !== "Sword" || attacker.subWeapon !== "Arrows")
    ) {
      return false;
    }

    if (attacker.isAttacking || attacker.isStunned || attacker.isDodging)
      return false;

    const cost = options.costOverride ?? skill.mpCost;

    if (attacker.stats.mp < cost) return false;

    attacker.stats.mp -= cost;
    attacker.isAttacking = true;

    const duration = skill.startup + skill.active + skill.recovery;

    if (options.invincible) {
      attacker.isInvincible = true;
    }

    if (skill.deflectWindow) {
      attacker.beginDeflect(skill.deflectWindow);
    }

    attacker.playAttackAnimation(skill.effects);

    if (skill.effects.includes("teleportBehind")) {
      attacker.scene.time.delayedCall(skill.startup * 1000, () => {
        if (attacker.active) {
          attacker.teleportBehind(defender);
        }
      });
    }

    if (options.smite) {
      attacker.scene.events.emit(
        Events.TAG,
        attacker.x,
        attacker.y - 110,
        "SMITE!",
      );

      attacker.scene.cameras.main.shake(100, 0.004);
    }

    attacker.scene.time.delayedCall(skill.startup * 1000, () => {
      if (!attacker.active || !defender.active) return;

      const distance = Phaser.Math.Distance.Between(
        attacker.x,
        attacker.y,
        defender.x,
        defender.y,
      );

      const hits = distance <= skill.range + 20;

      if (hits) {
        const baseDamage = skill.damage * (options.damageMultiplier ?? 1);

        const weaponBonus =
          skill.id === "sub_weapon" ? attacker.subWeaponDamage() : 0;

        const damage = Math.max(0, baseDamage + weaponBonus);

        const dealt = defender.takeDamage(damage, attacker, true);

        if (dealt > 0) {
          if (options.lifesteal) {
            attacker.stats.hp = Math.min(
              attacker.config.maxHP,
              attacker.stats.hp + dealt * options.lifesteal,
            );

            attacker.scene.events.emit(
              Events.TAG,
              attacker.x,
              attacker.y - 85,
              "BLOOD",
            );
          }

          if (skill.effects.includes("poison")) {
            StatusSystem.applyPoison(defender);
          }

          if (skill.effects.includes("stun")) {
            defender.applyStun(0.45);
          }

          if (skill.effects.includes("postureBreak")) {
            defender.stats.posture = Math.max(0, defender.stats.posture - 40);

            if (defender.stats.posture === 0) {
              defender.applyStun(1.1);
              defender.stats.posture = defender.config.maxPosture;
            }
          }

          attacker.stats.damageDealt += dealt;
        }

        attacker.scene.events.emit(Events.DAMAGE, damage);
        attacker.scene.events.emit(Events.SCORE);
        attacker.effects.slash(
          attacker.x,
          attacker.y - 25,
          attacker.facing,
          Boolean(options.smite),
        );

        attacker.effects.hitstop(options.smite ? 6 : 4);
      } else if (options.smite) {
        attacker.applyStun(0.4);
      }
    });

    attacker.scene.time.delayedCall(duration * 1000, () => {
      attacker.isAttacking = false;
      attacker.isInvincible = false;
      attacker.endDeflect();
    });

    return true;
  }
}
