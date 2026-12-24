import Phaser from "phaser";
import { DISP } from "../data/gameData";
import { drawBackdrop, makeText } from "../textures/proceduralTextures";

export class TitleScene extends Phaser.Scene {
  constructor() {
    super("title");
  }

  create(): void {
    drawBackdrop(this);
    makeText(this, 512, 250, "SPIRIT CLASH ARENA", 92, "#fff", DISP);
    makeText(
      this,
      512,
      345,
      "Tag your combos. Deflect. Vanish through the blade.",
      24,
      "#ffd9a8",
    );
    makeText(this, 512, 480, "Press any key or tap to choose your loadout", 26);

    let done = false;
    const go = () => {
      if (!done) {
        done = true;
        this.scene.start("load");
      }
    };
    this.input.keyboard?.on("keydown", go);
    this.input.on("pointerdown", go);
  }
}
