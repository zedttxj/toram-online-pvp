import Phaser from "phaser";

export class GraphicsFactory {
  static create(scene: Phaser.Scene): void {
    this.fighter(scene, "fighter-player", 0x55a7ed);
    this.fighter(scene, "fighter-ai", 0xe94d68);
    this.background(scene);
    this.particle(scene);
  }

  private static fighter(
    scene: Phaser.Scene,
    key: string,
    color: number,
  ): void {
    if (scene.textures.exists(key)) return;

    const graphics = scene.make.graphics({ x: 0, y: 0 });

    graphics.fillStyle(color, 1);
    graphics.fillCircle(32, 32, 25);

    graphics.fillStyle(0xf0d3b6, 1);
    graphics.fillCircle(32, 4, 13);

    graphics.lineStyle(3, 0xffffff, 1);
    graphics.strokeCircle(32, 32, 25);

    graphics.generateTexture(key, 64, 64);
    graphics.destroy();
  }

  private static background(scene: Phaser.Scene): void {
    if (scene.textures.exists("arena-background")) return;

    const graphics = scene.make.graphics({ x: 0, y: 0 });

    graphics.fillStyle(0x101a30, 1);
    graphics.fillRect(0, 0, 1024, 768);

    graphics.fillStyle(0x1a2943, 1);
    graphics.fillRect(0, 540, 1024, 228);

    graphics.lineStyle(1, 0x385174, 0.35);

    for (let x = 0; x <= 1024; x += 48) {
      graphics.lineBetween(x, 540, x, 768);
    }

    for (let y = 540; y <= 768; y += 32) {
      graphics.lineBetween(0, y, 1024, y);
    }

    graphics.generateTexture("arena-background", 1024, 768);
    graphics.destroy();
  }

  private static particle(scene: Phaser.Scene): void {
    if (scene.textures.exists("particle")) return;

    const graphics = scene.make.graphics({ x: 0, y: 0 });

    graphics.fillStyle(0xffffff, 1);
    graphics.fillCircle(8, 8, 8);

    graphics.generateTexture("particle", 16, 16);
    graphics.destroy();
  }
}
