import Phaser from "phaser";
import { createProceduralTextures } from "../textures/proceduralTextures";

/**
 * Startup bootstrap scene (`"boot"`).
 *
 * Responsibilities:
 * - Bakes all procedural fighter bodies, weapons, projectiles, and VFX textures
 *   once into Phaser's texture cache before any gameplay or menu scene renders.
 * - Immediately hands off control to `TitleScene` (`"title"`).
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    // Scene key used as the first entry in Phaser's `scene` config.
    super("boot");
  }

  create(): void {
    // Populate the texture manager upfront so `TitleScene`, `LoadoutScene`, and
    // `FightScene` can safely assume keys like `b0`..`b5`, `w0`..`w5`, and `arc` exist.
    createProceduralTextures(this);
    this.scene.start("title");
  }
}
