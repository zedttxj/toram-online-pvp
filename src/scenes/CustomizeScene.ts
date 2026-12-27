import * as Phaser from 'phaser';
import {
  type Appearance, BULK_SCALES, CLASS_LOOKS, EYE_COLORS, EYE_SHAPES, HAIR_COLORS, HAIR_STYLES, HEIGHT_SCALES,
  MARKINGS, SKIN_TONES,
} from '../core/appearance';
import { lookFor, saveLook, session } from '../core/session';
import {
  ACCESSORIES, CLASS_WARDROBE, choicesFor, COMPLEXIONS, DYES, SET_IDS, SETS, SLOT_NAMES, SLOTS,
  type Wardrobe, wearSet, wornName,
} from '../data/cosmetics';
import { CLASS_FX } from '../data/fx';
import { Animator, type AnimState } from '../render/animation';
import { ReactionTracker, TIMING } from '../render/reactions';
import { buildRig, type Rig } from '../render/rig';
import { type Lit, lightRig } from '../render/lighting/LitRig';
import { drawStars } from '../render/stars';
import { addArena } from '../textures/backdrops';
import { button, label, panel } from '../ui/widgets';

const title = (s: string) => s[0].toUpperCase() + s.slice(1);

const TABS = ['Body', 'Face & Hair', 'Outfit', 'Equipment'] as const;
type Tab = (typeof TABS)[number];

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
  private tab: Tab = 'Body';
  /** What's being tried on. Nothing is saved until confirmed; null means the class default. */
  private draft: Appearance | null = null;

  constructor() {
    super('Customize');
  }

  create(): void {
    this.frame = 0;
    this.demo = 0;
    this.reactions = new ReactionTracker();
    this.animator = new Animator(session.player.cls);
    this.tab = 'Body';
    this.draft = session.look;
    addArena(this, session.theme);
    this.ui = this.add.container(0, 0).setDepth(60);
    this.draw();
    this.input.keyboard!.on('keydown-ENTER', () => this.confirm());
    this.input.keyboard!.on('keydown-ESC', () => this.scene.start('Loadout'));
  }

  private confirm(): void {
    saveLook(this.draft);
    this.scene.start('Loadout');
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
    const look = this.draft ?? CLASS_LOOKS[cls];
    const set = (patch: Partial<Appearance>) => {
      this.draft = { ...look, ...patch };
      this.draw();
    };

    panel(this, this.ui, 12, 8, 1000, 56);
    label(this, this.ui, 32, 20, 'Appearance', 26, '#ffd98a');
    label(this, this.ui, 992, 27, 'Cosmetic only. Your class, weapon and skills stay the same.', 15, '#b9b3d6')
      .setOrigin(1, 0);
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
    TABS.forEach((tab, i) => button(this, this.ui, 460 + i * 152, 104, 144, 42, tab, () => {
      this.tab = tab;
      this.draw();
    }, { selected: tab === this.tab }));

    if (this.tab === 'Outfit') this.drawOutfits(look, set);
    else this.drawRows(look, set);

    button(this, this.ui, 484, 718, 208, 46, 'Use class default', () => {
      this.draft = null;
      this.draw();
    });
    button(this, this.ui, 700, 718, 180, 46, 'Cancel  (Esc)', () => this.scene.start('Loadout'));
    button(this, this.ui, 900, 718, 196, 46, 'Confirm  (Enter)', () => this.confirm(), { primary: true });
  }

  /** The tabs that are a list of labelled rows. */
  private drawRows(look: Appearance, set: (patch: Partial<Appearance>) => void): void {
    let next = 168;
    const row = (name: string, height = 72) => {
      const y = next;
      next += height;
      label(this, this.ui, 388, y - 10, name, 18);
      return y;
    };
    const cycle = <T>(name: string, list: readonly T[], current: T, text: string, pick: (v: T) => void) => {
      const y = row(name);
      const at = list.indexOf(current);
      const go = (d: number) => pick(list[(at + d + list.length) % list.length]);
      button(this, this.ui, 572, y, 52, 46, '<', () => go(-1));
      label(this, this.ui, 730, y, text, 18, '#fff6dd').setOrigin(0.5);
      button(this, this.ui, 888, y, 52, 46, '>', () => go(1));
    };
    /** Eight to a line, wrapping onto more lines. */
    const swatches = (name: string, colors: number[], current: number, pick: (c: number) => void) => {
      const lines = Math.ceil(colors.length / 8);
      const y = row(name, 72 + (lines - 1) * 50);
      colors.forEach((c, n) => this.swatch(572 + (n % 8) * 54, y + Math.floor(n / 8) * 50, c, c === current, () => pick(c)));
    };
    const size = (name: string, scales: number[], current: number, pick: (v: number) => void) => {
      const y = row(name);
      scales.forEach((s, n) => button(this, this.ui, 582 + n * 84, y, 76, 46, `${Math.round(s * 100)}%`,
        () => pick(n), { selected: n === current }));
    };

    if (this.tab === 'Body') {
      swatches('Skin tone', SKIN_TONES, look.skin, (skin) => set({ skin }));
      cycle('Complexion', COMPLEXIONS, look.complexion, title(look.complexion), (complexion) => set({ complexion }));
      size('Height', HEIGHT_SCALES, look.height, (height) => set({ height }));
      size('Build', BULK_SCALES, look.bulk, (bulk) => set({ bulk }));
    } else if (this.tab === 'Face & Hair') {
      cycle('Hairstyle', HAIR_STYLES, look.hairStyle, title(look.hairStyle), (hairStyle) => set({ hairStyle }));
      swatches('Hair color', HAIR_COLORS, look.hairColor, (hairColor) => set({ hairColor }));
      cycle('Eye shape', EYE_SHAPES, look.eyeShape, title(look.eyeShape), (eyeShape) => set({ eyeShape }));
      swatches('Eye color', EYE_COLORS, look.eyeColor, (eyeColor) => set({ eyeColor }));
      cycle('Marking', MARKINGS, look.marking, title(look.marking), (marking) => set({ marking }));
    } else {
      for (const slot of SLOTS) {
        cycle(SLOT_NAMES[slot], choicesFor(slot), look.wear[slot], wornName(look.wear[slot]),
          (worn) => set({ wear: { ...look.wear, [slot]: worn } }));
      }
      cycle('Accessory', ACCESSORIES, look.accessory, title(look.accessory), (accessory) => set({ accessory }));
    }
  }

  /** Whole sets, each shown on the player's own character, and the two dyes. */
  private drawOutfits(look: Appearance, set: (patch: Partial<Appearance>) => void): void {
    const cls = session.player.cls;
    const same = (a: Wardrobe, b: Wardrobe) => SLOTS.every((slot) => a[slot] === b[slot]);
    const choices = [
      { name: 'Class default', wear: CLASS_WARDROBE },
      ...SET_IDS.map((id) => ({ name: SETS[id].name, wear: wearSet(id) })),
    ];
    choices.forEach((choice, i) => {
      const x = 436 + (i % 5) * 126;
      const y = 230 + Math.floor(i / 5) * 184;
      button(this, this.ui, x, y, 118, 176, choice.name, () => set({ wear: choice.wear }),
        { selected: same(look.wear, choice.wear), textY: 70, fontSize: 14 });
      const rig = buildRig(this, cls, { ...look, wear: choice.wear, height: 2, bulk: 2 });
      // Blades and scabbards would spill over the neighboring tiles.
      for (const [img, , key] of rig.tinted) if (/^(wpn|sub)-|^scabbard$|^hilt-/.test(key)) img.setVisible(false);
      rig.parts.setPosition(x - 2, y + 52).setScale(1.15);
      const lit = lightRig(this, rig, 1.15);
      lit.render();
      this.ui.add(lit.view);
    });

    const dyes = (y: number, name: string, current: number | null, pick: (c: number | null) => void) => {
      label(this, this.ui, 388, y - 10, name, 18);
      button(this, this.ui, 538, y, 96, 42, 'Original', () => pick(null), { selected: current === null });
      DYES.forEach((c, n) => this.swatch(620 + n * 48, y, c, c === current, () => pick(c), 40));
    };
    dyes(548, 'Cloth dye', look.clothDye, (clothDye) => set({ clothDye }));
    dyes(606, 'Trim dye', look.trimDye, (trimDye) => set({ trimDye }));
    label(this, this.ui, 388, 648, 'Pick a set here, then swap single pieces under Equipment.', 15, '#b9b3d6');
  }

  private swatch(x: number, y: number, color: number, selected: boolean, onPick: () => void, size = 44): void {
    const box = this.add.rectangle(x, y, size, size, color)
      .setStrokeStyle(selected ? 4 : 1, selected ? 0xffffff : 0xd9b56a)
      .setInteractive({ useHandCursor: true });
    box.on('pointerdown', onPick);
    this.ui.add(box);
  }
}
