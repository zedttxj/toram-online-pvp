import * as Phaser from 'phaser';
import { FLOOR_Y, HEIGHT, WIDTH } from '../config';

export type ThemeId = 'plaza' | 'shrine' | 'cavern';

interface Theme {
  name: string;
  skyTop: number;
  skyBottom: number;
  far: number;
  mid: number;
  ground: number;
  groundDark: number;
  cap: number;
  mote: number;
  orb: number;
}

export const THEMES: Record<ThemeId, Theme> = {
  plaza: {
    name: 'Sunlit Plaza', skyTop: 0x3c6e9e, skyBottom: 0xd9b98c, far: 0x8e93a6, mid: 0x6d6a78,
    ground: 0x6f604f, groundDark: 0x3b3129, cap: 0xc9b58c, mote: 0xfff1b8, orb: 0xfff4d0,
  },
  shrine: {
    name: 'Ancient Shrine', skyTop: 0x101b26, skyBottom: 0x3f6a63, far: 0x2e4a4a, mid: 0x223536,
    ground: 0x3d4a40, groundDark: 0x1a221e, cap: 0x6f9a62, mote: 0xb8ffb0, orb: 0xd8efe0,
  },
  cavern: {
    name: 'Crystal Cavern', skyTop: 0x0c0a1c, skyBottom: 0x4a2a55, far: 0x2a1f45, mid: 0x1d1633,
    ground: 0x332c4c, groundDark: 0x14101f, cap: 0x8a7ac4, mote: 0x9fe8ff, orb: 0xffb38a,
  },
};
export const THEME_IDS = Object.keys(THEMES) as ThemeId[];

const mix = (a: number, b: number, t: number): number => {
  const c = (shift: number) => Math.round(((a >> shift) & 255) * (1 - t) + ((b >> shift) & 255) * t);
  return (c(16) << 16) | (c(8) << 8) | c(0);
};

const css = (c: number, a = 1): string => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;

/** Small deterministic noise so each theme bakes the same way every time. */
const noise = (i: number) => {
  const v = Math.sin(i * 127.1) * 43758.5453;
  return v - Math.floor(v);
};

/** The ground runs on below the screen, so a view that looks higher still stands on stone. */
const GROUND_DEPTH = 700;
/** Where the moon, sun or skylight hangs unless a scene moves it. */
export const ORB = { x: 790, y: 230 };
const ORB_BOX = 320;

type Ctx = CanvasRenderingContext2D;

/** Paints a texture once with the 2D canvas, which gives the gradients and soft edges shapes can't. */
function bake(scene: Phaser.Scene, key: string, w: number, h: number, draw: (g: Ctx) => void): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, w, h)!;
  draw(texture.getContext());
  texture.refresh();
}

const rect = (g: Ctx, color: string | CanvasGradient, x: number, y: number, w: number, h: number) => {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
};

const disc = (g: Ctx, color: string | CanvasGradient, x: number, y: number, rx: number, ry = rx) => {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
};

const poly = (g: Ctx, color: string | CanvasGradient, points: [number, number][]) => {
  g.fillStyle = color;
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.fill();
};

/** A soft round light. */
const halo = (g: Ctx, color: number, alpha: number, x: number, y: number, r: number) => {
  const fade = g.createRadialGradient(x, y, 0, x, y, r);
  fade.addColorStop(0, css(color, alpha));
  fade.addColorStop(1, css(color, 0));
  disc(g, fade, x, y, r);
};

const shade = (g: Ctx, y0: number, y1: number, from: number, to: number): CanvasGradient => {
  const fade = g.createLinearGradient(0, y0, 0, y1);
  fade.addColorStop(0, css(from));
  fade.addColorStop(1, css(to));
  return fade;
};

/** A line of hills, rising and falling about `top`. */
function ridge(g: Ctx, color: string | CanvasGradient, top: number, swing: number, seed: number): void {
  const points: [number, number][] = [[0, FLOOR_Y]];
  for (let i = 0; i <= 16; i++) points.push([i * (WIDTH / 16), top + (noise(i + seed) - 0.5) * swing]);
  points.push([WIDTH, FLOOR_Y]);
  poly(g, color, points);
}

/** A round column, lit from the side the orb is on. */
function column(g: Ctx, t: Theme, x: number, h: number, w: number, broken: boolean): void {
  const top = FLOOR_Y - h;
  const round = g.createLinearGradient(x, 0, x + w, 0);
  round.addColorStop(0, css(mix(t.mid, 0x000000, 0.35)));
  round.addColorStop(0.72, css(mix(t.mid, t.orb, 0.16)));
  round.addColorStop(1, css(t.mid));
  rect(g, round, x, top, w, h);
  for (let i = 1; i < 4; i++) rect(g, css(0x000000, 0.18), x + (w * i) / 4, top + 6, 2, h - 12);
  for (let y = top + 44; y < FLOOR_Y - 20; y += 52) rect(g, css(0x000000, 0.2), x, y + noise(x + y) * 10, w, 2);
  if (broken) {
    poly(g, round, [[x, top], [x + w * 0.3, top - 16], [x + w * 0.45, top - 4], [x + w * 0.75, top - 24], [x + w, top]]);
  } else {
    rect(g, css(mix(t.mid, t.orb, 0.2)), x - 9, top - 9, w + 18, 9);
    rect(g, css(t.mid), x - 5, top, w + 10, 7);
    rect(g, css(mix(t.mid, 0x000000, 0.25)), x - 12, top - 17, w + 24, 8);
  }
  rect(g, css(mix(t.mid, 0x000000, 0.3)), x - 7, FLOOR_Y - 12, w + 14, 12);
}

function sky(g: Ctx, id: ThemeId, t: Theme): void {
  rect(g, shade(g, 0, FLOOR_Y, t.skyTop, t.skyBottom), 0, 0, WIDTH, FLOOR_Y);
  rect(g, css(t.skyBottom), 0, FLOOR_Y, WIDTH, HEIGHT - FLOOR_Y);
  if (id === 'plaza') {
    for (let i = 0; i < 16; i++) {
      const x = noise(i + 200) * WIDTH;
      const y = 50 + noise(i + 210) * 230;
      for (let p = 0; p < 4; p++) halo(g, 0xffffff, 0.16, x + p * 34, y + noise(i + p) * 16, 34 + noise(p + i) * 30);
    }
  } else {
    for (let i = 0; i < 170; i++) {
      const y = noise(i + 300) ** 1.4 * 330;
      disc(g, css(0xffffff, (0.2 + noise(i + 310) * 0.6) * (1 - y / 420)), noise(i + 320) * WIDTH, y, 0.5 + noise(i + 330));
    }
  }
}

/** Everything between the sky and the fighters. The sky shows through it. */
function scenery(g: Ctx, id: ThemeId, t: Theme): void {
  if (id === 'cavern') {
    ridge(g, css(mix(t.far, t.skyBottom, 0.45)), 370, 90, 11);
    for (let i = 0; i < 18; i++) {
      const x = i * 62 + noise(i) * 30;
      const len = 50 + noise(i + 20) * 100;
      poly(g, shade(g, 0, len, t.groundDark, t.far), [[x - 36, 0], [x + 36, 0], [x + 4, len]]);
    }
    for (let i = 0; i < 9; i++) {
      const x = 40 + i * 118 + noise(i + 30) * 40;
      const h = 46 + noise(i + 40) * 120;
      const color = i % 3 === 1 ? 0xc98bff : 0x6fd6ff;
      halo(g, color, 0.28, x, FLOOR_Y - h * 0.5, h);
      for (const [dx, k, lean] of [[-18, 0.55, -10], [0, 1, 0], [20, 0.7, 12]]) {
        poly(g, css(color, 0.55), [[x + dx - 10, FLOOR_Y], [x + dx + lean, FLOOR_Y - h * k], [x + dx + 10, FLOOR_Y]]);
        poly(g, css(0xffffff, 0.3), [[x + dx, FLOOR_Y], [x + dx + lean, FLOOR_Y - h * k], [x + dx + 10, FLOOR_Y]]);
      }
    }
  } else {
    const haze = mix(t.far, t.skyBottom, 0.55);
    ridge(g, shade(g, 280, FLOOR_Y, haze, mix(haze, t.skyBottom, 0.6)), 350, 110, 3);
    ridge(g, shade(g, 370, FLOOR_Y, mix(t.far, t.skyBottom, 0.3), t.far), 430, 64, 29);
    // Distant ruined arches, some broken.
    g.strokeStyle = css(t.far);
    g.lineWidth = 22;
    for (let i = 0; i < 5; i++) {
      const x = 40 + i * 215;
      const h = 170 + noise(i) * 80;
      rect(g, css(t.far), x, FLOOR_Y - h, 28, h);
      rect(g, css(t.far), x + 110, FLOOR_Y - h * (i % 2 ? 0.6 : 1), 28, h);
      if (i % 2) continue;
      g.beginPath();
      g.arc(x + 69, FLOOR_Y - h, 55, Math.PI, Math.PI * 2);
      g.stroke();
    }
  }
  if (id === 'shrine') {
    // A torii gate across the middle distance.
    const red = shade(g, 300, FLOOR_Y, 0x8a3b36, 0x3a2224);
    for (const x of [452, 566]) rect(g, red, x, 352, 14, FLOOR_Y - 352);
    poly(g, red, [[418, 328], [514, 342], [612, 328], [608, 346], [514, 358], [422, 346]]);
    rect(g, red, 436, 376, 160, 11);
  }
  // Midground columns.
  [[90, 250], [340, 130], [690, 165], [930, 270]].forEach(([x, h], i) => column(g, t, x, h, 44, i === 1));
  if (id === 'shrine') {
    for (const x of [236, 812]) {
      halo(g, 0xffb356, 0.5, x, FLOOR_Y - 52, 78);
      rect(g, css(0x1b2628), x - 6, FLOOR_Y - 40, 12, 40);
      rect(g, css(0x1b2628), x - 16, FLOOR_Y - 66, 32, 28);
      rect(g, css(0xffd27a), x - 9, FLOOR_Y - 60, 18, 16);
      poly(g, css(0x10191b), [[x - 26, FLOOR_Y - 66], [x, FLOOR_Y - 86], [x + 26, FLOOR_Y - 66]]);
    }
  }
  if (id === 'plaza') {
    for (const x of [112, 952]) {
      poly(g, shade(g, 300, 400, 0xb8433d, 0x7c2b2c), [[x - 16, 305], [x + 16, 305], [x + 16, 398], [x, 384], [x - 16, 398]]);
      disc(g, css(0xf1d58a), x, 336, 8);
    }
  }
  // Mist pooled at the foot of it all.
  const mist = g.createLinearGradient(0, FLOOR_Y - 90, 0, FLOOR_Y);
  mist.addColorStop(0, css(t.skyBottom, 0));
  mist.addColorStop(1, css(t.skyBottom, 0.45));
  rect(g, mist, 0, FLOOR_Y - 90, WIDTH, 90);
  ground(g, t);
}

/** A lit lip, then stone courses that grow taller and darker toward the viewer. */
function ground(g: Ctx, t: Theme): void {
  const end = HEIGHT + GROUND_DEPTH;
  rect(g, css(t.groundDark), 0, FLOOR_Y, WIDTH, end - FLOOR_Y);
  let y = FLOOR_Y + 6;
  for (let row = 0; y < end; row++) {
    const h = Math.min(58, 22 + row * 9);
    let x = -noise(row + 500) * 90;
    for (let i = 0; x < WIDTH; i++) {
      const w = 56 + h + noise(row * 31 + i) * 70;
      const stone = mix(mix(t.ground, t.groundDark, Math.min(0.92, row / 7)), t.cap, noise(row * 17 + i) * 0.1);
      g.fillStyle = shade(g, y, y + h, stone, mix(stone, t.groundDark, 0.45));
      g.beginPath();
      g.roundRect(x + 1.5, y + 1.5, w - 3, h - 3, 6);
      g.fill();
      rect(g, css(0xffffff, 0.1 * Math.max(0, 1 - row / 6)), x + 7, y + 2.5, w - 14, 2);
      x += w;
    }
    y += h;
  }
  rect(g, shade(g, FLOOR_Y, FLOOR_Y + 9, t.cap, mix(t.cap, t.groundDark, 0.55)), 0, FLOOR_Y, WIDTH, 9);
  rect(g, css(0xffffff, 0.3), 0, FLOOR_Y, WIDTH, 1.5);
  // Grass hanging over the lip and a few blades above it.
  for (let i = 0; i < 130; i++) {
    const x = noise(i) * WIDTH;
    disc(g, css(mix(t.cap, t.groundDark, noise(i + 2) * 0.35), 0.9), x, FLOOR_Y + 7, 4 + noise(i + 3) * 10, 2.5 + noise(i + 4) * 2);
    if (i % 3 === 0) poly(g, css(t.cap, 0.85), [[x - 3, FLOOR_Y + 1], [x + (noise(i + 6) - 0.5) * 7, FLOOR_Y - 3 - noise(i + 8) * 6], [x + 3, FLOOR_Y + 1]]);
  }
}

function bakeBackdrop(scene: Phaser.Scene, id: ThemeId): void {
  const t = THEMES[id];
  bake(scene, `sky-${id}`, WIDTH, HEIGHT, (g) => sky(g, id, t));
  bake(scene, `bg-${id}`, WIDTH, HEIGHT + GROUND_DEPTH, (g) => scenery(g, id, t));
  bake(scene, `orb-${id}`, ORB_BOX, ORB_BOX, (g) => {
    const c = ORB_BOX / 2;
    halo(g, t.orb, 0.45, c, c, c);
    halo(g, t.orb, 0.35, c, c, 82);
    const face = g.createRadialGradient(c + 12, c - 12, 4, c, c, 42);
    face.addColorStop(0, css(mix(t.orb, 0xffffff, 0.6)));
    face.addColorStop(1, css(t.orb));
    disc(g, face, c, c, 42);
    if (id !== 'shrine') return;
    for (const [dx, dy, r] of [[-15, -8, 10], [9, 13, 7], [-4, 20, 5], [17, -14, 4]]) disc(g, css(t.skyBottom, 0.16), c + dx, c + dy, r);
  });
  bake(scene, 'mist', 512, 96, (g) => {
    g.scale(1, 96 / 512);
    halo(g, 0xffffff, 1, 256, 256, 256);
  });
  // Foreground framing stays below the on-screen buttons and fighters.
  bake(scene, `fg-${id}`, WIDTH, HEIGHT, (g) => {
    for (let i = 0; i < 90; i++) {
      const x = noise(i + 7) * WIDTH;
      const h = 10 + noise(i + 9) * 28;
      poly(g, css(t.groundDark, 0.95), [[x - 6, HEIGHT], [x + (noise(i) - 0.5) * 20, HEIGHT - h], [x + 6, HEIGHT]]);
    }
    disc(g, css(t.groundDark, 0.9), 0, HEIGHT, 110, 34);
    disc(g, css(t.groundDark, 0.9), WIDTH, HEIGHT, 110, 34);
  });
}

/** The foreground is empty above its bottom edge; drawing only that saves a screenful of blending. */
export const cropFront = (image: Phaser.GameObjects.Image): Phaser.GameObjects.Image => image.setCrop(0, HEIGHT - 48, WIDTH, 48);

/** Sky, orb and scenery as one picture, for battles, where none of them moves. */
function bakeFlat(scene: Phaser.Scene, id: ThemeId): void {
  bake(scene, `flat-${id}`, WIDTH, HEIGHT, (g) => {
    const source = (key: string) => scene.textures.get(key).getSourceImage() as HTMLCanvasElement;
    g.drawImage(source(`sky-${id}`), 0, 0);
    g.drawImage(source(`orb-${id}`), ORB.x - ORB_BOX / 2, ORB.y - ORB_BOX / 2);
    g.drawImage(source(`bg-${id}`), 0, 0);
  });
}

/**
 * Builds the layered arena: sky, orb, scenery, drifting mist and motes, foreground.
 * `flat` draws the still layers as one, and returns that as `orb`.
 */
export function addArena(scene: Phaser.Scene, id: ThemeId, flat = false): { orb: Phaser.GameObjects.Image; front: Phaser.GameObjects.Image } {
  bakeBackdrop(scene, id);
  let orb: Phaser.GameObjects.Image;
  if (flat) {
    bakeFlat(scene, id);
    orb = scene.add.image(0, 0, `flat-${id}`).setOrigin(0).setDepth(-10);
  } else {
    scene.add.image(0, 0, `sky-${id}`).setOrigin(0).setDepth(-10);
    orb = scene.add.image(ORB.x, ORB.y, `orb-${id}`).setDepth(-9.8);
    scene.add.image(0, 0, `bg-${id}`).setOrigin(0).setDepth(-9.6);
  }
  for (let i = 0; i < 5; i++) {
    const mist = scene.add.image(i * 240, FLOOR_Y - 14 - (i % 2) * 30, 'mist').setDisplaySize(440, 60).setAlpha(0.13).setDepth(-9);
    scene.tweens.add({ targets: mist, x: mist.x + 140, duration: 7000 + i * 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }
  for (let i = 0; i < 28; i++) {
    const x = noise(i + 60) * WIDTH;
    const y = 170 + noise(i + 90) * (FLOOR_Y - 190);
    const mote = scene.add.circle(x, y, 1.2 + noise(i) * 1.6, THEMES[id].mote, 0.6).setDepth(-8);
    scene.tweens.add({
      targets: mote, y: y - 40, x: x + (noise(i + 5) - 0.5) * 60, alpha: 0.1,
      duration: 2500 + noise(i + 11) * 3500, yoyo: true, repeat: -1,
    });
  }
  const front = cropFront(scene.add.image(0, 0, `fg-${id}`)).setOrigin(0).setDepth(55);
  return { orb, front };
}
