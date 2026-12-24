import Phaser from "phaser";
import { CLASSES, FONT } from "../data/gameData";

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
      strokeThickness: Math.ceil(size / 8),
      align: "center",
    })
    .setOrigin(0.5);
}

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

export function drawBackdrop(sc: Phaser.Scene): void {
  const g = sc.add.graphics();
  g.fillGradientStyle(0x0d1030, 0x0d1030, 0x46204f, 0x46204f, 1).fillRect(
    0,
    0,
    1024,
    768,
  );
  g.fillStyle(0xff6a3d).fillCircle(800, 230, 105);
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
  g.fillStyle(0x090a1c).fillRect(0, 620, 1024, 148);
  g.fillStyle(0x6f7cff).fillRect(0, 620, 1024, 3);
}

export function createProceduralTextures(sc: Phaser.Scene): void {
  const g = sc.add.graphics();
  const make = (k: string, w: number, h: number, draw: () => void) => {
    if (sc.textures.exists(k)) return;
    g.clear();
    draw();
    g.generateTexture(k, w, h);
  };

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
      if (i === 0) blade(72, 5, 0xe8f4ff);
      if (i === 1) blade(60, 9, 0xcfd8e8);
      if (i === 2) blade(90, 20, 0xaab3c8);
      if (i === 3) {
        blade(96, 5, 0x8a6a48);
        g.fillStyle(0xd9e2f2).fillTriangle(90, 20, 112, 0, 120, 20);
      }
      if (i === 4) {
        g.fillStyle(0x8a6a48).fillRect(0, 18, 80, 5);
        g.fillStyle(0xff9ad0).fillCircle(90, 20, 13);
      }
      if (i === 5) {
        g.lineStyle(6, 0xc9973f)
          .beginPath()
          .arc(10, 20, 19, -1.4, 1.4)
          .strokePath();
        g.lineStyle(2, 0xffffff).lineBetween(14, 2, 14, 38);
      }
    });
  });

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

  make("arc", 200, 120, () => {
    const p: Array<{ x: number; y: number }> = [];
    for (let a = -1.4; a <= 1.41; a += 0.2)
      p.push({ x: 60 + 136 * Math.cos(a), y: 60 + 58 * Math.sin(a) });
    for (let a = 1.4; a >= -1.41; a -= 0.2)
      p.push({ x: 60 + 88 * Math.cos(a), y: 60 + 56 * Math.sin(a) });
    g.fillStyle(0xffffff).fillPoints(p, true);
  });

  g.destroy();
}
