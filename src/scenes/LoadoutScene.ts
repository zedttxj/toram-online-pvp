import Phaser from "phaser";
import { CLASSES, DISP, KEYS, LOAD, SUBS, TAGS } from "../data/gameData";
import {
  drawBackdrop,
  makeButton,
  makeText,
} from "../textures/proceduralTextures";
import type { ControlAction } from "../types/combat";

/** Interactive row/button descriptor stored so `refresh()` can redraw labels and focus rings. */
interface LoadoutItem {
  r: Phaser.GameObjects.Rectangle;
  t: Phaser.GameObjects.Text;
  label: () => string;
  change: ((d: number) => void) | null;
}

/**
 * Pre-fight loadout and combo builder scene (`"load"`).
 *
 * Responsibilities:
 * - Mutates the shared `LOAD` object in place for class, sub-weapon, and two 3-step combo chains.
 * - Supports both pointer cycling (click/tap) and keyboard navigation (WASD/Arrows + Enter/Space).
 * - Highlights the currently focused item with a gold stroke and transitions to `"fight"`.
 */
export class LoadoutScene extends Phaser.Scene {
  private items: LoadoutItem[] = [];
  private sel = 0; // Index of the currently keyboard-focused control.
  private info!: Phaser.GameObjects.Text;

  constructor() {
    // Scene key referenced by `TitleScene` and `OverScene`.
    super("load");
  }

  create(): void {
    // Assumes a 1024x768 canvas; dark scrim keeps dense combo controls readable.
    drawBackdrop(this);
    this.add.rectangle(512, 384, 1024, 768, 0x080a20, 0.6);
    makeText(this, 512, 42, "Choose your loadout", 44, "#fff", DISP);

    // Reset per-visit UI state so re-entering from `OverScene` starts clean.
    this.items = [];
    this.sel = 0;
    const L = LOAD;
    // Modulo wrap helper supporting negative steps (`-1`) without out-of-range indices.
    const wrap = (v: number, d: number, n: number) => (v + d + n) % n;

    /** Registers a cyclable button (or action button) and ties it into `refresh()`. */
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

    // Core archetype selectors.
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

    // Two 3-step combo columns: Combo 1 (`J`) on the left, Combo 2 (`K`) on the right.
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
        // Slot 0 must stay populated; slots 1–2 allow `-1` ("Empty") to truncate a chain.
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
    // Always kept as the final item (`n - 1`) so keyboard Enter/Space can launch directly.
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

    // Prevent browser scrolling/focus-cycling on navigation keys while in the menu.
    this.input.keyboard?.addCapture("TAB,UP,DOWN,LEFT,RIGHT,SPACE");
    this.input.keyboard?.on("keydown", (e: KeyboardEvent) => {
      const code = e.code;
      const n = this.items.length;
      const k: ControlAction | undefined = KEYS[code];
      if (k === "jump") this.sel = wrap(this.sel, -1, n);
      else if (k === "swap") this.sel = wrap(this.sel, 1, n);
      else if (k === "left" || k === "right") {
        const item = this.items[this.sel];
        // Skip `change` on the final "Start fight" button so left/right don't start early.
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

  /** Syncs all button labels, focus outlines, and class description with `LOAD`. */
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
