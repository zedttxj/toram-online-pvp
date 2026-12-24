import Phaser from "phaser";
import { DISP } from "../data/gameData";
import {
  drawBackdrop,
  makeButton,
  makeText,
} from "../textures/proceduralTextures";
import type { OverSceneData } from "../types/combat";

export class OverScene extends Phaser.Scene {
  constructor() {
    super("over");
  }

  create(d?: OverSceneData): void {
    drawBackdrop(this);

    const data: OverSceneData = d ?? {
      win: false,
      score: 0,
      dmg: 0,
      def: 0,
      ko: 0,
      w: 0,
      l: 0,
    };

    makeText(
      this,
      512,
      190,
      data.win ? "VICTORY" : "GAME OVER",
      96,
      data.win ? "#ffe14a" : "#ff6677",
      DISP,
    );
    makeText(
      this,
      512,
      350,
      `Rounds ${data.w} to ${data.l}\nDamage dealt: ${data.dmg}\nDeflects: ${data.def}\nKO wins: ${data.ko}\nScore: ${data.score}`,
      28,
    );
    makeText(this, 512, 505, "Press Enter or tap anywhere for a rematch", 22);

    let ready = false;
    let done = false;
    this.time.delayedCall(600, () => {
      ready = true;
    });

    const go = (k: "fight" | "load") => {
      if (!ready || done) return;
      done = true;
      this.input.keyboard?.removeAllListeners();
      this.scene.start(k);
    };

    const loadBtn = makeButton(
      this,
      512,
      570,
      320,
      52,
      "Change loadout (B)",
      null,
    );
    loadBtn.r.on(
      "pointerdown",
      (
        pointer: Phaser.Input.Pointer,
        _localX: number,
        _localY: number,
        event: Phaser.Types.Input.EventData,
      ) => {
        event.stopPropagation();
        go("load");
      },
    );

    this.input.on(
      "pointerdown",
      (
        _p: Phaser.Input.Pointer,
        currentlyOver: Phaser.GameObjects.GameObject[],
      ) => {
        if (currentlyOver.length === 0) go("fight");
      },
    );

    this.input.keyboard?.on("keydown", (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === "KeyB") go("load");
      else if (e.code === "Enter" || e.code === "Space") go("fight");
    });
  }
}
