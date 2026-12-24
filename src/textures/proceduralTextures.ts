import Phaser from "phaser";
import { CLASSES, FONT } from "../data/gameData";

/**
 * Creates centered, outlined combat/UI text using the shared game font.
 *
 * @param sc - Active Phaser scene that owns the text object.
 * @param x - Horizontal center in scene coordinates.
 * @param y - Vertical center in scene coordinates.
 * @param t - Text string to render.
 * @param size - Font size in pixels (also scales the dark outline thickness).
 * @param col - CSS fill color string.
 * @param f - Font family name (defaults to `FONT`).
 */
export function makeText(
  sc: Phaser.Scene,
  x: number,
  y: number,
  t: string,
  size = 20,
  col = "#fff",
  f = FONT,
): Phaser.GameObjects.Text {
  return sc.add
    .text(x, y, t, {
      fontFamily: f,
      fontSize: `${size}px`,
      color: col,
      stroke: "#080a20",
      // Scales outline slightly with font size so small labels stay legible.
      strokeThickness: Math.ceil(size / 8),
      align: "center",
    })
    .setOrigin(0.5);
}

/**
 * Creates a clickable/tappable rectangular button paired with a centered label.
 *
 * Depth layering:
 * - Rectangle sits at depth `20` to receive pointer input.
 * - Label sits at depth `21` above the fill.
 *
 * @param fn - Optional `pointerdown` handler; pass `null` if the caller binds
 *   custom press/release listeners directly to the returned rectangle `r`.
 */
export function makeButton(
  sc: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  fn: (() => void) | null,
  size = 20,
): { r: Phaser.GameObjects.Rectangle; t: Phaser.GameObjects.Text } {
  const r = sc.add
    .rectangle(x, y, w, h, 0x232a66, 0.92)
    .setStrokeStyle(2, 0x8d9bff)
    .setInteractive({ useHandCursor: true })
    .setDepth(20);
  const t = makeText(sc, x, y, label, size).setDepth(21);
  if (fn) r.on("pointerdown", fn);
  return { r, t };
}

/**
 * Draws the static 1024x768 arena backdrop: sunset gradient, sun disc,
 * deterministic rooftop silhouette, and ground floor line at `y = 620`.
 */
export function drawBackdrop(sc: Phaser.Scene): void {
  const g = sc.add.graphics();
  // Vertical sky gradient from deep indigo (top) to magenta-plum (horizon).
  g.fillGradientStyle(0x0d1030, 0x0d1030, 0x46204f, 0x46204f, 1).fillRect(
    0,
    0,
    1024,
    768,
  );
  g.fillStyle(0xff6a3d).fillCircle(800, 230, 105);

  // Deterministic pseudo-random building heights (`% 190`) keep the skyline consistent across runs.
  g.fillStyle(0x151638);
  for (let i = 0; i < 14; i++) {
    const h = 90 + ((i * 67) % 190);
    g.fillRect(i * 76, 620 - h, 64, h);
    g.fillTriangle(
      i * 76 - 8,
      620 - h,
      i * 76 + 32,
      590 - h,
      i * 76 + 72,
      620 - h,
    );
  }

  // Stage floor and glowing edge line where fighters stand (`y = 620`).
  g.fillStyle(0x090a1c).fillRect(0, 620, 1024, 148);
  g.fillStyle(0x6f7cff).fillRect(0, 620, 1024, 3);
}

/**
 * Bakes all fighter bodies, weapons, projectiles, and VFX into reusable textures
 * via Phaser `Graphics` + `generateTexture` (zero external image files required).
 *
 * Conventions:
 * - Safe to call multiple times: checks `sc.textures.exists(k)` before baking.
 * - Shared VFX (`arrow`, `orb`, `dot`, `arc`) are drawn in white so scenes can
 *   tint them dynamically with `setTint()` per class, tag, or status.
 */
export function createProceduralTextures(sc: Phaser.Scene): void {
  const g = sc.add.graphics();

  // Helper that clears and bakes a single named texture if not already cached.
  const make = (k: string, w: number, h: number, draw: () => void) => {
    if (sc.textures.exists(k)) return;
    g.clear();
    draw();
    g.generateTexture(k, w, h);
  };

  // Per-class body (`b0`..`b5`) and weapon (`w0`..`w5`) sprites.
  CLASSES.forEach((c, i) => {
    make(`b${i}`, 60, 110, () => {
      g.fillStyle(0x171a33).fillRect(14, 70, 12, 40).fillRect(34, 70, 12, 40);
      g.fillStyle(c.c).fillRoundedRect(10, 30, 40, 48, 8);
      g.fillStyle(0xffffff).fillRect(10, 62, 40, 7);
      g.fillStyle(0xf1c49b).fillCircle(30, 19, 16);
      g.fillStyle(c.c).fillTriangle(12, 16, 22, 0, 48, 14);
      g.fillStyle(0x111111).fillRect(34, 17, 7, 4);
    });

    make(`w${i}`, 130, 40, () => {
      const blade = (len: number, th: number, col: number) => {
        g.fillStyle(0x5a3a28).fillRect(0, 17, 22, 6);
        g.fillStyle(col)
          .fillRect(20, 20 - th / 2, len, th)
          .fillTriangle(
            20 + len,
            20 - th / 2,
            34 + len,
            20,
            20 + len,
            20 + th / 2,
          );
      };
      if (i === 0) blade(72, 5, 0xe8f4ff); // Katana
      if (i === 1) blade(60, 9, 0xcfd8e8); // Sword
      if (i === 2) blade(90, 20, 0xaab3c8); // Two-Hand Sword
      if (i === 3) {
        // Halberd
        blade(96, 5, 0x8a6a48);
        g.fillStyle(0xd9e2f2).fillTriangle(90, 20, 112, 0, 120, 20);
      }
      if (i === 4) {
        // Mage staff + orb tip
        g.fillStyle(0x8a6a48).fillRect(0, 18, 80, 5);
        g.fillStyle(0xff9ad0).fillCircle(90, 20, 13);
      }
      if (i === 5) {
        // Marksman bow + string
        g.lineStyle(6, 0xc9973f)
          .beginPath()
          .arc(10, 20, 19, -1.4, 1.4)
          .strokePath();
        g.lineStyle(2, 0xffffff).lineBetween(14, 2, 14, 38);
      }
    });
  });

  // Projectile & combat VFX textures.
  make("arrow", 48, 12, () => {
    g.fillStyle(0xffffff)
      .fillRect(0, 5, 36, 3)
      .fillTriangle(34, 0, 48, 6, 34, 12);
  });

  make("orb", 36, 36, () => {
    g.fillStyle(0xffffff, 0.35).fillCircle(18, 18, 18);
    g.fillStyle(0xffffff).fillCircle(18, 18, 10);
  });

  make("dot", 8, 8, () => {
    g.fillStyle(0xffffff).fillRect(0, 0, 8, 8);
  });

  // Crescent slash arc built from outer and inner sample rings.
  make("arc", 200, 120, () => {
    const p: Array<{ x: number; y: number }> = [];
    for (let a = -1.4; a <= 1.41; a += 0.2)
      p.push({ x: 60 + 136 * Math.cos(a), y: 60 + 58 * Math.sin(a) });
    for (let a = 1.4; a >= -1.41; a -= 0.2)
      p.push({ x: 60 + 88 * Math.cos(a), y: 60 + 56 * Math.sin(a) });
    g.fillStyle(0xffffff).fillPoints(p, true);
  });

  // Temporary Graphics object is no longer needed once textures are baked.
  g.destroy();
}
