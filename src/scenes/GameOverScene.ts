import Phaser from "phaser";

import {
  createBackdrop,
  createButton,
  createText,
} from "../visuals/effects";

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

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super("gameover");
  }

  create(data: ResultData): void {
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

    this.input.keyboard?.once("keydown", () => {
      this.scene.start("fight");
    });

    this.input.on("pointerdown", () => {
      this.scene.start("fight");
    });
  }
}
