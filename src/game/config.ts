import Phaser from "phaser";
import { BootScene } from "../scenes/BootScene";
import { TitleScene } from "../scenes/TitleScene";
import { LoadoutScene } from "../scenes/LoadoutScene";
import { ArenaScene } from "../scenes/ArenaScene";
import { GameOverScene } from "../scenes/GameOverScene";

export const GAME_WIDTH = 1024;
export const GAME_HEIGHT = 768;

export const GAME_CONFIG: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: "game",
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: "#080b16",
  antialias: true,
  pixelArt: false,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
  },
  scene: [BootScene, TitleScene, LoadoutScene, ArenaScene, GameOverScene],
  render: {
    antialias: true,
    roundPixels: false,
  },
};
