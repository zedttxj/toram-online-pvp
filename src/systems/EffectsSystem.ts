import Phaser from "phaser";

export class EffectsSystem {
  constructor(private readonly scene: Phaser.Scene) {}

  tag(x: number, y: number, message: string): void {
    const text = this.scene.add
      .text(x, y, message, {
        fontFamily: "Arial",
        fontSize: "18px",
        fontStyle: "bold",
        color: "#ffffff",
        stroke: "#101522",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(100);

    this.scene.tweens.add({
      targets: text,
      y: y - 65,
      alpha: 0,
      duration: 850,
      ease: "Cubic.easeOut",
      onComplete: () => text.destroy(),
    });
  }

  slash(x: number, y: number, facing: number, strong = false): void {
    const graphics = this.scene.add.graphics();

    graphics.lineStyle(strong ? 12 : 6, strong ? 0xffe5a1 : 0x9cecff, 0.9);

    graphics.beginPath();
    graphics.arc(
      x + facing * 20,
      y,
      strong ? 85 : 55,
      facing > 0 ? -1.2 : Math.PI - 1.2,
      facing > 0 ? 0.8 : Math.PI + 0.8,
      false,
    );
    graphics.strokePath();

    this.scene.tweens.add({
      targets: graphics,
      alpha: 0,
      duration: 180,
      onComplete: () => graphics.destroy(),
    });
  }

  hitstop(frames = 4): void {
    const duration = (Math.max(3, Math.min(6, frames)) * 1000) / 60;

    this.scene.time.timeScale = 0.12;

    this.scene.time.delayedCall(duration, () => {
      this.scene.time.timeScale = 1;
    });
  }

  smite(x: number, y: number): void {
    const flash = this.scene.add
      .rectangle(512, 384, 1024, 768, 0xffffff, 0.3)
      .setDepth(200);

    this.scene.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 200,
      onComplete: () => flash.destroy(),
    });

    this.scene.cameras.main.shake(120, 0.006);
    this.tag(x, y, "SMITE!");
  }
}
