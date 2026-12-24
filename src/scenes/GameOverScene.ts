import Phaser from "phaser";

import { createBackdrop, createButton, createText } from "../visuals/effects";

/** Match summary payload passed when transitioning into `GameOverScene`. */
interface ResultData {
  win: boolean;
  playerWins: number;
  rivalWins: number;
  damage: number;
  deflects: number;
  blocks: number;
  knockouts: number;
  score: number;
}

/**
 * Alternate post-match results scene (`"gameover"`), using the `visuals/effects`
 * helper suite.
 *
 * Responsibilities:
 * - Renders the shared arena backdrop, outcome banner, and match stat breakdown.
 * - Provides quick actions to rematch (`"fight"`) or return to loadout selection (`"loadout"`).
 *
 * Note: Unlike `OverScene`, this version has no post-KO input delay or fallback
 * payload, and its scene-wide pointer listener can compete with button clicks.
 */
export class GameOverScene extends Phaser.Scene {
  constructor() {
    // Scene key referenced by Phaser's scene manager (`scene.start("gameover", data)`).
    super("gameover");
  }

  create(data: ResultData): void {
    // Assumes a 1024x768 canvas (`512` is horizontal center).
    createBackdrop(this);

    createText(
      this,
      512,
      190,
      data.win ? "VICTORY" : "GAME OVER",
      96,
      data.win ? "#ffe14a" : "#ff6677",
      "Impact",
    );

    createText(
      this,
      512,
      340,
      [
        `Rounds: ${data.playerWins} - ${data.rivalWins}`,
        `Damage dealt: ${Math.round(data.damage)}`,
        `Deflects: ${data.deflects}`,
        `Blocks: ${data.blocks}`,
        `KO wins: ${data.knockouts}`,
        `Score: ${data.score}`,
      ].join("\n"),
      25,
    );

    createButton(
      this,
      350,
      550,
      250,
      56,
      "REMATCH",
      () => this.scene.start("fight"),
      22,
    );

    createButton(
      this,
      674,
      550,
      250,
      56,
      "CHANGE LOADOUT",
      () => this.scene.start("loadout"),
      19,
    );

    // `.once()` auto-removes these listeners after the first trigger in this scene visit.
    this.input.keyboard?.once("keydown", () => {
      this.scene.start("fight");
    });

    // Broad tap-to-rematch fallback; consider guarding against clicks over buttons if kept.
    this.input.on("pointerdown", () => {
      this.scene.start("fight");
    });
  }
}
