import Phaser from "phaser";
import type { Fighter } from "../entities/Fighter";

export class HUD {
  private graphics: Phaser.GameObjects.Graphics;
  private labels: Phaser.GameObjects.Text[] = [];
  private comboBadge: Phaser.GameObjects.Text;
  private scoreText: Phaser.GameObjects.Text;

  private buttons: Phaser.GameObjects.Text[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Fighter,
    private readonly enemy: Fighter,
    private readonly actions: {
      combo1: () => void;
      combo2: () => void;
      sub: () => void;
      skill: () => void;
      special: () => void;
      block: () => void;
      dodge: () => void;
    },
  ) {
    this.graphics = scene.add.graphics().setDepth(90);

    this.comboBadge = scene.add
      .text(450, 112, "AUTO COMBO: ON", this.textStyle("#70e6a6"))
      .setDepth(95);

    this.scoreText = scene.add
      .text(512, 145, "", this.textStyle("#ffffff"))
      .setOrigin(0.5)
      .setDepth(95);

    this.createLabels();
    this.createButtons();
  }

  private textStyle(color: string): Phaser.Types.GameObjects.Text.TextStyle {
    return {
      fontFamily: "Arial",
      fontSize: "16px",
      fontStyle: "bold",
      color,
      stroke: "#080b16",
      strokeThickness: 3,
    };
  }

  private createLabels(): void {
    this.labels.push(
      this.scene.add
        .text(30, 24, "PLAYER", this.textStyle("#ffffff"))
        .setDepth(95),
      this.scene.add
        .text(760, 24, "OPPONENT", this.textStyle("#ffffff"))
        .setDepth(95),
      this.scene.add.text(30, 78, "HP", this.textStyle("#ffffff")).setDepth(95),
      this.scene.add
        .text(30, 100, "MP", this.textStyle("#ffffff"))
        .setDepth(95),
      this.scene.add
        .text(760, 78, "HP", this.textStyle("#ffffff"))
        .setDepth(95),
      this.scene.add
        .text(760, 100, "MP", this.textStyle("#ffffff"))
        .setDepth(95),
    );
  }

  private createButtons(): void {
    const definitions = [
      ["J", 300, this.actions.combo1],
      ["K", 380, this.actions.combo2],
      ["L", 460, this.actions.sub],
      ["U", 540, this.actions.skill],
      ["I", 620, this.actions.special],
      ["B", 700, this.actions.block],
      ["SHIFT", 790, this.actions.dodge],
    ] as const;

    for (const [label, x, action] of definitions) {
      const button = this.scene.add
        .text(x, 710, label, {
          ...this.textStyle("#ffffff"),
          backgroundColor: "#263954",
          padding: { x: 12, y: 10 },
        })
        .setOrigin(0.5)
        .setDepth(100)
        .setInteractive({ useHandCursor: true });

      button.on("pointerdown", () => action());
      button.on("pointerover", () => button.setAlpha(0.65));
      button.on("pointerout", () => button.setAlpha(1));

      this.buttons.push(button);
    }
  }

  update(autoChain: boolean): void {
    const g = this.graphics;
    g.clear();

    const drawBar = (
      x: number,
      y: number,
      width: number,
      height: number,
      ratio: number,
      color: number,
      ghostRatio?: number,
    ) => {
      g.fillStyle(0x070b14, 0.9);
      g.fillRoundedRect(x, y, width, height, 5);

      if (ghostRatio !== undefined) {
        g.fillStyle(0xffffff, 0.6);
        g.fillRoundedRect(x, y, width * ghostRatio, height, 5);
      }

      g.fillStyle(color, 1);
      g.fillRoundedRect(
        x,
        y,
        width * Phaser.Math.Clamp(ratio, 0, 1),
        height,
        5,
      );
    };

    const playerHP = this.player.stats.hp / this.player.config.maxHP;
    const enemyHP = this.enemy.stats.hp / this.enemy.config.maxHP;

    drawBar(30, 52, 400, 17, playerHP, 0x43d68b);
    drawBar(594, 52, 400, 17, enemyHP, 0xe94d68);

    drawBar(
      30,
      80,
      400,
      8,
      this.player.stats.mp / this.player.config.maxMP,
      0x50a7ff,
    );

    drawBar(
      594,
      80,
      400,
      8,
      this.enemy.stats.mp / this.enemy.config.maxMP,
      0x50a7ff,
    );

    if (this.player.config.blockEnabled) {
      drawBar(
        30,
        94,
        180,
        7,
        this.player.stats.shield / this.player.config.maxShield,
        0xe8cf75,
      );
    }

    if (this.enemy.config.blockEnabled) {
      drawBar(
        814,
        94,
        180,
        7,
        this.enemy.stats.shield / this.enemy.config.maxShield,
        0xe8cf75,
      );
    }

    drawBar(
      30,
      108,
      180,
      6,
      this.player.stats.posture / this.player.config.maxPosture,
      0xa87aff,
    );

    drawBar(
      814,
      108,
      180,
      6,
      this.enemy.stats.posture / this.enemy.config.maxPosture,
      0xa87aff,
    );

    this.comboBadge.setText(`AUTO COMBO: ${autoChain ? "ON" : "OFF"}`);

    this.scoreText.setText(
      `Damage ${Math.floor(this.player.stats.damageDealt)}   ` +
        `Deflects ${this.player.stats.deflects}   ` +
        `Blocks ${this.player.stats.blocks}`,
    );
  }

  destroy(): void {
    this.graphics.destroy();
    this.comboBadge.destroy();
    this.scoreText.destroy();

    this.labels.forEach((label) => label.destroy());
    this.buttons.forEach((button) => button.destroy());
  }
}
