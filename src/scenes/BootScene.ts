import * as Phaser from 'phaser';
import { createTextures } from '../textures/proceduralTextures';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }
  create(): void {
    createTextures(this);
    this.scene.start('Title');
  }
}
