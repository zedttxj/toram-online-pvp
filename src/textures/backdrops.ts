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

/** Small deterministic noise so each theme bakes the same way every time. */
const noise = (i: number) => {
  const v = Math.sin(i * 127.1) * 43758.5453;
  return v - Math.floor(v);
};

function bakeBackdrop(scene: Phaser.Scene, id: ThemeId): void {
  const far = `bg-${id}`;
  const front = `fg-${id}`;
  if (scene.textures.exists(far) && scene.textures.exists(front)) return;
  const t = THEMES[id];
  const g = scene.make.graphics({ x: 0, y: 0 }, false);

  // Sky: banded, because gradients don't survive generateTexture.
  for (let y = 0; y < FLOOR_Y; y += 6) g.fillStyle(mix(t.skyTop, t.skyBottom, y / FLOOR_Y)).fillRect(0, y, WIDTH, 6);
  g.fillStyle(t.orb, 0.18).fillCircle(790, 230, 80);
  g.fillStyle(t.orb, 0.85).fillCircle(790, 230, 42);

  if (id === 'cavern') {
    for (let i = 0; i < 16; i++) {
      const x = i * 70 + noise(i) * 30;
      g.fillStyle(t.far).fillTriangle(x - 40, 0, x + 40, 0, x, 120 + noise(i + 20) * 150);
      g.fillStyle(0x6fd6ff, 0.45).fillTriangle(x - 12, FLOOR_Y, x + 12, FLOOR_Y, x + 6, FLOOR_Y - 40 - noise(i + 40) * 110);
    }
  } else {
    // Distant ruined arches, some broken.
    for (let i = 0; i < 5; i++) {
      const x = 40 + i * 215;
      const h = 190 + noise(i) * 80;
      g.fillStyle(t.far).fillRect(x, FLOOR_Y - h, 30, h).fillRect(x + 110, FLOOR_Y - h * (i % 2 ? 0.6 : 1), 30, h);
      if (i % 2 === 0) g.lineStyle(24, t.far).beginPath().arc(x + 70, FLOOR_Y - h, 55, Math.PI, Math.PI * 2).strokePath();
    }
  }
  // Midground pillars with capitals.
  for (const [x, h] of [[90, 250], [340, 130], [690, 165], [930, 270]]) {
    g.fillStyle(t.mid).fillRect(x, FLOOR_Y - h, 46, h).fillRect(x - 10, FLOOR_Y - h - 14, 66, 16);
    g.fillStyle(0xffffff, 0.07).fillRect(x + 4, FLOOR_Y - h, 8, h);
  }
  // Ground strata: lit lip, then beveled stone courses that darken with depth.
  g.fillStyle(t.groundDark).fillRect(0, FLOOR_Y, WIDTH, HEIGHT - FLOOR_Y);
  for (let row = 0; row < 5; row++) {
    const y = FLOOR_Y + row * 46;
    for (let x = -(row % 2) * 48; x < WIDTH; x += 96) {
      g.fillStyle(mix(t.ground, t.groundDark, row / 5)).fillRoundedRect(x + 2, y + 2, 92, 42, 7);
      g.fillStyle(0xffffff, 0.08).fillRect(x + 8, y + 4, 80, 3);
    }
  }
  g.fillStyle(t.cap).fillRect(0, FLOOR_Y, WIDTH, 5);
  for (let i = 0; i < 90; i++) g.fillStyle(t.cap, 0.7).fillEllipse(noise(i) * WIDTH, FLOOR_Y + 6, 8 + noise(i + 3) * 22, 5);
  g.generateTexture(far, WIDTH, HEIGHT);

  // Foreground framing stays below the on-screen buttons and fighters.
  g.clear();
  for (let i = 0; i < 70; i++) {
    const x = noise(i + 7) * WIDTH;
    const h = 8 + noise(i + 9) * 22;
    g.fillStyle(t.groundDark, 0.95).fillTriangle(x - 7, HEIGHT, x + 7, HEIGHT, x + (noise(i) - 0.5) * 16, HEIGHT - h);
  }
  g.fillStyle(t.groundDark, 0.9).fillEllipse(0, HEIGHT, 210, 60).fillEllipse(WIDTH, HEIGHT, 210, 60);
  g.generateTexture(front, WIDTH, HEIGHT);
  g.destroy();
}

/** Builds the layered arena: backdrop, drifting mist and motes, foreground. */
export function addArena(scene: Phaser.Scene, id: ThemeId): void {
  bakeBackdrop(scene, id);
  scene.add.image(0, 0, `bg-${id}`).setOrigin(0).setDepth(-10);
  for (let i = 0; i < 5; i++) {
    const mist = scene.add.ellipse(i * 240, FLOOR_Y - 20 - (i % 2) * 30, 380, 46, 0xffffff, 0.055).setDepth(-9);
    scene.tweens.add({ targets: mist, x: mist.x + 140, duration: 7000 + i * 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }
  for (let i = 0; i < 28; i++) {
    const x = noise(i + 60) * WIDTH;
    const y = 170 + noise(i + 90) * (FLOOR_Y - 190);
    const mote = scene.add.circle(x, y, 1.5 + noise(i) * 2, THEMES[id].mote, 0.6).setDepth(-8);
    scene.tweens.add({
      targets: mote, y: y - 40, x: x + (noise(i + 5) - 0.5) * 60, alpha: 0.1,
      duration: 2500 + noise(i + 11) * 3500, yoyo: true, repeat: -1,
    });
  }
  scene.add.image(0, 0, `fg-${id}`).setOrigin(0).setDepth(55);
}
