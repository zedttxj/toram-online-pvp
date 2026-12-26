import * as Phaser from 'phaser';
import {
  type Appearance, BULK_SCALES, EYE_COLORS, EYE_SHAPES, HAIR_COLORS, HAIR_STYLES, HEIGHT_SCALES,
  MARKINGS, SKIN_TONES,
} from '../core/appearance';
import { lookFor, saveLook, session } from '../core/session';
import { CLASS_FX } from '../data/fx';
import { Animator, type AnimState } from '../render/animation';
import { ReactionTracker, TIMING } from '../render/reactions';
import { buildRig, type Rig } from '../render/rig';
import { type Lit, lightRig } from '../render/lighting/LitRig';
import { drawStars } from '../render/stars';
import { addArena } from '../textures/backdrops';
import { button, label, panel } from '../ui/widgets';

const title = (s: string) => s[0].toUpperCase() + s.slice(1);

export class CustomizeScene extends Phaser.Scene {
  private ui!: Phaser.GameObjects.Container;
  private rig!: Rig;
  private lit!: Lit;
  private animator!: Animator;
  private frame = 0;
  private stars!: Phaser.GameObjects.Graphics;
  private reactions = new ReactionTracker();
  /** Frames left of the reaction being previewed. */
  private demo = 0;

  constructor() {
    super('Customize');
  }

  create(): void {
    this.frame = 0;
    this.demo = 0;
    this.reactions = new ReactionTracker();
    this.animator = new Animator(session.player.cls);
    addArena(this, session.theme);
    this.ui = this.add.container(0, 0).setDepth(60);
    this.draw();
    const back = () => this.scene.start('Loadout');
    this.input.keyboard!.on('keydown-ENTER', back);
    this.input.keyboard!.on('keydown-ESC', back);
  }

  /** The preview loops idle, run, combo and jump to show that any look animates. */
  update(_time: number, delta: number): void {
    const dt = Math.min(4, (delta * 60) / 1000);
    this.frame += dt;
    const phase = Math.floor(this.frame / 110) % 4;
    const t = this.frame % 110;
    this.demo = Math.max(0, this.demo - dt);
    const reaction = this.reactions.update({ stun: Math.ceil(this.demo), busy: false }, dt);
    const idle = this.demo > 0 || reaction !== null;
    const state: AnimState = {
      cls: session.player.cls, dual: session.player.sub === 'dualsword', moved: phase === 1 ? 4.5 * dt : 0, grounded: phase !== 3 || t > 60, vy: t < 30 ? -1 : 1,
      attack: phase === 2 && t > 20 && t < 80
        ? { id: 'preview', style: CLASS_FX[session.player.cls].auto, frame: t - 20, startup: 16, active: 24, recovery: 20, hits: 2 }
        : null,
      autoSwing: 0, blocking: false, dodging: false, dead: false, reaction,
    };
    if (idle) Object.assign(state, { moved: 0, grounded: true, attack: null });
    const { pose, tilt = 0 } = this.animator.update(state, dt);
    const joints = this.rig.apply(pose, this.frame, state.moved / Math.max(dt, 0.5));
    // Shrink and recentre while lying down, so the body stays inside its panel.
    const scale = 2.6 - tilt;
    for (const layer of [this.rig.parts, this.stars]) {
      layer.setPosition(150 + 135 * tilt, 560).setScale(scale).setAngle(-85 * tilt);
    }
    this.lit.render();
    this.stars.clear();
    if (reaction?.kind === 'stun') drawStars(this.stars, joints.neck, this.frame);
  }

  /** Plays a reaction at the lengths the animation issue asks for. */
  private preview(kind: 'flinch' | 'stun' | 'tumble'): void {
    this.reactions = new ReactionTracker();
    this.demo = { flinch: 0, stun: 300, tumble: TIMING.fall + 180 + TIMING.rise }[kind];
    if (kind === 'flinch') this.reactions.hit();
    if (kind === 'tumble') this.reactions.knockDown();
  }

  private draw(): void {
    this.ui.removeAll(true);
    const cls = session.player.cls;
    const look = lookFor(0, cls);
    const set = (patch: Partial<Appearance>) => {
      saveLook({ ...look, ...patch });
      this.draw();
    };

    panel(this, this.ui, 12, 8, 1000, 56);
    label(this, this.ui, 32, 20, 'Appearance', 26, '#ffd98a');
    panel(this, this.ui, 12, 72, 340, 680);
    this.rig = buildRig(this, cls, look, undefined, session.player.sub);
    this.rig.parts.setPosition(150, 560).setScale(2.6);
    this.stars = this.add.graphics();
    this.lit = lightRig(this, this.rig, 2.6);
    this.lit.render();
    this.ui.add([this.lit.view, this.stars]);
    (['flinch', 'stun', 'tumble'] as const).forEach((kind, i) =>
      button(this, this.ui, 72 + i * 110, 718, 100, 46, title(kind), () => this.preview(kind)));

    panel(this, this.ui, 364, 72, 648, 680);
    const row = (i: number, name: string) => {
      const y = 112 + i * 76;
      label(this, this.ui, 388, y - 10, name, 18);
      return y;
    };
    const cycle = <T>(i: number, name: string, list: readonly T[], current: T, text: string, pick: (v: T) => void) => {
      const y = row(i, name);
      const at = list.indexOf(current);
      const go = (d: number) => pick(list[(at + d + list.length) % list.length]);
      button(this, this.ui, 572, y, 52, 46, '<', () => go(-1));
      label(this, this.ui, 730, y, text, 18, '#fff6dd').setOrigin(0.5);
      button(this, this.ui, 888, y, 52, 46, '>', () => go(1));
    };
    const swatches = (i: number, name: string, colors: number[], current: number, pick: (c: number) => void) => {
      const y = row(i, name);
      colors.forEach((c, n) => {
        const x = 572 + n * 54;
        const box = this.add.rectangle(x, y, 44, 44, c)
          .setStrokeStyle(c === current ? 4 : 1, c === current ? 0xffffff : 0xd9b56a)
          .setInteractive({ useHandCursor: true });
        box.on('pointerdown', () => pick(c));
        this.ui.add(box);
      });
    };
    const size = (i: number, name: string, scales: number[], current: number, pick: (v: number) => void) => {
      const y = row(i, name);
      scales.forEach((s, n) => button(this, this.ui, 582 + n * 84, y, 76, 46, `${Math.round(s * 100)}%`,
        () => pick(n), { selected: n === current }));
    };

    cycle(0, 'Hairstyle', HAIR_STYLES, look.hairStyle, title(look.hairStyle), (hairStyle) => set({ hairStyle }));
    swatches(1, 'Hair color', HAIR_COLORS, look.hairColor, (hairColor) => set({ hairColor }));
    cycle(2, 'Eye shape', EYE_SHAPES, look.eyeShape, title(look.eyeShape), (eyeShape) => set({ eyeShape }));
    swatches(3, 'Eye color', EYE_COLORS, look.eyeColor, (eyeColor) => set({ eyeColor }));
    cycle(4, 'Marking', MARKINGS, look.marking, title(look.marking), (marking) => set({ marking }));
    swatches(5, 'Skin tone', SKIN_TONES, look.skin, (skin) => set({ skin }));
    size(6, 'Height', HEIGHT_SCALES, look.height, (height) => set({ height }));
    size(7, 'Build', BULK_SCALES, look.bulk, (bulk) => set({ bulk }));

    button(this, this.ui, 500, 718, 220, 46, 'Use class default', () => {
      saveLook(null);
      this.draw();
    });
    button(this, this.ui, 850, 718, 280, 46, 'Done  (Enter)', () => this.scene.start('Loadout'), { primary: true });
  }
}
