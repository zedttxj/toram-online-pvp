import Phaser from "phaser";
import { CLASSES, CLASS_IDS } from "../data/classes";

export function generateTextures(
  scene: Phaser.Scene,
): void {
  const graphics = scene.make.graphics({
    x: 0,
    y: 0,
    add: false,
  });

  for (const id of CLASS_IDS) {
    const definition = CLASSES[id];

    graphics.clear();

    // Character silhouette.
    graphics.fillStyle(0x171a33);
    graphics.fillRect(14, 70, 12, 40);
    graphics.fillRect(34, 70, 12, 40);

    graphics.fillStyle(definition.color);
    graphics.fillRoundedRect(10, 30, 40, 48, 8);

    graphics.fillStyle(0xffffff);
    graphics.fillRect(10, 62, 40, 7);

    graphics.fillStyle(0xf1c49b);
    graphics.fillCircle(30, 19, 16);

    graphics.fillStyle(definition.color);
    graphics.fillTriangle(
      12, 16,
      22, 0,
      48, 14,
    );

    graphics.fillStyle(0x111111);
    graphics.fillRect(34, 17, 7, 4);

    graphics.generateTexture(`fighter-${id}`, 60, 110);

    // Weapon silhouette.
    graphics.clear();
    graphics.fillStyle(0x5a3a28);
    graphics.fillRect(0, 17, 22, 6);

    graphics.fillStyle(0xe8f4ff);

    const lengths: Record<string, number> = {
      katana: 72,
      sword: 60,
      twoHandSword: 90,
      halberd: 96,
      mage: 70,
      marksman: 60,
    };

    const thickness: Record<string, number> = {
      katana: 5,
      sword: 9,
      twoHandSword: 20,
      halberd: 5,
      mage: 5,
      marksman: 3,
    };

    graphics.fillRect(
      20,
      20 - thickness[id] / 2,
      lengths[id],
      thickness[id],
    );

    graphics.generateTexture(
      `weapon-${id}`,
      130,
      40,
    );
  }

  graphics.clear();
  graphics.fillStyle(0xffffff);
  graphics.fillRect(0, 5, 36, 3);
  graphics.fillTriangle(34, 0, 48, 6, 34, 12);
  graphics.generateTexture("projectile-arrow", 48, 12);

  graphics.clear();
  graphics.fillStyle(0xffffff, 0.35);
  graphics.fillCircle(18, 18, 18);
  graphics.fillStyle(0xffffff);
  graphics.fillCircle(18, 18, 10);
  graphics.generateTexture("projectile-orb", 36, 36);

  graphics.clear();
  graphics.fillStyle(0xffffff);
  graphics.fillRect(0, 0, 8, 8);
  graphics.generateTexture("particle-dot", 8, 8);

  graphics.clear();
  graphics.lineStyle(10, 0xffffff, 0.85);
  graphics.beginPath();
  graphics.arc(90, 60, 65, -1.35, 1.35);
  graphics.strokePath();
  graphics.generateTexture("slash-arc", 180, 120);

  graphics.destroy();
}
