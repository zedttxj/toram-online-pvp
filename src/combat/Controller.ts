import type {
  CombatActor,
  ControllerFrame,
  InputAction,
} from "./types";

import Phaser from "phaser";

export interface Controller {
  read(
    actor: CombatActor,
    opponent: CombatActor,
    delta: number,
  ): ControllerFrame;
}

export class HumanController implements Controller {
  private held: ControllerFrame["held"] = {};
  private queued = new Set<InputAction>();
  private keys: Record<string, InputAction | "left" | "right" | "block">;

  constructor(
    private scene: Phaser.Scene,
    mapping?: Record<string, InputAction | "left" | "right" | "block">,
  ) {
    this.keys = mapping ?? {
      KeyJ: "combo1",
      KeyK: "combo2",
      KeyL: "sub",
      KeyU: "skill",
      KeyI: "special",
      ShiftLeft: "dodge",
      ShiftRight: "dodge",
      Tab: "toggleCombo",
      KeyW: "jump",
      ArrowUp: "jump",
      KeyA: "left",
      ArrowLeft: "left",
      KeyD: "right",
      ArrowRight: "right",
      KeyB: "block",
    };

    const keyboard = scene.input.keyboard;

    if (keyboard) {
      keyboard.on("keydown", this.onKeyDown);
      keyboard.on("keyup", this.onKeyUp);
    }

    scene.events.once("shutdown", () => {
      keyboard?.off("keydown", this.onKeyDown);
      keyboard?.off("keyup", this.onKeyUp);
    });
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    const action = this.keys[event.code];
    if (!action) return;

    if (action === "left" || action === "right" || action === "block") {
      this.held[action] = true;
      return;
    }

    if (!event.repeat) {
      this.queued.add(action);
    }
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    const action = this.keys[event.code];

    if (
      action === "left" ||
      action === "right" ||
      action === "block"
    ) {
      this.held[action] = false;
    }
  };

  press(action: InputAction | "left" | "right" | "block"): void {
    if (action === "left" || action === "right" || action === "block") {
      this.held[action] = true;
    } else {
      this.queued.add(action);
    }
  }

  release(action: "left" | "right" | "block"): void {
    this.held[action] = false;
  }

  read(): ControllerFrame {
    const frame: ControllerFrame = {
      held: { ...this.held },
      hit: this.queued,
    };

    this.queued = new Set();
    return frame;
  }

  destroy(): void {
    this.scene.input.keyboard?.off("keydown", this.onKeyDown);
    this.scene.input.keyboard?.off("keyup", this.onKeyUp);
  }
}

export class AIController implements Controller {
  private decisionTimer = 0;

  read(
    actor: CombatActor,
    opponent: CombatActor,
    delta: number,
  ): ControllerFrame {
    this.decisionTimer -= delta;

    const held: ControllerFrame["held"] = {};
    const hit = new Set<InputAction>();

    const distance = Math.abs(opponent.x - actor.x);
    const toward = opponent.x > actor.x ? "right" : "left";
    const away = toward === "right" ? "left" : "right";

    if (this.decisionTimer > 0) {
      return { held, hit };
    }

    this.decisionTimer = 180 + Math.random() * 180;

    if (actor.hp < actor.maxHP * 0.25 && Math.random() < 0.25) {
      hit.add("dodge");
      held[away] = true;
      return { held, hit };
    }

    if (distance > 170) {
      held[toward] = true;
    } else if (distance < 80 && Math.random() < 0.3) {
      hit.add("dodge");
      held[away] = true;
    } else {
      const choice = Math.random();

      if (choice < 0.35) hit.add("combo1");
      else if (choice < 0.65) hit.add("combo2");
      else if (choice < 0.8) hit.add("sub");
      else if (choice < 0.9) hit.add("skill");
      else hit.add("special");
    }

    if (Math.random() < 0.08) {
      hit.add("jump");
    }

    if (distance < 200 && Math.random() < 0.12) {
      held.block = true;
    }

    return { held, hit };
  }
}
