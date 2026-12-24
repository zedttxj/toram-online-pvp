import Phaser from "phaser";
import type { FighterClass, ComboTag } from "../data/types";
import type { ComboSlot } from "../data/combos";
import { CLASS_SKILLS, SKILLS } from "../data/skills";
import { TAGS } from "../data/combos";

export class ComboManager {
  private overlay?: Phaser.GameObjects.Container;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly combos: [ComboSlot, ComboSlot],
    private readonly fighterClass: FighterClass,
  ) {}

  open(): void {
    this.close();

    const objects: Phaser.GameObjects.GameObject[] = [];

    const background = this.scene.add
      .rectangle(512, 384, 850, 650, 0x080d19, 0.99)
      .setStrokeStyle(2, 0x607da5);

    objects.push(background);

    objects.push(
      this.scene.add
        .text(512, 75, "COMBO MANAGER", {
          fontSize: "30px",
          color: "#ffffff",
          fontStyle: "bold",
        })
        .setOrigin(0.5),
    );

    objects.push(
      this.scene.add
        .text(
          512,
          112,
          "Maximum 3 skills per combo. Slot 1 cannot have a tag.",
          { fontSize: "13px", color: "#91a9c9" },
        )
        .setOrigin(0.5),
    );

    let y = 165;

    for (let slotIndex = 0; slotIndex < 2; slotIndex++) {
      const slot = this.combos[slotIndex];

      objects.push(
        this.scene.add.text(130, y, `COMBO ${slotIndex + 1}`, {
          fontSize: "20px",
          color: "#e6c879",
          fontStyle: "bold",
        }),
      );

      const enabledButton = this.scene.add
        .text(760, y, slot.enabled ? "[ ON ]" : "[ OFF ]", {
          fontSize: "14px",
          color: "#ffffff",
          backgroundColor: "#263d60",
          padding: { x: 10, y: 6 },
        })
        .setInteractive({ useHandCursor: true });

      enabledButton.on("pointerdown", () => {
        slot.enabled = !slot.enabled;
        enabledButton.setText(slot.enabled ? "[ ON ]" : "[ OFF ]");
      });

      objects.push(enabledButton);

      for (let position = 0; position < 3; position++) {
        const entry = slot.skills[position];

        const skillName = entry
          ? (SKILLS[entry.skillId]?.name ?? entry.skillId)
          : "Empty";

        const skillButton = this.scene.add
          .text(
            150,
            y + 48 + position * 52,
            `Slot ${position + 1}: ${skillName}`,
            {
              fontSize: "14px",
              color: "#ffffff",
              backgroundColor: "#192941",
              padding: { x: 10, y: 8 },
            },
          )
          .setInteractive({ useHandCursor: true });

        skillButton.on("pointerdown", () => {
          this.chooseSkill(slotIndex, position, skillButton);
        });

        objects.push(skillButton);

        const tagButton = this.scene.add
          .text(
            570,
            y + 48 + position * 52,
            position === 0
              ? "TAG: NONE (LOCKED)"
              : `TAG: ${entry?.tag ?? "NONE"}`,
            {
              fontSize: "12px",
              color: position === 0 ? "#68778d" : "#80e7ac",
              backgroundColor: "#172438",
              padding: { x: 8, y: 8 },
            },
          )
          .setInteractive({ useHandCursor: position !== 0 });

        if (position !== 0) {
          tagButton.on("pointerdown", () => {
            this.chooseTag(slotIndex, position, tagButton);
          });
        }

        objects.push(tagButton);
      }

      y += 220;
    }

    const save = this.scene.add
      .text(405, 680, "[ SAVE ]", {
        fontSize: "18px",
        color: "#ffffff",
        backgroundColor: "#315a79",
        padding: { x: 18, y: 10 },
      })
      .setInteractive({ useHandCursor: true });

    save.on("pointerdown", () => this.save());

    const close = this.scene.add
      .text(620, 680, "[ CANCEL ]", {
        fontSize: "18px",
        color: "#ffffff",
        backgroundColor: "#493044",
        padding: { x: 18, y: 10 },
      })
      .setInteractive({ useHandCursor: true });

    close.on("pointerdown", () => this.close());

    objects.push(save, close);

    this.overlay = this.scene.add.container(0, 0, objects);
    this.overlay.setDepth(210);
  }

  private chooseSkill(
    slotIndex: number,
    position: number,
    button: Phaser.GameObjects.Text,
  ): void {
    const slot = this.combos[slotIndex];

    if (position > slot.skills.length) return;

    const available = CLASS_SKILLS[this.fighterClass];

    const currentIndex = available.indexOf(
      slot.skills[position]?.skillId ?? "",
    );

    const nextIndex = (currentIndex + 1) % available.length;
    const skillId = available[nextIndex];

    if (!skillId) return;

    if (position === slot.skills.length) {
      if (slot.skills.length >= 3) return;

      slot.skills.push({
        skillId,
        tag: null,
      });
    } else {
      slot.skills[position].skillId = skillId;
    }

    if (position === 0) {
      slot.skills[position].tag = null;
    }

    button.setText(`Slot ${position + 1}: ${SKILLS[skillId].name}`);
  }

  private chooseTag(
    slotIndex: number,
    position: number,
    button: Phaser.GameObjects.Text,
  ): void {
    if (position === 0) return;

    const slot = this.combos[slotIndex];
    const entry = slot.skills[position];

    if (!entry) return;

    const selectable = TAGS.filter(
      (tag): tag is Exclude<ComboTag, null> => tag !== null,
    );

    const currentIndex = selectable.indexOf(
      entry.tag as Exclude<ComboTag, null>,
    );

    const nextIndex = (currentIndex + 1) % (selectable.length + 1);

    entry.tag = nextIndex === selectable.length ? null : selectable[nextIndex];

    button.setText(`TAG: ${entry.tag ?? "NONE"}`);
  }

  private save(): void {
    if (
      this.combos.some(
        (slot) =>
          slot.skills.length > 3 ||
          (slot.skills.length > 0 && slot.skills[0].tag !== null),
      )
    ) {
      return;
    }

    this.scene.events.emit(
      "loadout:combos-updated",
      structuredClone(this.combos),
    );

    this.close();
  }

  close(): void {
    this.overlay?.destroy(true);
    this.overlay = undefined;
  }
}
