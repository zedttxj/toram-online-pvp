import Phaser from "phaser";
import { createButton, createText } from "../visuals/effects";

/**
 * Creates a centered overlay modal container (title, wrapped body text, and a Close button).
 *
 * Assumptions:
 * - Coordinates assume the game's 1024x768 canvas (`512, 384` is screen center).
 * - Depth `100` places the dialog above HUD elements and arena effects.
 * - Because children are grouped into a `Container` at `(0, 0)`, callers can hide
 *   or destroy the entire dialog in one call (`modal.destroy()`).
 *
 * @param scene - Active Phaser scene that will own the display objects.
 * @param title - Heading text shown near the top of the panel.
 * @param description - Multi-line body copy; wrapped automatically to 660px.
 * @param close - Callback invoked when the user clicks "Close" (typically destroys or hides the modal).
 */
export function addModal(
  scene: Phaser.Scene,
  title: string,
  description: string,
  close: () => void,
): Phaser.GameObjects.Container {
  // Dark, nearly opaque backdrop panel so underlying menus/combat stay readable.
  const background = scene.add.rectangle(512, 384, 760, 600, 0x090b24, 0.98);

  background.setStrokeStyle(3, 0x8d9bff);

  const heading = createText(scene, 512, 115, title, 36, "#ffffff", "Impact");

  const body = createText(scene, 512, 300, description, 18, "#dfe3ff");

  // Constrain long help/lore text inside the 760px-wide modal frame.
  body.setWordWrapWidth(660);

  const closeButton = createButton(scene, 512, 630, 180, 48, "Close", close);

  return scene.add
    .container(0, 0, [background, heading, body, closeButton])
    .setDepth(100);
}

/**
 * Renders a horizontal cycle control (`<` label `>`) for stepping through options
 * such as classes, sub-weapons, or combo slots.
 *
 * Note: Unlike `addModal`, this helper adds standalone objects directly to the
 * scene rather than returning a container to manage lifetime.
 *
 * @param scene - Active Phaser scene that will own the buttons and label.
 * @param x - Horizontal center of the label.
 * @param y - Vertical center of the row.
 * @param label - Current value or option name displayed between the arrows.
 * @param callback - Invoked with `-1` for previous (`<`) or `1` for next (`>`).
 */
export function addCycleButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  callback: (direction: number) => void,
): void {
  createButton(scene, x - 110, y, 44, 40, "<", () => callback(-1));

  createButton(scene, x + 110, y, 44, 40, ">", () => callback(1));

  createText(scene, x, y, label, 18);
}
