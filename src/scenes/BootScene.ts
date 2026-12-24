import Phaser from "phaser";
import { createProceduralTextures } from "../textures/proceduralTextures";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("boot");
  }

  create(): void {
    createProceduralTextures(this);
    this.scene.start("title");
  }
}
