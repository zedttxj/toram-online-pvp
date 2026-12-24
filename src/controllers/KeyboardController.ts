import Phaser from "phaser";
import {
  emptyInput,
  type ControllerInput,
  type FighterController,
} from "./Controller";

export class KeyboardController implements FighterController {
  private keys: Record<string, Phaser.Input.Keyboard.Key>;

  constructor(scene: Phaser.Scene) {
    const keyboard = scene.input.keyboard;

    if (!keyboard) {
      throw new Error("Keyboard input is unavailable.");
    }

    this.keys = keyboard.addKeys({
      left: "LEFT",
      right: "RIGHT",
      a: "A",
      d: "D",
      jump: "UP",
      w: "W",
      combo1: "J",
      combo2: "K",
      sub: "L",
      skill: "U",
      special: "I",
      block: "B",
      dodge: "SHIFT",
      comboToggle: "TAB",
    }) as Record<string, Phaser.Input.Keyboard.Key>;
  }

  readInput(): ControllerInput {
    const i = emptyInput();

    i.move =
      Number(this.keys.right.isDown || this.keys.d.isDown) -
      Number(this.keys.left.isDown || this.keys.a.isDown);

    i.jump =
      Phaser.Input.Keyboard.JustDown(this.keys.jump) ||
      Phaser.Input.Keyboard.JustDown(this.keys.w);

    i.combo1 = Phaser.Input.Keyboard.JustDown(this.keys.combo1);
    i.combo2 = Phaser.Input.Keyboard.JustDown(this.keys.combo2);
    i.subWeapon = Phaser.Input.Keyboard.JustDown(this.keys.sub);
    i.skill = Phaser.Input.Keyboard.JustDown(this.keys.skill);
    i.special = Phaser.Input.Keyboard.JustDown(this.keys.special);
    i.block = this.keys.block.isDown;
    i.dodge = Phaser.Input.Keyboard.JustDown(this.keys.dodge);
    i.toggleCombo = Phaser.Input.Keyboard.JustDown(this.keys.comboToggle);

    return i;
  }

  destroy(): void {
    // Keyboard ownership remains with the Phaser Scene.
  }
}
