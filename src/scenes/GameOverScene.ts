import Phaser from "phaser";
import { GameState } from "../game/GameState";

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super("GameOverScene");
  }

  create(): void {
    const result = GameState.result;

    this.add.rectangle(512, 384, 1024, 768, 0x080b16);

    const victory = result?.winner === "player";

    this.add
      .text(512, 180, victory ? "VICTORY" : "DEFEAT", {
        fontSize: "76px",
        color: victory ? "#80e7ac" : "#ef7885",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.add
      .text(
        512,
        320,
        result
          ? [
              `Damage dealt: ${Math.floor(result.playerDamage)}`,
              `Damage received: ${Math.floor(result.aiDamage)}`,
              `Deflects: ${result.deflects}`,
              `Blocks: ${result.blocks}`,
              `Match duration: ${result.duration.toFixed(1)} seconds`,
            ].join("\n")
          : "Match complete",
        {
          fontSize: "20px",
          color: "#c3d1e7",
          align: "center",
          lineSpacing: 12,
        },
      )
      .setOrigin(0.5);

    const button = (label: string, y: number, callback: () => void) => {
      const text = this.add
        .text(512, y, `[ ${label} ]`, {
          fontSize: "22px",
          color: "#ffffff",
          backgroundColor: "#263d60",
          padding: { x: 22, y: 12 },
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

      text.on("pointerdown", callback);
    };

    button("REMATCH", 540, () => {
      this.scene.start("ArenaScene");
    });

    button("RETURN TO LOADOUT", 620, () => {
      this.scene.start("LoadoutScene");
    });

    this.input.keyboard?.on("keydown-ENTER", () => {
      this.scene.start("ArenaScene");
    });
  }
}
