import type { Fighter } from "../entities/Fighter";
import {
  emptyInput,
  type ControllerInput,
  type FighterController,
} from "./Controller";

export class AIController implements FighterController {
  private attackTimer = 0;
  private skillTimer = 0;
  private dodgeTimer = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly self: Fighter,
    private readonly opponent: Fighter,
  ) {}

  readInput(): ControllerInput {
    const input = emptyInput();
    const delta = this.scene.game.loop.delta / 1000;

    this.attackTimer -= delta;
    this.skillTimer -= delta;
    this.dodgeTimer -= delta;

    const distance = Math.abs(this.opponent.x - this.self.x);

    const direction = Math.sign(this.opponent.x - this.self.x);

    if (distance > 115) {
      input.move = direction;
    }

    if (distance < 130 && this.attackTimer <= 0) {
      input.combo1 = true;
      this.attackTimer = 0.85;
    }

    if (distance < 240 && this.skillTimer <= 0) {
      input.skill = true;
      this.skillTimer = 3;
    }

    if (distance < 115 && this.dodgeTimer <= 0 && this.opponent.isAttacking) {
      input.dodge = true;
      this.dodgeTimer = 2.5;
    }

    if (
      distance < 125 &&
      this.opponent.isAttacking &&
      this.self.config.blockEnabled
    ) {
      input.block = true;
    }

    return input;
  }
}
