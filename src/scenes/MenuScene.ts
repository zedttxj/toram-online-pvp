import * as Phaser from 'phaser';
import { FLOOR_Y, HEIGHT, WIDTH } from '../config';
import type { Appearance } from '../core/appearance';
import { motionCalm, session } from '../core/session';
import type { ClassId, SubId } from '../core/types';
import { CLASS_FX } from '../data/fx';
import { createMenu, type MenuHandle } from '../menu/menu';
import type { Screen } from '../menu/context';
import { HeroStage } from '../menu/heroStage';
import type { Actor } from '../menu/dom';
import { Animator, type AnimState } from '../render/animation';
import { ReactionTracker, TIMING } from '../render/reactions';
import { buildRig, type Rig } from '../render/rig';
import { type Lit, lightRig } from '../render/lighting/LitRig';
import { drawStars } from '../render/stars';
import { addArena, THEMES, type ThemeId } from '../textures/backdrops';

/** The room a character needs at scale 1, weapon and hat included. */
const BODY = { w: 210, h: 180 };
/** How far above the bottom of its box a character's feet sit, at scale 1. */
const FOOT = 8;
/** The room each kind of portrait needs at scale 1, and how far the neck sits above the bottom. */
const PORTRAITS = { head: { w: 68, h: 84, neck: 30 }, face: { w: 46, h: 44, neck: 6 } };
/** Texture names of the layers on a head. */
const ON_HEAD = /^(hair|face|eye|iris|lash|brow|mouth|marking|complexion|hat|acc-)/;

/** One character on the canvas, following an element of the HTML menu. */
interface Figure {
  key: string;
  actor: Actor;
  rig: Rig;
  lit: Lit;
  stars: Phaser.GameObjects.Graphics;
  /** A light card behind a portrait. */
  card: Phaser.GameObjects.Graphics | null;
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
  private hero!: HeroStage;
  /** Where the arena sits before the parallax shift. */
  private arenaX = 0;
  private orb!: Phaser.GameObjects.Image;
  private front!: Phaser.GameObjects.Image;
  /** Where the moon hangs, in canvas pixels, once it has been placed. */
  private moonAt: { x: number; y: number } | null = null;
  private pointer = 0;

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
    this.hero = new HeroStage(this);
    this.menu ??= createMenu(this.root, (mode) => {
      // Battles are laid out for a fixed size.
      this.scale.setGameSize(WIDTH, HEIGHT);
      this.scene.start(mode);
    });
    this.fit();
    window.addEventListener('resize', this.fit);
    window.addEventListener('pointermove', this.follow);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('resize', this.fit);
      window.removeEventListener('pointermove', this.follow);
      this.figures.forEach((f) => this.remove(f));
      this.figures = [];
    });
    this.menu.open(data.screen ?? 'hub');
  }

  /** Canvas pixels per CSS pixel. */
  private get density(): number {
    return Math.min(2, window.devicePixelRatio || 1);
  }

  private follow = (e: PointerEvent): void => {
    this.pointer = e.clientX / window.innerWidth - 0.5;
  };

  private fit = (): void => {
    const box = this.scale.parent as HTMLElement;
    const w = Math.round(box.clientWidth * this.density);
    const h = Math.round(box.clientHeight * this.density);
    this.scale.setGameSize(w, h);
    this.cameras.resize(w, h);
    // Wider than the window, to drift sideways; tall enough that the sky is never a thin band.
    const s = Math.max((w * 1.1) / WIDTH, (h * 0.55) / FLOOR_Y);
    this.arenaX = (w - WIDTH * s) / 2;
    this.arena.setScale(s).setPosition(this.arenaX, h * 0.8 - FLOOR_Y * s);
    this.moonAt = null;
  };

  private buildArena(): void {
    const before = new Set(this.children.list);
    this.theme = session.theme;
    const { orb, front } = addArena(this, this.theme);
    this.orb = orb;
    this.front = front;
    // Shows above the arena where the floor sits low in a tall window.
    this.cameras.main.setBackgroundColor(THEMES[this.theme].skyTop);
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
    // A section on its way out no longer owns any characters.
    const slots = this.root.hidden ? [] : Array.from(this.root.querySelectorAll<HTMLElement>('[data-actor]'))
      .filter((slot) => !slot.closest('.leaving'));
    let seen = false;
    const spare = new Set(this.figures);
    this.figures = slots.flatMap((slot) => {
      const box = slot.getBoundingClientRect();
      if (box.width < 8 || box.height < 8) return [];
      const json = slot.dataset.actor!;
      const actor = JSON.parse(json) as Actor;
      if (actor.hero) {
        // A layout may leave the hero out.
        if (!box.width) return [];
        seen = true;
        const d = this.density;
        const calm = motionCalm();
        const stand = {
          x: (box.x + box.width / 2) * d,
          y: box.bottom * d,
          // The hero may let a long weapon reach past the box, behind the panels.
          scale: Math.min(4, Math.min(box.width / 150, box.height / BODY.h) * d),
        };
        // Sharp enough for the largest stand this window has, so moving doesn't rebuild textures.
        const top = Math.min(4, Math.ceil((this.scale.height * 0.7 / BODY.h) * 2) / 2);
        stand.y -= FOOT * stand.scale;
        // Brightest where the character is being looked over and changed.
        const studying = !!this.root.querySelector('.chrome:is(.at-character, .at-equipment, .at-appearance)');
        const moon = this.moonAt ?? { x: stand.x + this.scale.width * 0.17, y: this.scale.height * 0.2 };
        this.hero.update(actor, stand, top, studying ? 1 : 0.5, moon, dt, calm);
        return [];
      }
      // Capped, because each shaded character draws textures that grow with its scale.
      const room = actor.portrait ? PORTRAITS[actor.portrait] : BODY;
      const scale = Math.min(actor.portrait ? 8 : 4, Math.round(Math.min(box.width / room.w, box.height / room.h) * this.density * 50) / 50);
      // A redraw of the menu keeps the same character going; a new look builds a new one.
      const key = JSON.stringify([actor.cls, actor.sub, actor.look, actor.anim, actor.flip, actor.dim, actor.bare, actor.portrait, scale, session.theme]);
      let figure = [...spare].find((f) => f.key === key);
      if (figure) spare.delete(figure);
      else figure = this.build(key, actor, scale);
      figure.actor = actor;
      const clip = slot.closest('[data-scroll]')?.getBoundingClientRect();
      const shown = !clip || (box.top >= clip.top - 4 && box.bottom <= clip.bottom + 4);
      const x = (box.x + box.width / 2) * this.density;
      const y = box.bottom * this.density - FOOT * scale;
      const d = this.density;
      figure.card?.clear().setVisible(shown).fillStyle(0x8b86b4)
        .fillRect(box.x * d, box.y * d, box.width * d, box.height * d);
      this.pose(figure, x, y, scale, shown, dt);
      return [figure];
    });
    spare.forEach((f) => this.remove(f));
    if (!seen) this.hero.hide();
    const shift = motionCalm() ? 0 : -this.hero.offset * 0.05 - this.pointer * 18 * this.density;
    const slack = -this.arenaX;
    this.arena.x += (this.arenaX + Phaser.Math.Clamp(shift, -slack, slack) - this.arena.x) * Math.min(1, dt / 12);
    this.ground(dt);
  }

  /** Puts the floor under the character's feet, and the moon up and to their right. */
  private ground(dt: number): void {
    const { width: w, height: h } = this.scale;
    const s = this.arena.scale;
    const hero = this.hero.stand;
    const other = this.figures.find((f) => !f.actor.portrait);
    const floor = hero?.y ?? other?.rig.parts.y ?? h * 0.8;
    this.arena.y = floor - FLOOR_Y * s;
    this.front.y = (h - this.arena.y) / s - HEIGHT;

    const to = {
      x: Phaser.Math.Clamp((hero?.x ?? w * 0.6) + w * 0.17, w * 0.16, w * 0.82),
      y: Phaser.Math.Clamp(floor - h * 0.6, h * 0.13, h * 0.3),
    };
    const t = this.moonAt && !motionCalm() ? Math.min(1, dt / 30) : 1;
    const from = this.moonAt ?? to;
    this.moonAt = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
    this.orb.setPosition((this.moonAt.x - this.arena.x) / s, (this.moonAt.y - this.arena.y) / s)
      .setScale(Math.min(1, (h * 0.2) / (84 * s)));
  }

  private build(key: string, actor: Actor, scale: number): Figure {
    const cls = actor.cls as ClassId;
    const rig = buildRig(this, cls, actor.look as Appearance, undefined, actor.sub as SubId);
    rig.parts.setScale(actor.flip ? -scale : scale, scale).setAlpha(actor.dim ? 0.4 : 1);
    // Portraits are many and large, and the flat art is what's being compared, so they aren't shaded.
    const lit: Lit = actor.portrait ? { view: rig.parts, shaded: false, render: () => {} } : lightRig(this, rig, scale);
    return {
      key, actor, rig, lit, stars: this.add.graphics().setDepth(1),
      card: actor.portrait ? this.add.graphics().setDepth(-1) : null, animator: new Animator(cls),
      reactions: new ReactionTracker(), nonce: actor.react?.nonce ?? 0, demo: 0, drawn: '',
    };
  }

  private remove(f: Figure): void {
    f.stars.destroy();
    f.card?.destroy();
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
    // After posing, which shows and hides the sheathed hilt itself.
    if (actor.bare) {
      // Blades and scabbards would spill over the neighboring tiles.
      for (const [img, , texture] of f.rig.tinted) if (/^(wpn|sub)-|^scabbard$|^hilt-/.test(texture)) img.setVisible(false);
    }
    if (actor.portrait) {
      for (const part of f.rig.parts.list as Phaser.GameObjects.Image[]) {
        if (!ON_HEAD.test(part.texture.key)) part.setVisible(false);
      }
    }
    if (actor.portrait) {
      // Centre the head in the box, whatever the body's height.
      f.rig.parts.setPosition(x, y + (FOOT - PORTRAITS[actor.portrait].neck) * scale - joints.neck.y * scale);
      f.drawn = place;
      return;
    }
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
