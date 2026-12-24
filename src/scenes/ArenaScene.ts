import Phaser from "phaser";
import { CLASSES } from "../data/classes";
import { GameState } from "../game/GameState";
import { KeyboardController } from "../controllers/KeyboardController";
import { AIController } from "../controllers/AIController";
import type {
  FighterController,
  ControllerInput,
} from "../controllers/Controller";
import { Fighter } from "../entities/Fighter";
import { ComboSystem } from "../systems/ComboSystem";
import { CombatSystem } from "../systems/CombatSystem";
import { SKILLS } from "../data/skills";
import { HUD } from "../ui/HUD";
import { Events } from "../game/events";
import { SUB_WEAPONS } from "../data/weapons";

export class ArenaScene extends Phaser.Scene {
  private player!: Fighter;
  private enemy!: Fighter;

  private playerController!: FighterController;
  private aiController!: FighterController;

  private comboSystem!: ComboSystem;
  private hud!: HUD;

  private autoChain = true;
  private matchTime = 0;

  private touchInput: ControllerInput = {
    move: 0,
    jump: false,
    combo1: false,
    combo2: false,
    subWeapon: false,
    skill: false,
    special: false,
    block: false,
    dodge: false,
    toggleCombo: false,
  };

  constructor() {
    super("ArenaScene");
  }

  create(): void {
    const loadout = GameState.loadout ?? GameState.createDefaultLoadout();

    this.add.image(512, 384, "arena-background");

    this.add.rectangle(512, 620, 1024, 8, 0x91a7c9);

    this.player = new Fighter(
      this,
      CLASSES[loadout.fighterClass],
      loadout.subWeapon,
      250,
      620,
    );

    this.enemy = new Fighter(
      this,
      CLASSES["Two-Hand Sword"],
      "Knuckles",
      770,
      620,
    );

    this.player.opponent = this.enemy;
    this.enemy.opponent = this.player;

    this.playerController = new KeyboardController(this);
    this.aiController = new AIController(this, this.enemy, this.player);

    this.comboSystem = new ComboSystem(this.player, loadout.combos);

    this.autoChain = loadout.autoChain;
    this.comboSystem.enabled = this.autoChain;

    this.hud = new HUD(this, this.player, this.enemy, {
      combo1: () => (this.touchInput.combo1 = true),
      combo2: () => (this.touchInput.combo2 = true),
      sub: () => (this.touchInput.subWeapon = true),
      skill: () => (this.touchInput.skill = true),
      special: () => (this.touchInput.special = true),
      block: () => (this.touchInput.block = !this.touchInput.block),
      dodge: () => (this.touchInput.dodge = true),
    });

    this.events.on(Events.COMBO_TOGGLE, () => {
      this.autoChain = !this.autoChain;
      this.comboSystem.enabled = this.autoChain;
    });

    this.events.on(Events.TAG, (x: number, y: number, message: string) => {
      this.player.effects.tag(x, y, message);
    });

    this.events.on("fighter:skill", (fighter: Fighter) => {
      this.useClassSkill(fighter);
    });

    this.events.on("fighter:special", (fighter: Fighter) => {
      this.useSpecial(fighter);
    });

    this.events.on("fighter:subweapon", (fighter: Fighter) => {
      this.useSubWeapon(fighter);
    });

    this.events.on(Events.MATCH_END, () => this.finishMatch());

    this.add
      .text(512, 175, "ARENA DUEL", { fontSize: "20px", color: "#778cab" })
      .setOrigin(0.5);

    this.input.keyboard?.on("keydown-TAB", () => {
      // The controller owns Tab edge detection. This listener is intentionally
      // not used, preventing duplicate toggle events.
    });

    this.input.keyboard?.on("keydown-R", () => {
      this.scene.start("LoadoutScene");
    });
  }

  private mergeTouchInput(keyboard: ControllerInput): ControllerInput {
    const result: ControllerInput = {
      move: keyboard.move || this.touchInput.move,
      jump: keyboard.jump || this.touchInput.jump,
      combo1: keyboard.combo1 || this.touchInput.combo1,
      combo2: keyboard.combo2 || this.touchInput.combo2,
      subWeapon: keyboard.subWeapon || this.touchInput.subWeapon,
      skill: keyboard.skill || this.touchInput.skill,
      special: keyboard.special || this.touchInput.special,
      block: keyboard.block || this.touchInput.block,
      dodge: keyboard.dodge || this.touchInput.dodge,
      toggleCombo: keyboard.toggleCombo || this.touchInput.toggleCombo,
    };

    this.touchInput = {
      move: 0,
      jump: false,
      combo1: false,
      combo2: false,
      subWeapon: false,
      skill: false,
      special: false,
      block: false,
      dodge: false,
      toggleCombo: false,
    };

    return result;
  }

  private useClassSkill(fighter: Fighter): void {
    if (!fighter.active || fighter.isAttacking) return;

    const loadout = GameState.loadout;
    if (!loadout) return;

    const skillId =
      fighter === this.player
        ? loadout.fighterClass === "Katana"
          ? "katana_zante"
          : "haste"
        : "katana_slash";

    const skill = SKILLS[skillId];

    if (skill.effects.includes("buffSpeed")) {
      if (fighter.stats.mp < skill.mpCost) return;

      fighter.stats.mp -= skill.mpCost;
      fighter.speedBuffTimer = 5;

      fighter.scene.events.emit(
        Events.TAG,
        fighter.x,
        fighter.y - 75,
        "FLASH STEP",
      );

      return;
    }

    CombatSystem.executeSkill(fighter, fighter.opponent, skill);
  }

  private useSpecial(fighter: Fighter): void {
    if (!fighter.active || fighter.isAttacking) return;

    const loadout = GameState.loadout;
    if (!loadout) return;

    let skillId = "arcane_strike";

    if (
      fighter === this.player &&
      loadout.fighterClass === "Sword" &&
      loadout.subWeapon === "Arrows"
    ) {
      skillId = "poison_reception";
    }

    CombatSystem.executeSkill(fighter, fighter.opponent, SKILLS[skillId]);
  }

  private useSubWeapon(fighter: Fighter): void {
    if (!fighter.active || fighter.isAttacking) return;

    const weapon = SUB_WEAPONS[fighter.subWeapon];

    const skill = {
      ...SKILLS.sub_weapon,
      damage: 0,
      range: weapon.range,
      effects:
        fighter.subWeapon === "Knuckles"
          ? (["damage", "stun", "postureBreak"] as const)
          : fighter.subWeapon === "Arrows"
            ? (["damage", "projectile"] as const)
            : (["damage"] as const),
    };

    CombatSystem.executeSkill(fighter, fighter.opponent, skill);
  }

  update(_time: number, delta: number): void {
    if (!this.player?.active || !this.enemy?.active) {
      this.finishMatch();
      return;
    }

    const playerInput = this.mergeTouchInput(this.playerController.readInput());

    const aiInput = this.aiController.readInput();

    this.player.update(delta, playerInput, this.enemy);
    this.enemy.update(delta, aiInput, this.player);

    if (this.autoChain) {
      this.comboSystem.enabled = this.autoChain;
      this.comboSystem.update(delta / 1000);
    } else {
      // Manual combo mode still accepts the individual combo keys.
      this.comboSystem.enabled = false;

      if (playerInput.combo1) {
        this.manualSkill(0);
      }

      if (playerInput.combo2) {
        this.manualSkill(1);
      }
    }

    this.hud.update(this.autoChain);
    this.matchTime += delta / 1000;

    if (!this.player.active || !this.enemy.active) {
      this.finishMatch();
    }
  }

  private manualSkill(slot: number): void {
    const loadout = GameState.loadout;
    if (!loadout) return;

    const combo = loadout.combos[slot];
    const entry = combo.skills[0];

    if (!entry) return;

    const skill = SKILLS[entry.skillId];
    if (!skill) return;

    CombatSystem.executeSkill(this.player, this.enemy, skill);
  }

  private finishMatch(): void {
    if (this.scene.isActive("GameOverScene")) return;

    GameState.result = {
      winner: this.player.stats.hp > 0 ? "player" : "ai",
      playerDamage: this.player.stats.damageDealt,
      aiDamage: this.enemy.stats.damageDealt,
      deflects: this.player.stats.deflects,
      blocks: this.player.stats.blocks,
      duration: this.matchTime,
    };

    this.playerController?.destroy?.();
    this.aiController?.destroy?.();

    this.hud?.destroy();
    this.player?.destroy();
    this.enemy?.destroy();

    this.scene.start("GameOverScene");
  }
}
