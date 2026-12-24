import Phaser from "phaser";
import { CLASSES } from "../data/classes";
import { SUB_WEAPONS, isCompatible, getWeaponMode } from "../data/weapons";
import { GameState } from "../game/GameState";
import { SKILLS } from "../data/skills";
import { AvailableSkillsModal } from "../ui/AvailableSkillsModal";
import { ComboManager } from "../ui/ComboManager";
import type { FighterClass, SubWeapon } from "../data/types";
import type { ComboSlot } from "../data/combos";

export class LoadoutScene extends Phaser.Scene {
  private classIndex = 0;
  private weaponIndex = 0;

  private classes = Object.keys(CLASSES) as FighterClass[];
  private weapons = Object.keys(SUB_WEAPONS) as SubWeapon[];

  private classLabel!: Phaser.GameObjects.Text;
  private weaponLabel!: Phaser.GameObjects.Text;
  private modeLabel!: Phaser.GameObjects.Text;
  private description!: Phaser.GameObjects.Text;

  private combos: [ComboSlot, ComboSlot] =
    GameState.createDefaultLoadout().combos;

  private skillsModal!: AvailableSkillsModal;
  private comboManager!: ComboManager;

  constructor() {
    super("LoadoutScene");
  }

  create(): void {
    this.add.rectangle(512, 384, 1024, 768, 0x0b1221);

    this.add
      .text(512, 55, "PRE-MATCH LOADOUT", {
        fontSize: "38px",
        color: "#ffffff",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.skillsModal = new AvailableSkillsModal(this);

    this.events.on(
      "loadout:combos-updated",
      (value: [ComboSlot, ComboSlot]) => {
        this.combos = value;
      },
    );

    this.drawLoadout();
    this.drawControls();

    this.input.keyboard?.on("keydown-ENTER", () => this.startMatch());
  }

  private drawLoadout(): void {
    this.classLabel = this.add
      .text(512, 180, "", {
        fontSize: "28px",
        color: "#ffffff",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.weaponLabel = this.add
      .text(512, 330, "", { fontSize: "26px", color: "#e6c879" })
      .setOrigin(0.5);

    this.modeLabel = this.add
      .text(512, 385, "", { fontSize: "19px", color: "#77d9b1" })
      .setOrigin(0.5);

    this.description = this.add
      .text(512, 430, "", {
        fontSize: "15px",
        color: "#aabbd5",
        align: "center",
        wordWrap: { width: 650 },
      })
      .setOrigin(0.5);

    this.refresh();
  }

  private drawControls(): void {
    this.button("CLASS  ◀", 280, 180, () => {
      this.classIndex =
        (this.classIndex - 1 + this.classes.length) % this.classes.length;
      this.refresh();
    });

    this.button("CLASS  ▶", 744, 180, () => {
      this.classIndex = (this.classIndex + 1) % this.classes.length;
      this.refresh();
    });

    this.button("SUB-WEAPON  ◀", 280, 330, () => {
      this.weaponIndex =
        (this.weaponIndex - 1 + this.weapons.length) % this.weapons.length;
      this.refresh();
    });

    this.button("SUB-WEAPON  ▶", 744, 330, () => {
      this.weaponIndex = (this.weaponIndex + 1) % this.weapons.length;
      this.refresh();
    });

    this.button("AVAILABLE SKILLS", 330, 540, () => {
      const fighterClass = this.classes[this.classIndex];
      const poison =
        fighterClass === "Sword" && this.weapons[this.weaponIndex] === "Arrows";

      this.skillsModal.open(fighterClass, poison);
    });

    this.button("COMBO MANAGER", 694, 540, () => {
      this.comboManager = new ComboManager(
        this,
        this.combos,
        this.classes[this.classIndex],
      );

      this.comboManager.open();
    });

    this.button("START MATCH", 512, 640, () => this.startMatch(), true);

    this.button("BACK", 512, 715, () => {
      this.scene.start("TitleScene");
    });
  }

  private button(
    label: string,
    x: number,
    y: number,
    callback: () => void,
    primary = false,
  ): void {
    const text = this.add
      .text(x, y, `[ ${label} ]`, {
        fontSize: primary ? "24px" : "16px",
        fontStyle: "bold",
        color: primary ? "#ffffff" : "#b7c8e3",
        backgroundColor: primary ? "#315a79" : "#192941",
        padding: { x: 13, y: 11 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    text.on("pointerdown", callback);
    text.on("pointerover", () => text.setAlpha(0.7));
    text.on("pointerout", () => text.setAlpha(1));
  }

  private refresh(): void {
    const fighterClass = this.classes[this.classIndex];
    const subWeapon = this.weapons[this.weaponIndex];

    this.classLabel.setText(`CLASS: ${fighterClass}`);

    this.weaponLabel.setText(`SUB-WEAPON: ${subWeapon}`);

    this.modeLabel.setText(getWeaponMode(fighterClass, subWeapon));

    const compatible = isCompatible(fighterClass, subWeapon);

    this.description.setText(
      compatible
        ? `${SUB_WEAPONS[subWeapon].description}\n` +
            `HP: ${CLASSES[fighterClass].maxHP} | ` +
            `MP: ${CLASSES[fighterClass].maxMP} | ` +
            `Damage: ${CLASSES[fighterClass].attackDamage}`
        : "INVALID: Only the Sword class can equip the Sword sub-weapon.",
    );

    this.modeLabel.setColor(compatible ? "#77d9b1" : "#ff7070");
  }

  private startMatch(): void {
    const fighterClass = this.classes[this.classIndex];
    const subWeapon = this.weapons[this.weaponIndex];

    if (!isCompatible(fighterClass, subWeapon)) {
      this.description.setText(
        "Loadout rejected. Select a compatible class and sub-weapon.",
      );
      return;
    }

    if (this.combos.some((combo) => combo.skills.length > 3)) {
      return;
    }

    GameState.loadout = {
      fighterClass,
      subWeapon,
      combos: structuredClone(this.combos),
      autoChain: true,
    };

    this.scene.start("ArenaScene");
  }
}
