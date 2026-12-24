import Phaser from "phaser";
import { createButton, createText } from "../visuals/effects";

export function addModal(
  scene: Phaser.Scene,
  title: string,
  description: string,
  close: () => void,
): Phaser.GameObjects.Container {
  const background = scene.add.rectangle(
    512,
    384,
    760,
    600,
    0x090b24,
    0.98,
  );

  background.setStrokeStyle(3, 0x8d9bff);

  const heading = createText(
    scene,
    512,
    115,
    title,
    36,
    "#ffffff",
    "Impact",
  );

  const body = createText(
    scene,
    512,
    300,
    description,
    18,
    "#dfe3ff",
  );

  body.setWordWrapWidth(660);

  const closeButton = createButton(
    scene,
    512,
    630,
    180,
    48,
    "Close",
    close,
  );

  return scene.add.container(
    0,
    0,
    [background, heading, body, closeButton],
  ).setDepth(100);
}

export function addCycleButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  callback: (direction: number) => void,
): void {
  createButton(
    scene,
    x - 110,
    y,
    44,
    40,
    "<",
    () => callback(-1),
  );

  createButton(
    scene,
    x + 110,
    y,
    44,
    40,
    ">",
    () => callback(1),
  );

  createText(
    scene,
    x,
    y,
    label,
    18,
  );
}
