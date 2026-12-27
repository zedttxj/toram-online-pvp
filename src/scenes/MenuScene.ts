import * as Phaser from 'phaser';
import { FLOOR_Y, HEIGHT, WIDTH } from '../config';
import type { Appearance } from '../core/appearance';
import { session } from '../core/session';
import type { ClassId, SubId } from '../core/types';
import { CLASS_FX } from '../data/fx';
import { createMenu, type MenuHandle } from '../menu/menu';
import type { Screen } from '../menu/context';
import type { Actor } from '../menu/dom';
import { Animator, type AnimState } from '../render/animation';
import { ReactionTracker, TIMING } from '../render/reactions';
import { buildRig, type Rig } from '../render/rig';
import { type Lit, lightRig } from '../render/lighting/LitRig';
import { drawStars } from '../render/stars';
import { addArena, type ThemeId } from '../textures/backdrops';

/** The room a character needs at scale 1, weapon and hat included. */
const BODY = { w: 210, h: 180 };
/** How far above the bottom of its box a character's feet sit, at scale 1. */
const FOOT = 8;

/** One character on the canvas, following an element of the HTML menu. */
interface Figure {
  key: string;
  actor: Actor;
  rig: Rig;
  lit: Lit;
  stars: Phaser.GameObjects.Graphics;
  animator: Animator;
  reactions: ReactionTracker;
  nonce: number;
  demo: number;
  drawn: string;
}

/**
 * The canvas behind the HTML menus: the arena and the characters. While it runs,
 * the game is as large as the window, so menus can lay out for any screen.
 */
export class MenuScene extends Phaser.Scene {
  private menu?: MenuHandle;
  private root!: HTMLElement;
  private figures: Figure[] = [];
  private arena!: Phaser.GameObjects.Container;
  private theme!: ThemeId;
  private frame = 0;

  constructor() {
    super('Menu');
  }

  create(data: { screen?: Screen }): void {
    this.frame = 0;
    this.figures = [];
    this.root = document.getElementById('menu')!;
    // A battle captures Space, Tab and the arrows; menus need them back.
    this.input.keyboard!.clearCaptures();
    this.buildArena();
    this.menu ??= createMenu(this.root, (mode) => {
      // Battles are laid out for a fixed size.
      this.scale.setGameSize(WIDTH, HEIGHT);
      this.scene.start(mode);
    });
    this.fit();
    window.addEventListener('resize', this.fit);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('resize', this.fit);
      this.figures.forEach((f) => this.remove(f));
      this.figures = [];
    });
    this.menu.open(data.screen ?? 'hub');
  }

  /** Canvas pixels per CSS pixel. */
  private get density(): number {
    return Math.min(2, window.devicePixelRatio || 1);
  }

  private fit = (): void => {
    const box = this.scale.parent as HTMLElement;
    const w = Math.round(box.clientWidth * this.density);
    const h = Math.round(box.clientHeight * this.density);
    this.scale.setGameSize(w, h);
    this.cameras.resize(w, h);
    // Cover the window, keeping the floor at the bottom.
    const s = Math.max(w / WIDTH, h / HEIGHT);
    this.arena.setScale(s).setPosition((w - WIDTH * s) / 2, h - FLOOR_Y * s - Math.min((HEIGHT - FLOOR_Y) * s, h * 0.14));
  };

  private buildArena(): void {
    const before = new Set(this.children.list);
    this.theme = session.theme;
    addArena(this, this.theme);
    const added = this.children.list.filter((o) => !before.has(o)) as (Phaser.GameObjects.GameObject & { depth: number })[];
    this.arena = this.add.container(0, 0, added.sort((a, b) => a.depth - b.depth)).setDepth(-10);
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(4, (delta * 60) / 1000);
    this.frame += dt;
    if (this.theme !== session.theme) {
      // Its mist and motes drift on endless tweens.
      this.tweens.killTweensOf(this.arena.list);
      this.arena.destroy();
      this.buildArena();
      this.fit();
    }
    const slots = this.root.hidden ? [] : Array.from(this.root.querySelectorAll<HTMLElement>('[data-actor]'));
    const spare = new Set(this.figures);
    this.figures = slots.flatMap((slot) => {
      const box = slot.getBoundingClientRect();
      if (box.width < 8 || box.height < 8) return [];
      const json = slot.dataset.actor!;
      const actor = JSON.parse(json) as Actor;
      // Capped, because each shaded character draws textures that grow with its scale.
      const scale = Math.min(4, Math.round(Math.min(box.width / BODY.w, box.height / BODY.h) * this.density * 50) / 50);
      // A redraw of the menu keeps the same character going; a new look builds a new one.
      const key = JSON.stringify([actor.cls, actor.sub, actor.look, actor.anim, actor.flip, actor.dim, actor.bare, scale, session.theme]);
      let figure = [...spare].find((f) => f.key === key);
      if (figure) spare.delete(figure);
      else figure = this.build(key, actor, scale);
      figure.actor = actor;
      const clip = slot.closest('[data-scroll]')?.getBoundingClientRect();
      const shown = !clip || (box.top >= clip.top - 4 && box.bottom <= clip.bottom + 4);
      const x = (box.x + box.width / 2) * this.density;
      const y = box.bottom * this.density - FOOT * scale;
      this.pose(figure, x, y, scale, shown, dt);
      return [figure];
    });
    spare.forEach((f) => this.remove(f));
  }

  private build(key: string, actor: Actor, scale: number): Figure {
    const cls = actor.cls as ClassId;
    const rig = buildRig(this, cls, actor.look as Appearance, undefined, actor.sub as SubId);
    if (actor.bare) {
      // Blades and scabbards would spill over the neighboring tiles.
      for (const [img, , texture] of rig.tinted) if (/^(wpn|sub)-|^scabbard$|^hilt-/.test(texture)) img.setVisible(false);
    }
    rig.parts.setScale(actor.flip ? -scale : scale, scale).setAlpha(actor.dim ? 0.4 : 1);
    const lit = lightRig(this, rig, scale);
    return {
      key, actor, rig, lit, stars: this.add.graphics().setDepth(1), animator: new Animator(cls),
      reactions: new ReactionTracker(), nonce: actor.react?.nonce ?? 0, demo: 0, drawn: '',
    };
  }

  private remove(f: Figure): void {
    f.stars.destroy();
    // A shaded figure's picture cleans up its own rig.
    f.lit.view.destroy();
  }

  private pose(f: Figure, x: number, y: number, scale: number, shown: boolean, dt: number): void {
    const { actor } = f;
    const flip = actor.flip ? -1 : 1;
    f.lit.view.setVisible(shown);
    f.rig.parts.setVisible(shown);
    const place = `${x},${y},${shown}`;
    if (actor.anim === 'still' && f.drawn === place) return;

    if (actor.react && actor.react.nonce !== f.nonce) {
      f.nonce = actor.react.nonce;
      f.reactions = new ReactionTracker();
      f.demo = { flinch: 0, stun: 300, tumble: TIMING.fall + 180 + TIMING.rise }[actor.react.kind];
      if (actor.react.kind === 'flinch') f.reactions.hit();
      if (actor.react.kind === 'tumble') f.reactions.knockDown();
    }
    /** The preview loops idle, run, combo and jump to show that any look animates. */
    const phase = actor.anim === 'demo' ? Math.floor(this.frame / 110) % 4 : 0;
    const t = this.frame % 110;
    f.demo = Math.max(0, f.demo - dt);
    const reaction = f.reactions.update({ stun: Math.ceil(f.demo), busy: false }, dt);
    const idle = f.demo > 0 || reaction !== null;
    const state: AnimState = {
      cls: actor.cls as ClassId, dual: actor.sub === 'dualsword', moved: phase === 1 ? 4.5 * dt : 0,
      grounded: phase !== 3 || t > 60, vy: t < 30 ? -1 : 1,
      attack: phase === 2 && t > 20 && t < 80
        ? { id: 'preview', style: CLASS_FX[actor.cls as ClassId].auto, frame: t - 20, startup: 16, active: 24, recovery: 20, hits: 2 }
        : null,
      autoSwing: 0, blocking: false, dodging: false, dead: false, reaction,
    };
    if (idle) Object.assign(state, { moved: 0, grounded: true, attack: null });
    const { pose, tilt = 0 } = f.animator.update(state, dt);
    const joints = f.rig.apply(pose, this.frame, state.moved / Math.max(dt, 0.5));
    // Shrink and recentre while lying down, so the body stays inside its box.
    const size = scale * (1 - tilt * 0.38);
    for (const layer of [f.rig.parts, f.stars]) {
      layer.setPosition(x + flip * 52 * scale * tilt, y).setScale(flip * size, size).setAngle(-85 * flip * tilt);
    }
    f.lit.render({ mirrored: actor.flip });
    f.stars.clear();
    if (shown && reaction?.kind === 'stun') drawStars(f.stars, joints.neck, this.frame);
    f.drawn = place;
  }
}
