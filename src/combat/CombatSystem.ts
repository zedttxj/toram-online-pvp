import type {
  AttackInstance,
  CombatActor,
  EquipmentModifiers,
  Projectile,
} from "./types";

import { ComboSystem } from "./ComboSystem";

export interface CombatCallbacks {
  float(
    actor: CombatActor,
    text: string,
    color: string,
  ): void;

  spark(x: number, y: number, color: number, count: number): void;

  hitstop(frames: number): void;

  shake(intensity: number): void;

  damage(actor: CombatActor, amount: number): void;
}

export interface HitResult {
  result: "hit" | "block" | "guard" | "deflect" | "dodge";
  damage: number;
}

export const DEFAULT_EQUIPMENT: EquipmentModifiers = {
  motionSpeedMultiplier: 1,
  guardSkillMultiplier: 1,
  guardMobilityMultiplier: 1,
  guardDamageReductionBonus: 0,
  shieldRecoveryMultiplier: 1,
};

export class CombatSystem {
  constructor(
    private readonly callbacks: CombatCallbacks,
  ) {}

  resolveAttack(
    attacker: CombatActor,
    defender: CombatActor,
    attack: AttackInstance,
    sourceX: number,
    equipment: EquipmentModifiers = DEFAULT_EQUIPMENT,
  ): HitResult {
    const skill = attack.skill;

    const front =
      (sourceX - defender.x) * defender.facing >= 0;

    const dodging =
      defender.state === "dodge" &&
      defender.stateTimer > 6;

    if (dodging) {
      return { result: "dodge", damage: 0 };
    }

    // Skill-scoped deflect. No universal parry state.
    if (
      front &&
      skill.id !== undefined &&
      this.hasActiveDeflect(defender)
    ) {
      const deflect = defender.activeDeflect;

      if (
        deflect &&
        deflect.remaining > 0 &&
        !deflect.resolved
      ) {
        deflect.resolved = true;

        defender.mp = Math.min(
          defender.maxMP,
          defender.mp + 25,
        );

        this.callbacks.float(
          defender,
          "DEFLECT!",
          "#9fdcff",
        );

        this.callbacks.spark(
          defender.x + 35 * defender.facing,
          defender.y - 60,
          0x66bbff,
          18,
        );

        this.callbacks.hitstop(6);

        attacker.posture += 35;

        if (!skill.projectile) {
          attacker.state = "stun";
          attacker.stateTimer = 42;
        }

        this.guardBreak(attacker);

        return { result: "deflect", damage: 0 };
      }
    }

    let damage = attack.damage;

    // Explicit Shield Block. It is not Guard.
    if (
      defender.state === "block" &&
      front &&
      defender.shieldHP > 0 &&
      !skill.armorBreak
    ) {
      const reduction = Math.min(
        0.99,
        0.9 + equipment.guardDamageReductionBonus,
      );

      const prevented = damage * reduction;

      damage *= 1 - reduction;

      defender.shieldHP = Math.max(
        0,
        defender.shieldHP - Math.max(1, prevented * 0.15),
      );

      defender.mp = Math.min(
        defender.maxMP,
        defender.mp + 2,
      );

      defender.posture += prevented * 0.25;

      attack.blocked = true;

      this.callbacks.float(
        defender,
        "BLOCKED",
        "#a9c8ff",
      );

      this.callbacks.hitstop(3);
      this.guardBreak(defender);

      return {
        result: "block",
        damage,
      };
    }

    // Passive Auto-Guard is independent of Shield Block.
    const autoGuard =
      defender.classId === "sword" &&
      defender.state === "idle" &&
      front &&
      !skill.armorBreak;

    if (autoGuard) {
      const reduction = Math.min(
        0.65,
        0.15 *
          equipment.guardSkillMultiplier *
          equipment.guardMobilityMultiplier,
      );

      damage *= 1 - reduction;

      this.callbacks.float(
        defender,
        "GUARD",
        "#c4d7ff",
      );
    }

    // Armor and armor break.
    if (skill.armorBreak) {
      defender.posture += 45;

      this.callbacks.float(
        defender,
        "ARMOR BREAK",
        "#ff9966",
      );
    }

    if (
      defender.state === "attack" &&
      defender.activeAttack?.skill.armor &&
      !skill.armorBreak
    ) {
      damage *= 0.8;
    } else {
      defender.state = "stun";
      defender.stateTimer = skill.stun ?? 20;
      defender.vx =
        (defender.x >= sourceX ? 1 : -1) * 6;
    }

    if (skill.poison) {
      defender.poisonTimer = skill.poison.duration;
      defender.poisonDamage = skill.poison.damagePerTick;
      defender.poisonInterval = skill.poison.tickInterval;

      this.callbacks.float(
        defender,
        "POISON",
        "#79ff91",
      );
    }

    if (
      ComboSystem.getModifier(
        attack.tag,
        attack.comboPosition,
      ).lifesteal
    ) {
      const healing = damage * 0.3;

      attacker.hp = Math.min(
        attacker.maxHP,
        attacker.hp + healing,
      );

      this.callbacks.float(
        attacker,
        "BLOOD",
        "#ff6688",
      );
    }

    defender.hp = Math.max(0, defender.hp - damage);

    this.callbacks.damage(attacker, damage);
    this.callbacks.spark(
      defender.x,
      defender.y - 60,
      0xffcc88,
      12,
    );

    attack.landed = true;

    this.callbacks.hitstop(
      attack.tag === "smite" ? 6 : 4,
    );

    if (attack.tag === "smite") {
      this.callbacks.shake(0.009);
    }

    this.guardBreak(defender);

    return {
      result: autoGuard ? "guard" : "hit",
      damage,
    };
  }

  private hasActiveDeflect(
    actor: CombatActor,
  ): boolean {
    return !!(
      actor.activeDeflect &&
      actor.activeDeflect.remaining > 0
    );
  }

  private guardBreak(actor: CombatActor): void {
    if (actor.posture < 100) return;

    actor.posture = 0;
    actor.state = "stun";
    actor.stateTimer = 100;

    this.callbacks.float(
      actor,
      "GUARD BREAK",
      "#ff5555",
    );

    this.callbacks.hitstop(6);
  }

  tick(actor: CombatActor, delta: number): void {
    if (actor.poisonTimer <= 0) return;

    actor.poisonTimer = Math.max(
      0,
      actor.poisonTimer - delta,
    );

    const interval = actor.poisonInterval || 500;

    actor.poisonTickElapsed =
      (actor.poisonTickElapsed || 0) + delta;

    while (actor.poisonTickElapsed >= interval) {
      actor.poisonTickElapsed -= interval;

      actor.hp = Math.max(
        0,
        actor.hp - actor.poisonDamage,
      );

      this.callbacks.float(
        actor,
        `-${actor.poisonDamage}`,
        "#80ff90",
      );
    }
  }
}

// Type extension for combat-only runtime state.
declare module "./types" {
  interface CombatActor {
    activeAttack?: AttackInstance | null;

    activeDeflect?: {
      remaining: number;
      resolved: boolean;
    } | null;

    poisonInterval?: number;
    poisonTickElapsed?: number;
  }
}
