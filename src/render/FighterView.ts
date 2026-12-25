import * as Phaser from 'phaser';
import { FLOOR_Y } from '../config';
import type { Fighter } from '../core/Fighter';
import type { ClassId } from '../core/types';
import { inked, isWebGL, paint } from '../textures/paint';
import { PALETTES, type Palette, RIVAL_TRIM } from '../textures/palettes';
import { RIG_H, RIG_W } from '../textures/proceduralTextures';
import { katanaPose } from './katanaPose';
import { CLASS_FX, skillFx, themeFor } from '../data/fx';

interface Rig {
  parts: Phaser.GameObjects.Container;
  /** Image, its base color and its untinted texture key. */
  tinted: [Phaser.GameObjects.Image, number, string][];
  legs: Phaser.GameObjects.Image[];
  cape: Phaser.GameObjects.Image | null;
  weapon: Phaser.GameObjects.Image;
}

/** Assembles the layered character. Also used for menu portraits. */
export function buildRig(scene: Phaser.Scene, cls: ClassId, palette: Palette = PALETTES[cls]): Rig {
  const tinted: Rig['tinted'] = [];
  const layer = (key: string, tint: number) => {
    const img = scene.add.image(0, 0, key).setOrigin(0.5, 1).setDisplaySize(RIG_W, RIG_H);
    tinted.push([img, tint, key]);
    return paint(img, key, tint);
  };
  const legs = [-7, 7].map((x) => scene.add.image(x, -40, 'leg').setOrigin(0.5, 0));
  legs.forEach((l) => tinted.push([l, 0xffffff, 'leg']));
  const capeColor: Partial<Record<ClassId, number>> = { sword: palette.trim, twohand: palette.trim, halberd: palette.cloth, katana: palette.trim };
  const color = capeColor[cls];
  const cape = color === undefined ? null : paint(scene.add.image(-2, -74, 'cape').setOrigin(0.8, 0), 'cape', color);
  if (cape && color !== undefined) {
    // The katana wears a short ribbon rather than a full cape.
    if (cls === 'katana') cape.setScale(0.8, 0.5);
    tinted.push([cape, color, 'cape']);
  }
  const body = [layer(`cloth-${cls}`, palette.cloth), layer(`base-${cls}`, 0xffffff), layer(`trim-${cls}`, palette.trim), layer(`hair-${cls}`, palette.hair)];
  const weapon = scene.add.image(12, -54, `wpn-${cls}`).setOrigin(cls === 'marksman' ? 0.2 : 0.14, 0.5);
  tinted.push([weapon, 0xffffff, `wpn-${cls}`]);
  const parts = scene.add.container(0, 0, [...(cape ? [cape] : []), ...legs, ...body, weapon]);
  return { parts, tinted, legs, cape, weapon };
}

export class FighterView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly aura: Phaser.GameObjects.Graphics;
  private readonly rig: Rig;
  private lastX: number;
  private lastGhost = -1;
  private flashUntil = -1;
  private frame = 0;
  /** Null in Canvas, where filters don't exist. */
  private glow: Phaser.Filters.Glow | null = null;
  private readonly trail: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor(private readonly scene: Phaser.Scene, fighter: Fighter) {
    const id = fighter.def.id;
    const palette = fighter.id === 0 ? PALETTES[id] : { ...PALETTES[id], trim: RIVAL_TRIM };
    this.lastX = fighter.x;
    this.shadow = scene.add.image(fighter.x, FLOOR_Y + 2, 'shadow').setDepth(8);
    this.aura = scene.add.graphics();
    this.rig = buildRig(scene, id, palette);
    this.root = scene.add.container(fighter.x, fighter.y, [this.aura, this.rig.parts]).setDepth(10);

    const theme = themeFor(id, fighter.id);
    this.rig.weapon.enableFilters();
    // `filters` stays null without WebGL, so the blade just renders plain.
    this.glow = this.rig.weapon.filters?.internal.addGlow(theme.edge, 1, 0, 1, false, 8, 12) ?? null;
    this.glow?.setPaddingOverride(null);
    const glowKey = isWebGL(scene) ? 'fxGlow' : inked(scene, 'fxGlow', theme.edge);
    this.trail = scene.add.particles(0, 0, glowKey, {
      emitting: false, frequency: 28, lifespan: 260, speed: { min: 5, max: 30 },
      scale: { start: 0.5, end: 0 }, alpha: { start: 0.6, end: 0 }, blendMode: 'ADD',
      tint: isWebGL(scene) ? theme.edge : 0xffffff,
    }).setDepth(9);
    this.trail.startFollow(this.root, 0, -14);
  }

  /** Brief white silhouette on a strong hit. */
  flash(frames = 5): void {
    this.flashUntil = this.frame + frames;
  }

  /** A fading copy of the current pose, left where the fighter stood. */
  private ghost(f: Fighter, x: number, color: number, alpha: number): void {
    const copy = buildRig(this.scene, f.def.id);
    copy.weapon.rotation = this.rig.weapon.rotation;
    copy.legs.forEach((leg, i) => (leg.rotation = this.rig.legs[i].rotation));
    for (const [img, , key] of copy.tinted) paint(img, key, color, true);
    copy.parts.setPosition(x + this.rig.parts.x * f.facing, f.y + this.rig.parts.y).setScale(f.facing, 1).setAlpha(alpha).setDepth(9);
    this.scene.tweens.add({ targets: copy.parts, alpha: 0, duration: 230, onComplete: () => copy.parts.destroy(true) });
  }

  private attackFx(f: Fighter, frame: number, previousX: number): void {
    const a = f.action;
    const theme = themeFor(f.def.id, f.id, a?.def.id ?? null);
    const fx = skillFx(a?.def.id ?? null);
    const windup = !!a && a.def.damage > 0 && a.frame < a.def.startup;
    const heavy = !!a && (!!fx.heavy || a.mods.punishFrames > 0);

    if (this.glow) {
      this.glow.color = theme.edge;
      const charge = windup ? 2 + (a!.frame / a!.def.startup) * (heavy ? 8 : 4) : 0;
      const idle = CLASS_FX[f.def.id].idleGlow;
      this.glow.outerStrength = f.deflecting ? 7 : a ? Math.max(charge, 3) : f.autoSwing > 0 ? 3 : idle;
      // Skip the filter pass entirely when there's nothing to draw.
      this.glow.setActive(this.glow.outerStrength > 0);
    }
    // Heavy and Smite windups pulse the blade and ribbon.
    if (windup && heavy && frame % 8 < 4) {
      paint(this.rig.weapon, `wpn-${f.def.id}`, theme.edge);
      if (this.rig.cape) paint(this.rig.cape, 'cape', theme.edge);
    }

    const jumped = Math.abs(f.x - previousX) > 60;
    const lunging = !!a && !!fx.lunge && a.frame >= a.def.startup && a.frame < a.def.startup + 10;
    const dashing = f.dodge > 8;
    if (isWebGL(this.scene)) this.trail.particleTint = theme.edge;
    else this.trail.setTexture(inked(this.scene, 'fxGlow', theme.edge));
    // The Katana leaves a trail when walking; others only when dashing or hasted.
    const brisk = f.def.id === 'katana' || f.buffs.speedFrames > 0;
    const running = brisk && Math.abs(f.x - previousX) > 3 && f.grounded;
    this.trail.emitting = f.hp > 0 && (dashing || lunging || running);
    if (jumped) {
      // Teleport: a row of echoes from where we left to where we arrived.
      for (let i = 0; i < 4; i++) this.ghost(f, previousX + ((f.x - previousX) * i) / 4, theme.edge, 0.2 + i * 0.12);
    } else if ((dashing || lunging) && frame !== this.lastGhost && frame % (lunging ? 2 : 4) === 0) {
      this.lastGhost = frame;
      this.ghost(f, lunging ? f.x - f.facing * 24 : f.x, theme.edge, 0.45);
    }
  }

  sync(f: Fighter, frame: number): void {
    const previousX = this.lastX;
    const moving = Math.abs(f.x - previousX) > 0.6 && f.grounded;
    this.lastX = f.x;
    this.frame = frame;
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
    const katana = f.def.id === 'katana' ? katanaPose(f) : null;
    rig.weapon.rotation = katana?.blade ?? angle;
    rig.parts.x = katana?.lean ?? lean;
    rig.parts.y = (katana?.drop ?? 0) + (!moving && !a ? Math.sin(frame / 22 + f.id) * 1.5 : 0);
    const step = moving ? Math.sin(frame / 4) * 0.55 : 0;
    rig.legs[0].rotation = step;
    rig.legs[1].rotation = -step;
    if (rig.cape) rig.cape.rotation = (moving || f.dodge > 0 ? 0.55 : 0.08) + Math.sin(frame / 14) * 0.07;

    const wash = f.stun > 0 ? 0xff8888 : f.poison ? 0x99ff88 : null;
    const flashing = frame < this.flashUntil;
    for (const [img, tint, key] of rig.tinted) paint(img, key, flashing ? 0xffffff : (wash ?? tint), flashing);
    this.attackFx(f, frame, previousX);
    this.root.alpha = f.invulnerable && frame % 6 < 3 ? 0.4 : 1;
    this.root.angle = f.hp <= 0 ? -85 * f.facing : 0;

    const g = this.aura.clear();
    if (f.deflecting) g.lineStyle(5, 0xffffff, 0.9).strokeCircle(0, -58, 64);
    if (f.blocking) g.fillStyle(0x6fb7ff, 0.3).fillEllipse(32, -58, 26, 120);
    if (f.guardFlash > 0) g.lineStyle(3, 0x9dffb4, f.guardFlash / 12).strokeCircle(0, -58, 58);
    if (f.action?.mods.invincible) g.lineStyle(3, 0xfff3a0, 0.8).strokeEllipse(0, -58, 94, 134);
    if (f.buffs.speedFrames > 0) g.fillStyle(0x66ffcc, 0.35).fillEllipse(0, 0, 70, 14);
    if (f.buffs.mpFrames > 0) g.lineStyle(2, 0x4aa8ff, 0.5 + Math.sin(frame / 8) * 0.3).strokeCircle(0, -112, 9);
    if (f.recoveryMode) g.lineStyle(2, 0x7de0ff, 0.7).strokeEllipse(0, 0, 80, 18);
  }
}
