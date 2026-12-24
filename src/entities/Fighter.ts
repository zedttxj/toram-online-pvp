import Phaser from "phaser";
import type { ActiveStatus, FighterConfig, SubWeapon } from "../data/types";
import { SUB_WEAPONS } from "../data/weapons";
import { DefenseSystem } from "../systems/DefenseSystem";
import { StatusSystem } from "../systems/StatusSystem";
import { EffectsSystem } from "../systems/EffectsSystem";
import type { ControllerInput } from "../controllers/Controller";
import { Events } from "../game/events";

export class Fighter {
  readonly sprite: Phaser.GameObjects.Container;
  readonly body: Phaser.GameObjects.Arc;
  readonly bar: Phaser.GameObjects.Graphics;

  stats: {
    hp: number;
    mp: number;
    shield: number;
    posture: number;
    damageDealt: number;
    deflects: number;
    blocks: number;
  };

  statuses: ActiveStatus[] = [];

  x = 0;
  y = 0;
  velocityX = 0;
  velocityY = 0;
  facing = 1;

  grounded = true;
  isAttacking = false;
  isBlocking = false;
  isDodging = false;
  isDeflecting = false;
  isInvincible = false;
  isStunned = false;
  isDead = false;

  shieldRegenDelay = 0;
  mpRecoveryMode = false;
  speedBuffTimer = 0;
  stunTimer = 0;

  opponent!: Fighter;

  private requests = [false, false];
  private actionCooldown = 0;
  private deflectTimer = 0;
  private dodgeTimer = 0;
  private attackVisualTimer = 0;
  private attackGraphics: Phaser.GameObjects.Graphics;

  readonly effects: EffectsSystem;

  constructor(
    readonly scene: Phaser.Scene,
    readonly config: FighterConfig,
    readonly subWeapon: SubWeapon,
    x: number,
    y: number,
  ) {
    this.x = x;
    this.y = y;

    this.stats = {
      hp: config.maxHP,
      mp: config.maxMP,
      shield: config.maxShield,
      posture: config.maxPosture,
      damageDealt: 0,
      deflects: 0,
      blocks: 0,
    };

    this.effects = new EffectsSystem(scene);

    const shadow = scene.add.ellipse(0, 35, 70, 18, 0x000000, 0.3);

    this.body = scene.add.circle(
      0,
      0,
      25,
      config.color,
    ) as Phaser.GameObjects.Arc;

    this.body.setStrokeStyle(3, 0xffffff, 0.9);

    const head = scene.add.circle(0, -31, 13, 0xf0d3b6);

    const weapon = scene.add.rectangle(28, 2, 48, 6, 0xe5e9f0);

    this.attackGraphics = scene.add.graphics();

    this.sprite = scene.add.container(x, y, [shadow, this.body, head, weapon]);

    this.sprite.setDepth(20);

    this.bar = scene.add.graphics();
    this.bar.setDepth(21);

    this.body.setInteractive(
      new Phaser.Geom.Circle(0, 0, 30),
      Phaser.Geom.Circle.Contains,
    );

    this.sprite.add(this.attackGraphics);
  }

  get active(): boolean {
    return !this.isDead && this.stats.hp > 0;
  }

  get isOnGround(): boolean {
    return this.grounded;
  }

  get configMaxHP(): number {
    return this.config.maxHP;
  }

  get configMaxMP(): number {
    return this.config.maxMP;
  }

  consumeComboRequest(slot: number): boolean {
    const result = this.requests[slot] ?? false;
    this.requests[slot] = false;
    return result;
  }

  setRequest(slot: number): void {
    this.requests[slot] = true;
  }

  beginDeflect(duration: number): void {
    this.isDeflecting = true;
    this.deflectTimer = duration;
  }

  endDeflect(): void {
    this.isDeflecting = false;
    this.deflectTimer = 0;
  }

  teleportBehind(target: Fighter): void {
    const side = target.facing;
    this.x = target.x + side * 100;
    this.facing = -side;
    this.sprite.setPosition(this.x, this.y);
  }

  subWeaponDamage(): number {
    return SUB_WEAPONS[this.subWeapon].damage;
  }

  applyStun(duration: number): void {
    this.isStunned = true;
    this.stunTimer = Math.max(this.stunTimer, duration);
    this.velocityX = 0;
  }

  playAttackAnimation(effects: string[]): void {
    this.attackVisualTimer = 0.2;

    this.attackGraphics.clear();
    this.attackGraphics.lineStyle(
      9,
      effects.includes("arcane") ? 0x8d7aff : 0xffffff,
      0.9,
    );

    this.attackGraphics.beginPath();
    this.attackGraphics.arc(
      this.facing * 35,
      -15,
      65,
      this.facing > 0 ? -1.4 : Math.PI - 1.4,
      this.facing > 0 ? 0.9 : Math.PI + 0.9,
      false,
    );
    this.attackGraphics.strokePath();
  }

  takeDamage(rawDamage: number, attacker?: Fighter, useDefense = true): number {
    if (!this.active) return 0;

    let damage = rawDamage;

    if (useDefense && attacker) {
      damage = DefenseSystem.incomingDamage(attacker, this, rawDamage);
    }

    if (damage <= 0) return 0;

    this.stats.hp = Math.max(0, this.stats.hp - damage);
    this.stats.posture = Math.max(0, this.stats.posture - damage * 0.16);

    this.scene.events.emit(Events.DAMAGE, damage);

    this.scene.cameras.main.shake(70, 0.002);

    if (this.stats.hp <= 0) {
      this.isDead = true;
    }

    return damage;
  }

  update(deltaMs: number, input: ControllerInput, opponent: Fighter): void {
    if (!this.active) return;

    const delta = deltaMs / 1000;
    this.opponent = opponent;

    this.actionCooldown = Math.max(0, this.actionCooldown - delta);

    this.deflectTimer = Math.max(0, this.deflectTimer - delta);

    if (this.deflectTimer === 0) {
      this.isDeflecting = false;
    }

    this.dodgeTimer = Math.max(0, this.dodgeTimer - delta);

    if (this.stunTimer > 0) {
      this.stunTimer -= delta;
      if (this.stunTimer <= 0) this.isStunned = false;
    }

    this.speedBuffTimer = Math.max(0, this.speedBuffTimer - delta);

    this.attackVisualTimer = Math.max(0, this.attackVisualTimer - delta);

    if (this.attackVisualTimer === 0) {
      this.attackGraphics.clear();
    }

    StatusSystem.update(this, delta);
    DefenseSystem.updateShield(this, delta);

    if (input.toggleCombo) {
      this.scene.events.emit(Events.COMBO_TOGGLE);
    }

    this.isBlocking = input.block && this.config.blockEnabled;

    if (input.dodge && !this.config.dodgeExempt) {
      this.isDodging = true;
      this.dodgeTimer = 0.32;
      this.velocityX = this.facing * 500;
      this.scene.events.emit(Events.TAG, this.x, this.y - 65, "DODGE");
    }

    if (this.dodgeTimer === 0) {
      this.isDodging = false;
    }

    if (!this.isStunned && !this.isAttacking && !this.isDodging) {
      this.velocityX =
        input.move *
        this.config.movementSpeed *
        this.config.motionSpeedMultiplier *
        this.config.guardSkillModifiers.guardMobilityMultiplier *
        (this.speedBuffTimer > 0 ? 1.5 : 1) *
        (this.isBlocking ? 0.45 : 1);

      if (input.move !== 0) {
        this.facing = Math.sign(input.move);
      }

      if (input.jump && this.grounded) {
        this.velocityY = this.config.jumpVelocity;
        this.grounded = false;
      }

      if (input.combo1) this.setRequest(0);
      if (input.combo2) this.setRequest(1);
    }

    if (!this.isAttacking && !this.isStunned && this.actionCooldown <= 0) {
      if (input.subWeapon) {
        this.actionCooldown = 0.3;

        if (this.subWeapon === "Daggers") {
          this.mpRecoveryMode = !this.mpRecoveryMode;

          this.scene.events.emit(
            Events.TAG,
            this.x,
            this.y - 75,
            this.mpRecoveryMode ? "MP RECOVERY ON" : "MP RECOVERY OFF",
          );
        } else {
          this.scene.events.emit("fighter:subweapon", this);
        }
      }

      if (input.skill) {
        this.scene.events.emit("fighter:skill", this);
      }

      if (input.special) {
        this.scene.events.emit("fighter:special", this);
      }
    }

    this.velocityY += 1100 * delta;
    this.x += this.velocityX * delta;
    this.y += this.velocityY * delta;

    if (this.y >= 620) {
      this.y = 620;
      this.velocityY = 0;
      this.grounded = true;
    }

    this.x = Phaser.Math.Clamp(this.x, 50, 974);

    this.sprite.setPosition(this.x, this.y);
    this.sprite.setScale(this.facing, 1);

    if (this.isDodging) {
      this.sprite.setAlpha(0.5);
    } else {
      this.sprite.setAlpha(1);
    }

    if (this.isInvincible) {
      this.body.setStrokeStyle(4, 0x9cf6ff);
    } else {
      this.body.setStrokeStyle(3, 0xffffff, 0.9);
    }

    if (this.subWeapon !== "Daggers" || !this.mpRecoveryMode) {
      this.stats.mp = Math.min(this.config.maxMP, this.stats.mp + 3 * delta);
    }

    if (this.isBlocking) {
      this.scene.events.emit(Events.GUARD, this.x, this.y);
    }
  }

  attackRecovery(): void {
    const recovery = this.subWeapon === "Daggers" ? 20 : 5;

    this.stats.mp = Math.min(this.config.maxMP, this.stats.mp + recovery);
  }

  destroy(): void {
    this.sprite.destroy();
    this.bar.destroy();
  }
}
