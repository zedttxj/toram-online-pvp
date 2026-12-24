import Phaser from "phaser";

export const GAME_WIDTH = 1024;
export const GAME_HEIGHT = 768;

export const FLOOR_Y = 620;
export const WORLD_LEFT = 40;
export const WORLD_RIGHT = 984;

export const FIXED_STEP = 1000 / 60;

export const GAME_CONFIG: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: "g",
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: "#0d1030",
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  input: {
    activePointers: 4,
  },
  scene: [],
};
