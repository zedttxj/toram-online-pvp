import * as Phaser from 'phaser';
import { loadSkillIcons } from '../ui/skillIcon';
import { createTextures } from '../textures/proceduralTextures';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }
  preload(): void {
    loadSkillIcons(this);
  }
  create(): void {
    createTextures(this);
    this.scene.start('Title');
  }
}
