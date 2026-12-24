import Phaser from "phaser";

import type {
  AttackInstance,
  ClassId,
  ComboConfiguration,
  CombatActor,
  ControllerFrame,
  Loadout,
  SubWeaponId,
} from "./types";

import type { Controller } from "./Controller";

import { CLASSES } from "../data/classes";
import { hasMPRecoveryMode, hasPoisonSynergy } from "../data/loadout";

import { SKILLS, SUB_SKILLS } from "../data/skills";

import { ComboSystem, createAttackInstance } from "./ComboSystem";

import { CombatSystem, DEFAULT_EQUIPMENT } from "./CombatSystem";

import { FLOOR_Y, WORLD_LEFT, WORLD_RIGHT } from "../config";

export interface FighterRuntime extends CombatActor {
  activeAttack: AttackInstance | null;

  activeDeflect: {
    remaining: number;
    resolved: boolean;
  } | null;

  poisonInterval: number;
  poisonTickElapsed: number;

  combo: ComboSystem;
  loadout: Loadout;
  controller: Controller;

  equipment: typeof DEFAULT_EQUIPMENT;

  recoveryMode: boolean;
  dodgeCooldown: number;

  ghostHP: number;
  ghostDelay: number;

  facing: 1 | -1;
  motionSpeedMultiplier: number;

  lane: number;
}

export class Fighter implements FighterRuntime {
  readonly id: string;
  readonly name: string;

  readonly classId: ClassId;
  readonly subWeapon: SubWeaponId;

  loadout: Loadout;
  controller: Controller;

  x: number;
  y = FLOOR_Y;

  vx = 0;
  vy = 0;

  facing: 1 | -1;

  hp: number;
  mp: number;

  shieldHP = 100;
  posture = 0;

  maxHP: number;
  maxMP = 100;
  maxShieldHP = 100;

  state: CombatActor["state"] = "idle";
  stateTimer = 0;
  cooldown = 0;

  comboEnabled = true;
  airborne = false;
  dodgeExempt = false;

  poisonTimer = 0;
  poisonDamage = 0;
  poisonInterval = 500;
  poisonTickElapsed = 0;

  stunned = false;
  wins = 0;

  ghostHP: number;
  ghostDelay = 0;

  activeAttack: AttackInstance | null = null;

  activeDeflect: FighterRuntime["activeDeflect"] = null;

  combo: ComboSystem;

  equipment = { ...DEFAULT_EQUIPMENT };

  recoveryMode = false;
  dodgeCooldown = 0;

  motionSpeedMultiplier: number;
  lane = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    readonly combat: CombatSystem,
    x: number,
    loadout: Loadout,
    controller: Controller,
    name: string,
  ) {
    const definition = CLASSES[loadout.classId];

    this.id = name.toLowerCase().replace(/\s/g, "-");
    this.name = name;

    this.classId = loadout.classId;
    this.subWeapon = loadout.subWeapon;

    this.loadout = structuredClone(loadout);
    this.controller = controller;

    this.x = x;
    this.facing = x < 512 ? 1 : -1;

    this.maxHP = definition.maxHP;
    this.hp = this.maxHP;

    this.maxMP = definition.maxMP;
    this.mp = 60;

    this.ghostHP = this.hp;

    this.motionSpeedMultiplier = definition.motionSpeedMultiplier;

    this.dodgeExempt = definition.dodgeExempt;

    this.combo = new ComboSystem(this.loadout.combos);

    this.combo.enabled = true;

    this.shieldHP = definition.shieldBlock ? 100 : 0;
    this.maxShieldHP = definition.shieldBlock ? 100 : 0;
  }

  get active(): boolean {
    return this.state === "idle" || this.state === "jump";
  }

  reset(x: number): void {
    this.x = x;
    this.y = FLOOR_Y;

    this.vx = 0;
    this.vy = 0;

    this.facing = x < 512 ? 1 : -1;

    this.hp = this.maxHP;
    this.ghostHP = this.maxHP;

    this.mp = 60;
    this.shieldHP = this.maxShieldHP;

    this.posture = 0;

    this.state = "idle";
    this.stateTimer = 0;

    this.activeAttack = null;
    this.activeDeflect = null;

    this.poisonTimer = 0;
    this.poisonTickElapsed = 0;

    this.cooldown = 0;
    this.dodgeCooldown = 0;

    this.combo.clear();
  }

  private startAttack(
    skillId: string,
    tag: AttackInstance["tag"] = "none",
    position = 1,
  ): void {
    const skill = SKILLS[skillId];
    if (!skill || !this.active) return;

    const attack = createAttackInstance(skill, tag, position);

    if (this.mp < attack.mpCost) {
      this.scene.events.emit("combatFloat", this, "NO MP", "#aabbcc");
      return;
    }

    this.mp -= attack.mpCost;

    this.activeAttack = attack;
    this.state = "attack";

    if (skill.deflectWindow) {
      this.activeDeflect = {
        remaining: skill.deflectWindow.end - skill.deflectWindow.start,
        resolved: false,
      };
    }

    if (tag !== "none") {
      const labels: Record<string, string> = {
        save: "SAVE",
        consecutive: "CONSECUTIVE",
        smite: "SMITE!",
        blood: "BLOOD",
        invincible: "INVINCIBLE",
      };

      const colors: Record<string, string> = {
        save: "#7dffb0",
        consecutive: "#ffb347",
        smite: "#ffe14a",
        blood: "#ff6688",
        invincible: "#8af4ff",
      };

      this.scene.events.emit("combatFloat", this, labels[tag], colors[tag]);
    }

    if (tag === "smite") {
      this.scene.events.emit("combatShake", 0.009);
    }
  }

  private useCombo(index: 0 | 1): void {
    const first = this.combo.start(index);
    if (!first) return;

    this.startAttack(first.skill.id, first.tag, first.position);
  }

  private executeSubWeapon(): void {
    if (hasMPRecoveryMode(this.loadout)) {
      this.recoveryMode = !this.recoveryMode;

      this.scene.events.emit(
        "combatFloat",
        this,
        this.recoveryMode ? "MP RECOVERY ON" : "MP RECOVERY OFF",
        "#73caff",
      );

      return;
    }

    const skillId = SUB_SKILLS[this.subWeapon];
    this.startAttack(skillId);
  }

  private handleInput(frame: ControllerFrame): void {
    const { held, hit } = frame;

    if (hit.has("toggleCombo")) {
      this.comboEnabled = !this.comboEnabled;
      this.combo.enabled = this.comboEnabled;
      this.combo.clear();

      this.scene.events.emit(
        "combatFloat",
        this,
        this.comboEnabled ? "COMBO ON" : "COMBO OFF",
        "#ffffff",
      );
    }

    if (hit.has("dodge") && !this.dodgeExempt) {
      if (this.dodgeCooldown <= 0 && this.state !== "stun") {
        const direction =
          (held.right ? 1 : 0) - (held.left ? 1 : 0) || -this.facing;

        this.state = "dodge";
        this.stateTimer = 22;

        this.dodgeCooldown = 50;
        this.activeAttack = null;

        this.combo.clear();

        this.vx = direction * 10;
        this.activeDeflect = null;
      }
    }

    if (!this.active) return;

    if (hit.has("jump") && !this.airborne) {
      this.vy = -15;
      this.airborne = true;
      this.state = "jump";
    }

    if (held.block && this.maxShieldHP > 0 && this.shieldHP > 0) {
      this.state = "block";
      this.vx = 0;
      this.activeAttack = null;
      this.activeDeflect = null;
      this.combo.clear();
      return;
    }

    if (hit.has("combo1")) {
      this.useCombo(0);
    } else if (hit.has("combo2")) {
      this.useCombo(1);
    } else if (hit.has("sub")) {
      this.executeSubWeapon();
    } else if (hit.has("skill")) {
      if (this.classId === "katana") {
        this.startAttack("zante");
      } else if (this.classId === "sword" && hasPoisonSynergy(this.loadout)) {
        this.startAttack("poisonDeathReception");
      } else {
        this.startAttack("arcaneStrike");
      }
    } else if (hit.has("special")) {
      if (this.classId === "katana") {
        this.startAttack("tripleThrust");
      } else if (this.classId === "sword" && hasPoisonSynergy(this.loadout)) {
        this.startAttack("poisonDeathReception");
      } else {
        this.startAttack("arcaneStrike");
      }
    }
    const direction = (held.right ? 1 : 0) - (held.left ? 1 : 0);

    if (direction !== 0 && this.state === "idle") {
      this.vx =
        direction *
        4.4 *
        this.motionSpeedMultiplier *
        this.equipment.motionSpeedMultiplier;
    }
  }

  tick(opponent: Fighter, delta: number): void {
    const frame = this.controller.read(this, opponent, delta);

    this.handleInput(frame);

    if (this.state === "idle" || this.state === "jump") {
      this.facing = opponent.x > this.x ? 1 : -1;
    }

    this.cooldown = Math.max(0, this.cooldown - 1);
    this.dodgeCooldown = Math.max(0, this.dodgeCooldown - 1);

    this.posture = Math.max(0, this.posture - 0.06);

    if (this.poisonTimer <= 0) {
      this.mp = Math.min(this.maxMP, this.mp + 0.07);
    }

    if (this.state === "idle" && this.maxShieldHP > 0) {
      this.shieldHP = Math.min(
        this.maxShieldHP,
        this.shieldHP + 0.12 * this.equipment.shieldRecoveryMultiplier,
      );
    }

    if (this.recoveryMode && this.subWeapon === "daggers") {
      // MP is recovered through successful normal attacks,
      // not through a passive regeneration bonus.
    }

    if (this.state === "block") {
      if (!frame.held.block || this.shieldHP <= 0) {
        this.state = "idle";
      } else {
        this.vx = 0;
      }
    }

    if (this.activeAttack) {
      this.tickAttack(opponent);
    } else if (
      this.state !== "idle" &&
      this.state !== "jump" &&
      this.state !== "block"
    ) {
      this.stateTimer--;

      if (this.state === "dodge") {
        this.vx *= 0.93;
      } else {
        this.vx *= 0.85;
      }

      if (this.stateTimer <= 0) {
        this.state = "idle";
        this.vx = 0;
      }
    }

    if (this.state !== "attack" && this.state !== "block") {
      this.x += this.vx;
    }

    this.vx *= 0.85;

    this.x = Phaser.Math.Clamp(this.x, WORLD_LEFT, WORLD_RIGHT);

    this.vy += 0.75;
    this.y += this.vy;

    if (this.y >= FLOOR_Y) {
      this.y = FLOOR_Y;
      this.vy = 0;
      this.airborne = false;

      if (this.state === "jump") {
        this.state = "idle";
      }
    }

    if (this.ghostDelay > 0) {
      this.ghostDelay--;
    } else {
      this.ghostHP = Math.max(this.hp, this.ghostHP - 2.5);
    }

    this.combat.tick(this, delta);
  }

  private tickAttack(opponent: Fighter): void {
    const attack = this.activeAttack;
    if (!attack) return;

    attack.elapsed++;

    const skill = attack.skill;

    // Explicit active deflect frames.
    if (skill.deflectWindow) {
      const frame = attack.elapsed;

      if (
        frame >= skill.deflectWindow.start &&
        frame <= skill.deflectWindow.end &&
        this.activeDeflect
      ) {
        this.activeDeflect.remaining--;
      } else if (frame > skill.deflectWindow.end) {
        this.activeDeflect = null;
      }
    }

    const startupEnd = attack.startup;
    const activeEnd = startupEnd + attack.active;
    const recoveryEnd = activeEnd + attack.recovery;

    if (skill.teleportBehind && attack.elapsed === startupEnd) {
      this.x = Phaser.Math.Clamp(
        opponent.x - this.facing * 65,
        WORLD_LEFT,
        WORLD_RIGHT,
      );

      this.facing = opponent.x > this.x ? 1 : -1;
    }

    if (attack.elapsed > startupEnd && attack.elapsed <= activeEnd) {
      if (skill.dash) {
        this.vx = skill.dash * this.facing;
        this.x = Phaser.Math.Clamp(this.x + this.vx, WORLD_LEFT, WORLD_RIGHT);
      }

      if (skill.projectile && attack.elapsed === startupEnd + 1) {
        this.scene.events.emit("combatProjectile", this, attack);
      }

      const distance = Math.abs(opponent.x - this.x);

      if (
        !skill.projectile &&
        !skill.teleportBehind &&
        !attack.landed &&
        distance <= skill.range + 25 &&
        Math.abs(opponent.y - this.y) < 110
      ) {
        const result = this.combat.resolveAttack(
          this,
          opponent,
          attack,
          this.x,
          this.equipment,
        );

        if (
          result.result === "hit" ||
          result.result === "guard" ||
          result.result === "block"
        ) {
          attack.landed = true;

          if (
            this.recoveryMode &&
            this.subWeapon === "daggers" &&
            skill.category === "normal"
          ) {
            this.mp = Math.min(this.maxMP, this.mp + 18);
          }

          this.scene.events.emit("combatSmear", this, attack);
        }
      }
    }

    // Whiff punishment for Smite.
    if (
      attack.tag === "smite" &&
      attack.elapsed === activeEnd &&
      !attack.landed
    ) {
      attack.punished = true;

      this.scene.events.emit("combatFloat", this, "PUNISHABLE", "#ff6677");
    }

    if (attack.elapsed >= recoveryEnd) {
      this.activeAttack = null;
      this.activeDeflect = null;
      this.state = "idle";

      if (this.comboEnabled) {
        const next = this.combo.consumeNext();

        if (next) {
          this.startAttack(next.skill.id, next.tag, next.position);
        }
      }
    }
  }
}
