import Phaser from "phaser";

import { GAME_CONFIG } from "./config";

import { BootScene } from "./scenes/BootScene";
import { TitleScene } from "./scenes/TitleScene";
import { LoadoutScene } from "./scenes/LoadoutScene";
import { FightScene } from "./scenes/FightScene";
import { GameOverScene } from "./scenes/GameOverScene";

const game = new Phaser.Game({
  ...GAME_CONFIG,

  scene: [BootScene, TitleScene, LoadoutScene, FightScene, GameOverScene],
});

export default game;
