import Phaser from "phaser";

import type {
  AttackInstance,
  CombatActor,
} from "../combat/types";

export function createBackdrop(
  scene: Phaser.Scene,
): void {
  const graphics = scene.add.graphics();

  graphics.fillGradientStyle(
    0x0d1030,
    0x0d1030,
    0x46204f,
    0x46204f,
    1,
  );

  graphics.fillRect(0, 0, 1024, 768);

  graphics.fillStyle(0xff6a3d);
  graphics.fillCircle(800, 230, 105);

  graphics.fillStyle(0x151638);

  for (let i = 0; i < 14; i++) {
    const height = 90 + ((i * 67) % 190);

    graphics.fillRect(
      i * 76,
      620 - height,
      64,
      height,
    );

    graphics.fillTriangle(
      i * 76 - 8,
      620 - height,
      i * 76 + 32,
      590 - height,
      i * 76 + 72,
      620 - height,
    );
  }

  graphics.fillStyle(0x090a1c);
  graphics.fillRect(0, 620, 1024, 148);

  graphics.fillStyle(0x6f7cff);
  graphics.fillRect(0, 620, 1024, 3);

  graphics.setDepth(-10);
}

export function createText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  value: string,
  size = 20,
  color = "#ffffff",
  font = "Trebuchet MS",
): Phaser.GameObjects.Text {
  return scene.add.text(x, y, value, {
    fontFamily: font,
    fontSize: `${size}px`,
    color,
    stroke: "#080a20",
    strokeThickness: Math.ceil(size / 8),
    align: "center",
  }).setOrigin(0.5);
}

export function createButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  label: string,
  callback: () => void,
  size = 20,
): Phaser.GameObjects.Container {
  const background = scene.add.rectangle(
    0,
    0,
    width,
    height,
    0x232a66,
    0.92,
  );

  background.setStrokeStyle(2, 0x8d9bff);
  background.setInteractive({ useHandCursor: true });

  const text = createText(
    scene,
    0,
    0,
    label,
    size,
  );

  const container = scene.add.container(
    x,
    y,
    [background, text],
  );

  background.on("pointerdown", callback);

  return container;
}

export function showFloatingText(
  scene: Phaser.Scene,
  actor: CombatActor,
  value: string,
  color: string,
): void {
  const text = createText(
    scene,
    actor.x,
    actor.y - 130,
    value,
    24,
    color,
    "Impact",
  );

  text.setDepth(30);

  scene.tweens.add({
    targets: text,
    y: text.y - 40,
    alpha: 0,
    duration: 800,
    onComplete: () => text.destroy(),
  });
}

export function createSlashSmear(
  scene: Phaser.Scene,
  actor: CombatActor,
  attack: AttackInstance,
): void {
  const color =
    attack.tag === "smite"
      ? 0xffdd33
      : 0xffffff;

  const smear = scene.add.image(
    actor.x + 10 * actor.facing,
    actor.y - 58,
    "slash-arc",
  );

  smear.setOrigin(actor.facing > 0 ? 0.3 : 0.7, 0.5);
  smear.setFlipX(actor.facing < 0);
  smear.setDepth(8);

  smear.setTint(color);
  smear.setScale(
    attack.skill.range / 140,
    attack.tag === "smite" ? 1.5 : 1,
  );

  scene.tweens.add({
    targets: smear,
    alpha: 0,
    scaleX: smear.scaleX * 1.25,
    scaleY: smear.scaleY * 0.5,
    duration: 190,
    onComplete: () => smear.destroy(),
  });
}

export function createParticles(
  scene: Phaser.Scene,
  x: number,
  y: number,
  color: number,
  count: number,
): void {
  for (let i = 0; i < count; i++) {
    const particle = scene.add.image(
      x,
      y,
      "particle-dot",
    );

    particle.setTint(color);

    scene.tweens.add({
      targets: particle,
      x: x + (Math.random() - 0.5) * 140,
      y: y + (Math.random() - 0.5) * 120,
      alpha: 0,
      scale: 0.2,
      duration: 260,
      onComplete: () => particle.destroy(),
    });
  }
}

export function createProjectile(
  scene: Phaser.Scene,
  x: number,
  y: number,
  texture: string,
  direction: number,
  speed: number,
): Phaser.GameObjects.Image {
  const projectile = scene.add.image(x, y, texture);

  projectile.setFlipX(direction < 0);
  projectile.setDepth(9);

  projectile.setData("vx", direction * speed);
  projectile.setData("life", 90);

  return projectile;
}
