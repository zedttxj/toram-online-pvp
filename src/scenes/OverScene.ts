import Phaser from "phaser";
import { DISP } from "../data/gameData";
import {
  drawBackdrop,
  makeButton,
  makeText,
} from "../textures/proceduralTextures";
import type { OverSceneData } from "../types/combat";

/**
 * Post-match summary and rematch screen.
 *
 * Responsibilities:
 * - Displays match outcome (`VICTORY` / `GAME OVER`), round score, combat stats,
 *   and total score from `OverSceneData`.
 * - Enforces a brief input arming delay so buttons pressed at the exact K.O. frame
 *   do not accidentally dismiss the screen.
 * - Routes to either a rematch (`"fight"`) or loadout editor (`"load"`).
 */
export class OverScene extends Phaser.Scene {
  constructor() {
    // Scene key referenced by `FightScene.endRound()` via `scene.start("over", data)`.
    super("over");
  }

  create(d?: OverSceneData): void {
    // Assumes a 1024x768 virtual canvas (`512` is horizontal center).
    drawBackdrop(this);

    // Defensive fallback in case the scene is launched directly without match data.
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

    // `ready` blocks accidental skips during the first 600ms; `done` prevents double transitions.
    let ready = false;
    let done = false;
    this.time.delayedCall(600, () => {
      ready = true;
    });

    const go = (k: "fight" | "load") => {
      if (!ready || done) return;
      done = true;
      // Remove scene-level keyboard listeners before leaving to avoid duplicate bindings on re-entry.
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
        _pointer: Phaser.Input.Pointer,
        _localX: number,
        _localY: number,
        event: Phaser.Types.Input.EventData,
      ) => {
        // Stop propagation so the scene-wide tap-for-rematch handler does not also fire.
        event.stopPropagation();
        go("load");
      },
    );

    // Tap empty backdrop to rematch; ignore clicks already over an interactive object.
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
      if (e.repeat) return; // Ignore auto-repeat from holding a combat key during K.O.
      if (e.code === "KeyB") go("load");
      else if (e.code === "Enter" || e.code === "Space") go("fight");
    });
  }
}
