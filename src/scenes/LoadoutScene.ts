import Phaser from "phaser";
import { CLASSES, DISP, KEYS, LOAD, SUBS, TAGS } from "../data/gameData";
import {
  drawBackdrop,
  makeButton,
  makeText,
} from "../textures/proceduralTextures";
import type { ControlAction } from "../types/combat";

interface LoadoutItem {
  r: Phaser.GameObjects.Rectangle;
  t: Phaser.GameObjects.Text;
  label: () => string;
  change: ((d: number) => void) | null;
}

export class LoadoutScene extends Phaser.Scene {
  private items: LoadoutItem[] = [];
  private sel = 0;
  private info!: Phaser.GameObjects.Text;

  constructor() {
    super("load");
  }

  create(): void {
    drawBackdrop(this);
    this.add.rectangle(512, 384, 1024, 768, 0x080a20, 0.6);
    makeText(this, 512, 42, "Choose your loadout", 44, "#fff", DISP);

    this.items = [];
    this.sel = 0;
    const L = LOAD;
    const wrap = (v: number, d: number, n: number) => (v + d + n) % n;

    const add = (
      x: number,
      y: number,
      w: number,
      label: () => string,
      change: ((d: number) => void) | null,
    ) => {
      const i = this.items.length;
      const b = makeButton(
        this,
        x,
        y,
        w,
        42,
        "",
        () => {
          this.sel = i;
          change?.(1);
          this.refresh();
        },
        18,
      );
      this.items.push({ ...b, label, change });
    };

    add(
      512,
      100,
      620,
      () => `Class: ${CLASSES[L.cls].n}`,
      (d) => (L.cls = wrap(L.cls, d, 6)),
    );
    add(
      512,
      190,
      620,
      () => `Sub-weapon: ${SUBS[L.sub].n}`,
      (d) => (L.sub = wrap(L.sub, d, 3)),
    );
    this.info = makeText(this, 512, 143, "", 18, "#ffd9a8");
    makeText(
      this,
      512,
      228,
      "Knuckles: stun, armor break.  Arrows: pierce, bleed.  Talisman: restore MP and guard.",
      16,
      "#bcc4ff",
    );

    ([0, 1] as const).forEach((c) => {
      const x = c ? 762 : 262;
      makeText(
        this,
        x,
        272,
        `Combo ${c + 1} (${c ? "K" : "J"})`,
        28,
        "#fff",
        DISP,
      );
      ([0, 1, 2] as const).forEach((s) => {
        const st = L.combo[c][s];
        const y = 320 + s * 56;
        add(
          x - 92,
          y,
          250,
          () => `${s + 1}. ${st[0] < 0 ? "Empty" : CLASSES[L.cls].sk[st[0]].n}`,
          (d) => {
            st[0] = s ? wrap(st[0] + 1, d, 4) - 1 : wrap(st[0], d, 3);
          },
        );
        add(
          x + 128,
          y,
          170,
          () => TAGS[st[1]],
          (d) => {
            st[1] = wrap(st[1], d, 4);
          },
        );
      });
    });

    makeText(
      this,
      512,
      510,
      "Save: next skill costs half MP, this one deals 30% less.\nConsecutive: much shorter recovery into the next step.\nSmite: +50% damage, +12 MP, long recovery if whiffed or blocked.",
      18,
      "#dfe3ff",
    );
    add(
      512,
      600,
      300,
      () => "Start fight",
      () => this.scene.start("fight"),
    );
    makeText(
      this,
      512,
      670,
      "Click to cycle, or use arrows / WASD and Enter.\nIn fight: A/D move, W jump, J K combos, L sub, U deflect (hold to guard), I dodge, Tab auto-chain.",
      16,
      "#bcc4ff",
    );

    this.input.keyboard?.addCapture("TAB,UP,DOWN,LEFT,RIGHT,SPACE");
    this.input.keyboard?.on("keydown", (e: KeyboardEvent) => {
      const code = e.code;
      const n = this.items.length;
      const k: ControlAction | undefined = KEYS[code];
      if (k === "jump") this.sel = wrap(this.sel, -1, n);
      else if (k === "swap") this.sel = wrap(this.sel, 1, n);
      else if (k === "left" || k === "right") {
        const item = this.items[this.sel];
        if (this.sel < n - 1 && item?.change)
          item.change(k === "left" ? -1 : 1);
      } else if ((code === "Enter" || code === "Space") && !e.repeat) {
        if (this.sel === n - 1) {
          this.scene.start("fight");
          return;
        }
        this.items[this.sel]?.change?.(1);
      } else return;
      this.refresh();
    });

    this.refresh();
  }

  private refresh(): void {
    this.items.forEach((it, i) => {
      it.t.setText(it.label());
      it.r.setStrokeStyle(
        i === this.sel ? 4 : 2,
        i === this.sel ? 0xffc24a : 0x8d9bff,
      );
    });
    this.info.setText(CLASSES[LOAD.cls].info);
  }
}
