import Phaser from "phaser";

export class TitleScene extends Phaser.Scene {
  constructor() {
    super("TitleScene");
  }

  create(): void {
    this.add.rectangle(512, 384, 1024, 768, 0x080b16);

    this.add
      .text(512, 205, "ARENA", {
        fontSize: "100px",
        fontStyle: "bold",
        color: "#e8efff",
        stroke: "#30466d",
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    this.add
      .text(512, 300, "FIGHTER", {
        fontSize: "52px",
        fontStyle: "bold",
        color: "#e6bc72",
        letterSpacing: 12,
      })
      .setOrigin(0.5);

    this.add
      .text(512, 400, "A PROCEDURAL COMBAT EXPERIENCE", {
        fontSize: "16px",
        color: "#8fa4c4",
      })
      .setOrigin(0.5);

    const start = this.add
      .text(512, 530, "[ START GAME ]", {
        fontSize: "27px",
        color: "#ffffff",
        backgroundColor: "#263d60",
        padding: { x: 30, y: 18 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    start.on("pointerdown", () => {
      this.scene.start("LoadoutScene");
    });

    this.input.keyboard?.on("keydown-ENTER", () => {
      this.scene.start("LoadoutScene");
    });

    this.add
      .text(512, 680, "PLAYER VS AI  |  KEYBOARD + TOUCH CONTROLS", {
        fontSize: "13px",
        color: "#657b9e",
      })
      .setOrigin(0.5);
  }
}
