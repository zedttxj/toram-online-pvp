import * as Phaser from 'phaser';
import type { Fighter } from '../core/Fighter';
import { lookFor } from '../core/session';
import { Animator } from '../render/animation';
import { buildRig, type Rig } from '../render/rig';

/** Texture names of the layers on a head. */
const ON_HEAD = /^(hair|face|eye|iris|lash|brow|mouth|marking|complexion|hat|acc-)/;
/** The room a head needs at scale 1. */
const HEAD = 46;

/**
 * Each fighter's head inside their status panel. The panels are HTML over the
 * canvas, so the heads are placed in the arena wherever the camera will draw
 * them under their frames.
 */
export class Portraits {
  private readonly heads: { rig: Rig; neck: number }[];

  constructor(scene: Phaser.Scene, fighters: readonly Fighter[]) {
    this.heads = fighters.map((f) => {
      const rig = buildRig(scene, f.def.id, lookFor(f.id, f.def.id), undefined, f.loadout.sub);
      const { pose } = new Animator(f.def.id).update({
        cls: f.def.id, dual: false, moved: 0, grounded: true, vy: 0, attack: null, autoSwing: 0,
        blocking: false, dodging: false, dead: false, reaction: null,
      }, 1);
      const joints = rig.apply(pose, 0, 0);
      for (const part of rig.parts.list as Phaser.GameObjects.Image[]) {
        if (!ON_HEAD.test(part.texture.key)) part.setVisible(false);
      }
      rig.parts.setDepth(54);
      return { rig, neck: joints.neck.y };
    });
  }

  /** `frames` are the portrait frames on screen, in CSS pixels. */
  sync(camera: Phaser.Cameras.Scene2D.Camera, frames: DOMRect[], density: number): void {
    this.heads.forEach(({ rig, neck }, i) => {
      const box = frames[i];
      // Screen pixel to arena position, ignoring shake, so a head stays in its frame's place.
      const zoom = camera.zoom;
      const x = camera.scrollX + camera.width / 2 + ((box.x + box.width / 2) * density - camera.x - camera.width / 2) / zoom;
      const y = camera.scrollY + camera.height / 2 + ((box.y + box.height * 0.82) * density - camera.y - camera.height / 2) / zoom;
      const scale = (box.width * density) / HEAD / zoom;
      rig.parts.setScale(i === 1 ? -scale : scale, scale).setPosition(x, y - neck * scale);
    });
  }
}
