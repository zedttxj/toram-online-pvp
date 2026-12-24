import Phaser from "phaser";
import { SKILLS, CLASS_SKILLS } from "../data/skills";
import type { FighterClass } from "../data/types";

export class AvailableSkillsModal {
  private overlay?: Phaser.GameObjects.Container;

  constructor(private readonly scene: Phaser.Scene) {}

  open(fighterClass: FighterClass, poisonEnabled: boolean): void {
    this.close();

    const objects: Phaser.GameObjects.GameObject[] = [];

    const background = this.scene.add
      .rectangle(512, 384, 850, 650, 0x080d19, 0.98)
      .setStrokeStyle(2, 0x607da5);

    objects.push(background);

    objects.push(
      this.scene.add
        .text(512, 85, "AVAILABLE SKILLS", {
          fontSize: "30px",
          color: "#ffffff",
          fontStyle: "bold",
        })
        .setOrigin(0.5),
    );

    const skillIds = CLASS_SKILLS[fighterClass];

    let y = 145;

    for (const id of skillIds) {
      const skill = SKILLS[id];
      if (!skill) continue;

      objects.push(
        this.scene.add.text(120, y, `${skill.name}  |  MP ${skill.mpCost}`, {
          fontSize: "17px",
          color: "#e6c879",
          fontStyle: "bold",
        }),
      );

      objects.push(
        this.scene.add.text(120, y + 25, skill.description, {
          fontSize: "13px",
          color: "#b8c8df",
          wordWrap: { width: 760 },
        }),
      );

      objects.push(
        this.scene.add.text(
          120,
          y + 46,
          `Startup: ${skill.startup}s | Active: ${skill.active}s | ` +
            `Recovery: ${skill.recovery}s | Damage: ${skill.damage}`,
          {
            fontSize: "12px",
            color: "#8fa6c5",
          },
        ),
      );

      if (skill.deflectWindow) {
        objects.push(
          this.scene.add.text(
            120,
            y + 65,
            `DEFLECT WINDOW: ${skill.deflectWindow}s`,
            {
              fontSize: "12px",
              color: "#80e7ac",
            },
          ),
        );
      }

      y += skill.deflectWindow ? 100 : 85;
    }

    const synergyText = [
      "CLASS SYNERGIES",
      "Sword + Sword sub-weapon: Dual Sword mode.",
      "Sword + Arrows: Poison Death Reception applies damage over time.",
      "Katana Zante: approximately 0.5-second skill-scoped deflect window.",
      "Katana Triple Thrust: teleports behind the opponent with recovery.",
      poisonEnabled
        ? "POISON SYNERGY ACTIVE"
        : "Poison synergy requires Sword + Arrows.",
    ].join("\n");

    objects.push(
      this.scene.add.text(120, 580, synergyText, {
        fontSize: "12px",
        color: poisonEnabled ? "#80e7ac" : "#b8c8df",
        lineSpacing: 5,
      }),
    );

    const close = this.scene.add
      .text(512, 680, "[ CLOSE ]", {
        fontSize: "19px",
        color: "#ffffff",
        backgroundColor: "#315a79",
        padding: { x: 20, y: 10 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    close.on("pointerdown", () => this.close());

    objects.push(close);

    this.overlay = this.scene.add.container(0, 0, objects);
    this.overlay.setDepth(200);
  }

  close(): void {
    this.overlay?.destroy(true);
    this.overlay = undefined;
  }
}
