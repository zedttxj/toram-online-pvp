import * as Phaser from 'phaser';
import { FLOOR_Y } from '../config';
import type { Fighter } from '../core/Fighter';
import type { ClassId } from '../core/types';
import { PALETTES, type Palette, RIVAL_TRIM } from '../textures/palettes';
import { RIG_H, RIG_W } from '../textures/proceduralTextures';

interface Rig {
  parts: Phaser.GameObjects.Container;
  tinted: [Phaser.GameObjects.Image, number][];
  legs: Phaser.GameObjects.Image[];
  cape: Phaser.GameObjects.Image | null;
  weapon: Phaser.GameObjects.Image;
}

/** Assembles the layered character. Also used for menu portraits. */
export function buildRig(scene: Phaser.Scene, cls: ClassId, palette: Palette = PALETTES[cls]): Rig {
  const tinted: Rig['tinted'] = [];
  const layer = (key: string, tint: number) => {
    const img = scene.add.image(0, 0, key).setOrigin(0.5, 1).setDisplaySize(RIG_W, RIG_H);
    tinted.push([img, tint]);
    return img.setTint(tint);
  };
  const legs = [-7, 7].map((x) => scene.add.image(x, -40, 'leg').setOrigin(0.5, 0));
  legs.forEach((l) => tinted.push([l, 0xffffff]));
  const capeColor: Partial<Record<ClassId, number>> = { sword: palette.trim, twohand: palette.trim, halberd: palette.cloth, katana: palette.trim };
  const color = capeColor[cls];
  const cape = color === undefined ? null : scene.add.image(-2, -74, 'cape').setOrigin(0.8, 0).setTint(color);
  if (cape && color !== undefined) {
    // The katana wears a short ribbon rather than a full cape.
    if (cls === 'katana') cape.setScale(0.8, 0.5);
    tinted.push([cape, color]);
  }
  const body = [layer(`cloth-${cls}`, palette.cloth), layer(`base-${cls}`, 0xffffff), layer(`trim-${cls}`, palette.trim), layer(`hair-${cls}`, palette.hair)];
  const weapon = scene.add.image(12, -54, `wpn-${cls}`).setOrigin(cls === 'marksman' ? 0.2 : 0.14, 0.5);
  tinted.push([weapon, 0xffffff]);
  const parts = scene.add.container(0, 0, [...(cape ? [cape] : []), ...legs, ...body, weapon]);
  return { parts, tinted, legs, cape, weapon };
}

export class FighterView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly aura: Phaser.GameObjects.Graphics;
  private readonly rig: Rig;
  private lastX: number;

  constructor(scene: Phaser.Scene, fighter: Fighter) {
    const id = fighter.def.id;
    const palette = fighter.id === 0 ? PALETTES[id] : { ...PALETTES[id], trim: RIVAL_TRIM };
    this.lastX = fighter.x;
    this.shadow = scene.add.image(fighter.x, FLOOR_Y + 2, 'shadow').setDepth(8);
    this.aura = scene.add.graphics();
    this.rig = buildRig(scene, id, palette);
    this.root = scene.add.container(fighter.x, fighter.y, [this.aura, this.rig.parts]).setDepth(10);
  }

  sync(f: Fighter, frame: number): void {
    const moving = Math.abs(f.x - this.lastX) > 0.6 && f.grounded;
    this.lastX = f.x;
    this.root.setPosition(f.x, f.y);
    this.root.scaleX = f.facing;
    const air = Phaser.Math.Clamp((FLOOR_Y - f.y) / 150, 0, 1);
    this.shadow.setPosition(f.x, FLOOR_Y + 2).setScale(1 - air * 0.5).setAlpha(1 - air * 0.5);

    let angle = -0.55;
    let lean = 0;
    const a = f.action;
    if (a) {
      // Wind up, swing through, then settle.
      if (a.frame < a.def.startup) { angle = -2.1; lean = -5; }
      else if (a.frame < a.def.startup + a.def.active) { angle = 0.15; lean = 8; }
      else { angle = 0.8; lean = 3; }
    } else if (f.autoSwing > 0) { angle = 0.2; lean = 5; }
    else if (f.blocking) angle = -1.57;
    const { rig } = this;
    rig.weapon.rotation = angle;
    rig.parts.x = lean;
    rig.parts.y = !moving && !a ? Math.sin(frame / 22 + f.id) * 1.5 : 0;
    const step = moving ? Math.sin(frame / 4) * 0.55 : 0;
    rig.legs[0].rotation = step;
    rig.legs[1].rotation = -step;
    if (rig.cape) rig.cape.rotation = (moving || f.dodge > 0 ? 0.55 : 0.08) + Math.sin(frame / 14) * 0.07;

    const wash = f.stun > 0 ? 0xff8888 : f.poison ? 0x99ff88 : null;
    for (const [img, tint] of rig.tinted) img.setTint(wash ?? tint);
    this.root.alpha = f.invulnerable && frame % 6 < 3 ? 0.4 : 1;
    this.root.angle = f.hp <= 0 ? -85 * f.facing : 0;

    const g = this.aura.clear();
    if (f.deflecting) g.lineStyle(5, 0xffffff, 0.9).strokeCircle(0, -58, 64);
    if (f.blocking) g.fillStyle(0x6fb7ff, 0.3).fillEllipse(32, -58, 26, 120);
    if (f.guardFlash > 0) g.lineStyle(3, 0x9dffb4, f.guardFlash / 12).strokeCircle(0, -58, 58);
    if (f.action?.mods.invincible) g.lineStyle(3, 0xfff3a0, 0.8).strokeEllipse(0, -58, 94, 134);
    if (f.buffs.speedFrames > 0) g.fillStyle(0x66ffcc, 0.35).fillEllipse(0, 0, 70, 14);
    if (f.recoveryMode) g.lineStyle(2, 0x7de0ff, 0.7).strokeEllipse(0, 0, 80, 18);
  }
}
