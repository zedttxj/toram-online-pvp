import Phaser from "phaser";
import type { Fighter } from "../combat/Fighter";

import { createButton, createText } from "../visuals/effects";
import type { HumanController } from "../combat/Controller";

/**
 * Arena heads-up display (HUD) for both fighters and match telemetry.
 *
 * Responsibilities:
 * - Renders HP, delayed "ghost" HP, optional shield, posture/guard, and MP bars
 *   via a single `Phaser.GameObjects.Graphics` layer (mirrored for Fighter 2).
 * - Displays fighter class/sub-weapon labels and a shared match scoreboard.
 * - Spawns on-screen touch/mouse buttons wired to `HumanController`.
 *
 * Note: This module owns its own `Graphics` and `Text` objects, so callers must
 * invoke `destroy()` on scene shutdown to avoid leaks.
 */
export class HUD {
  private graphics: Phaser.GameObjects.Graphics;
  private labels: Phaser.GameObjects.Text[] = [];
  private scoreboard!: Phaser.GameObjects.Text;

  /**
   * @param scene - Active Phaser scene where HUD objects are created.
   * @param fighters - Expected as `[player, rival]`; index `1` mirrors bars to the right edge.
   * @param human - Input controller that receives press/release events from touch buttons.
   */
  constructor(
    private scene: Phaser.Scene,
    private fighters: Fighter[],
    private human: HumanController,
  ) {
    // Depth 20+ keeps bars, labels, and scoreboard above arena entities and VFX.
    this.graphics = scene.add.graphics().setDepth(20);

    this.createLabels();
    this.scoreboard = createText(
      this.scene,
      512,
      18,
      "",
      14,
      "#ffd9a8",
    ).setDepth(22);
    this.createTouchControls();
  }

  /** Creates top-corner nameplates showing each fighter's class and sub-weapon. */
  private createLabels(): void {
    for (let i = 0; i < this.fighters.length; i++) {
      const actor = this.fighters[i];

      this.labels.push(
        createText(
          this.scene,
          i === 0 ? 220 : 804,
          18,
          `${actor.name}: ${actor.classId} + ${actor.subWeapon}`,
          17,
        ).setDepth(21),
      );
    }
  }

  /**
   * Builds clickable/tappable bottom-row buttons for mouse and touch play.
   * Held actions (`left`, `right`, `block`) explicitly release on `pointerup`/`pointerout`
   * so a pointer dragged off a button does not get stuck down.
   */
  private createTouchControls(): void {
    // Tuples: [buttonLabel, controlAction, centerX, centerY] on the 1024x768 canvas.
    const definitions = [
      ["◀", "left", 65, 710],
      ["▶", "right", 145, 710],
      ["JUMP", "jump", 235, 710],
      ["J COMBO", "combo1", 350, 710],
      ["K COMBO", "combo2", 470, 710],
      ["L SUB", "sub", 580, 710],
      ["U SKILL", "skill", 690, 710],
      ["I SPECIAL", "special", 800, 710],
      ["DODGE", "dodge", 900, 710],
      ["BLOCK", "block", 950, 620],
    ] as const;

    for (const [label, action, x, y] of definitions) {
      const button = createButton(
        this.scene,
        x,
        y,
        78,
        48,
        label,
        () => {
          this.human.press(action);
        },
        13,
      );

      // `createButton` returns a Container whose first child is the interactive rectangle.
      const background = button.list[0] as Phaser.GameObjects.Rectangle;

      if (action === "left" || action === "right" || action === "block") {
        background.on("pointerup", () => {
          this.human.release(action);
        });

        background.on("pointerout", () => {
          this.human.release(action);
        });
      }
    }

    // Separate toggle for auto-combo chaining; sits slightly above the right cluster.
    createButton(
      this.scene,
      916,
      645,
      120,
      40,
      "TAB AUTO",
      () => this.human.press("toggleCombo"),
      13,
    );
  }

  /**
   * Draws a framed meter bar with a dark backing plate.
   * When `reverse` is true, the bar anchors to the right edge and drains inward.
   */
  private drawBar(
    x: number,
    y: number,
    width: number,
    height: number,
    value: number,
    color: number,
    reverse = false,
  ): void {
    const graphics = this.graphics;

    // Backing frame prevents low/empty bars from blending into the arena backdrop.
    graphics.fillStyle(0x05060f, 0.9);
    graphics.fillRect(x - 2, y - 2, width + 4, height + 4);

    graphics.fillStyle(color);

    graphics.fillRect(
      reverse ? x + width * (1 - value) : x,
      y,
      width * value,
      height,
    );
  }

  /**
   * Redraws all fighter bars, labels, and the match scoreboard for the current frame.
   * Called every render tick after fighter state has been updated.
   */
  update(damage: number, deflects: number, blocks: number): void {
    this.graphics.clear();

    this.fighters.forEach((actor, index) => {
      const reverse = index === 1;
      const x = reverse ? 604 : 20;

      // White "ghost" HP trails behind current HP to telegraph recent damage.
      this.drawBar(
        reverse ? 604 : 20,
        40,
        400,
        22,
        actor.ghostHP / actor.maxHP,
        0xffffff,
        reverse,
      );

      // Primary HP bar (green for player, crimson for rival).
      this.drawBar(
        x,
        40,
        400,
        22,
        actor.hp / actor.maxHP,
        index === 0 ? 0x39e07a : 0xff4d6d,
        reverse,
      );

      // Optional barrier/shield bar only renders when the fighter has a shield pool.
      if (actor.maxShieldHP > 0) {
        this.drawBar(
          reverse ? 754 : 20,
          68,
          250,
          7,
          actor.shieldHP / actor.maxShieldHP,
          0x91aaff,
          reverse,
        );
      }

      // Posture/guard meter shifts toward hot orange-red above 70 (near guard break).
      this.drawBar(
        reverse ? 684 : 20,
        82,
        320,
        7,
        actor.posture / 100,
        actor.posture > 70 ? 0xff5533 : 0xffb02e,
        reverse,
      );

      // MP bar scaled by each fighter's own `maxMP` (supports per-class pools).
      this.drawBar(
        reverse ? 784 : 20,
        96,
        220,
        8,
        actor.mp / actor.maxMP,
        0x3fa9ff,
        reverse,
      );

      this.labels[index].setText(
        `${actor.name}: ${actor.classId} + ${actor.subWeapon}`,
      );
    });

    this.scoreboard.setText(
      `DAMAGE ${Math.round(damage)}  DEFLECTS ${deflects}  BLOCKS ${blocks}`,
    );
  }

  /** Destroys HUD graphics and text nodes; does not destroy touch button containers yet. */
  destroy(): void {
    this.graphics.destroy();
    this.scoreboard.destroy();
    this.labels.forEach((label) => label.destroy());
  }
}
