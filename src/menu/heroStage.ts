import * as Phaser from 'phaser';
import type { Appearance } from '../core/appearance';
import { session } from '../core/session';
import type { ClassId, SubId } from '../core/types';
import { CLASS_FX, skillFx } from '../data/fx';
import { SKILLS } from '../data/skills';
import { Animator, type AnimState } from '../render/animation';
import { type Lit, lightRig } from '../render/lighting/LitRig';
import { menuIdle } from '../render/menuIdle';
import { ReactionTracker, TIMING } from '../render/reactions';
import { buildRig, type Rig } from '../render/rig';
import { drawStars } from '../render/stars';
import { subVisual } from '../render/subVisuals';
import type { Actor } from './dom';
import { Moonlight } from './moonlight';

/** Where the menu wants the character: its feet, in canvas pixels, and its size. */
export interface Stand {
  x: number;
  y: number;
  scale: number;
}

type Attack = NonNullable<AnimState['attack']> & { total: number; draws: boolean };
interface Mote { x: number; y: number; vx: number; vy: number; life: number; size: number }

/**
 * The one character who stays on screen as the menu changes. Instead of being
 * redrawn for each section, it walks and grows from one stand to the next.
 */
export class HeroStage {
  private rig?: Rig;
  private lit?: Lit;
  private animator!: Animator;
  private reactions = new ReactionTracker();
  private key = '';
  private kit = '';
  /** The largest scale the current textures can show. */
  private top = 0;
  private at: Stand | null = null;
  private actor!: Actor;
  private react = 0;
  private performed = 0;
  private queue: string[] = [];
  private attack: Attack | null = null;
  private stun = 0;
  private clock = 0;
  private appear = 0;
  private motes: Mote[] = [];
  private readonly moon: Moonlight;
  private readonly glow: Phaser.GameObjects.Graphics;
  private readonly sigil: Phaser.GameObjects.Container;
  private readonly rune: Phaser.GameObjects.Image;
  private readonly arc: Phaser.GameObjects.Image;
  private readonly sparks: Phaser.GameObjects.Graphics;
  private readonly stars: Phaser.GameObjects.Graphics;

  constructor(private readonly scene: Phaser.Scene) {
    this.moon = new Moonlight(scene);
    this.glow = scene.add.graphics().setDepth(-3).setBlendMode(Phaser.BlendModes.ADD);
    // The rune turns inside a flattened container, so it lies on the floor.
    this.rune = scene.add.image(0, 0, 'fxRune').setBlendMode(Phaser.BlendModes.ADD);
    this.sigil = scene.add.container(0, 0, [this.rune]).setDepth(-2);
    this.arc = scene.add.image(0, 0, 'fxArc').setDepth(1).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    this.sparks = scene.add.graphics().setDepth(1).setBlendMode(Phaser.BlendModes.ADD);
    this.stars = scene.add.graphics().setDepth(2);
    this.hide();
  }

  /** How far the character stands from the middle of the screen, for the backdrop's parallax. */
  get offset(): number {
    return this.at ? this.at.x - this.scene.scale.width / 2 : 0;
  }

  /** Where the character stands, once it is on screen. */
  get stand(): Readonly<Stand> | null {
    return this.at;
  }

  hide(): void {
    this.at = null;
    this.attack = null;
    this.queue = [];
    this.moon.hide();
    this.lit?.view.setVisible(false);
    this.rig?.parts.setVisible(false);
    for (const layer of [this.glow, this.sigil, this.arc, this.sparks, this.stars]) layer.setVisible(false);
  }

  /** `top` is the largest scale this window can ask for; `moonlight` runs from 0 to 1, falling from `moon`. */
  update(actor: Actor, to: Stand, top: number, moonlight: number, moon: { x: number; y: number }, dt: number, calm: boolean): void {
    this.actor = actor;
    this.dress(top);
    const rig = this.rig!;
    const lit = this.lit!;
    const want = { ...to, scale: Math.min(to.scale, this.top) };
    const first = !this.at;
    const from = this.at ?? want;
    const t = first || calm ? 1 : 1 - Math.exp(-dt / 11);
    const at = {
      x: from.x + (want.x - from.x) * t,
      y: from.y + (want.y - from.y) * t,
      scale: from.scale + (want.scale - from.scale) * t,
    };
    this.at = at;
    this.clock += dt / 60;

    // Sideways travel is walked, not slid.
    const step = (at.x - from.x) / at.scale;
    const walking = Math.abs(step) > 0.5 && !this.attack;
    const facing = walking ? Math.sign(step) : 1;
    const moved = walking ? Math.min(5, Math.abs(step) + 1) * dt : 0;

    if (actor.react && actor.react.nonce !== this.react) {
      this.react = actor.react.nonce;
      this.reactions = new ReactionTracker();
      this.stun = { flinch: 0, stun: 300, tumble: TIMING.fall + 180 + TIMING.rise }[actor.react.kind];
      if (actor.react.kind === 'flinch') this.reactions.hit();
      if (actor.react.kind === 'tumble') this.reactions.knockDown();
    }
    if (actor.perform && actor.perform.nonce !== this.performed) {
      this.performed = actor.perform.nonce;
      this.queue = [...actor.perform.skills];
      this.attack = null;
    }
    if (!this.attack && this.queue.length) this.attack = this.move(this.queue.shift()!);
    this.stun = Math.max(0, this.stun - dt);
    const reaction = this.reactions.update({ stun: Math.ceil(this.stun), busy: false }, dt);

    /** The appearance preview loops idle, run and attack, to show that any look animates. */
    const phase = actor.anim === 'demo' && !this.attack ? Math.floor(this.clock / 1.8) % 3 : 0;
    const cls = actor.cls as ClassId;
    const state: AnimState = {
      cls, dual: actor.sub === 'dualsword', moved: phase === 1 ? 4.5 * dt : moved, grounded: true, vy: 0,
      attack: this.attack ?? (phase === 2
        ? { id: 'preview', style: CLASS_FX[cls].auto, frame: (this.clock % 1.8) * 40, startup: 16, active: 24, recovery: 20, hits: 2 }
        : null),
      autoSwing: 0, blocking: false, dodging: false, dead: false, reaction,
      drawsSub: this.attack?.draws,
    };
    if (reaction) Object.assign(state, { moved: 0, attack: null });
    if (this.attack) {
      this.attack.frame += dt;
      if (this.attack.frame >= this.attack.total) this.attack = null;
    }

    const posed = this.animator.update(state, dt);
    const tilt = posed.tilt ?? 0;
    const still = !state.attack && !state.moved && !reaction && !calm;
    const pose = still ? menuIdle(posed.pose, this.clock) : posed.pose;
    const size = at.scale * (1 - tilt * 0.38);
    this.appear = Math.max(0, this.appear - dt / 24);
    rig.parts.setVisible(true).setScale(facing * size, size).setAlpha(1 - this.appear)
      .setPosition(at.x + 52 * at.scale * tilt, at.y).setAngle(-85 * tilt);
    const joints = rig.apply(pose, this.clock * 60, moved / Math.max(dt, 0.5));
    lit.view.setVisible(true);
    const theme = CLASS_FX[cls].theme;
    const level = this.moon.update(at.x, at.y, at.scale, moon, moonlight, this.clock, dt, calm);
    const tilted = Math.atan2(moon.x - at.x, at.y - moon.y);
    lit.render({
      mirrored: facing < 0,
      glow: { color: theme.edge, strength: this.appear },
      // The same moon lights the character from above, on the side the shaft comes from.
      lights: [{ x: at.x + Math.sin(tilted) * 145 * at.scale, y: at.y - Math.cos(tilted) * 145 * at.scale, color: 0xbcdcff, power: 1.5 * level, radius: 190 * at.scale }],
    });

    this.stars.clear().setVisible(true).setPosition(at.x, at.y).setScale(facing * size, size);
    if (reaction?.kind === 'stun') drawStars(this.stars, joints.neck, this.clock * 60);
    this.ground(at, theme.edge);
    this.slash(at, facing, theme.core);
    this.drift(at, theme.edge, dt, calm);
  }

  /** The skill, or the class's plain attack, as the combat animator plays it. */
  private move(skill: string): Attack {
    const s = SKILLS[skill];
    const cls = this.actor.cls as ClassId;
    const visual = subVisual(cls, this.actor.sub as SubId);
    const startup = s?.startup ?? 14;
    const active = Math.max(8, s?.active ?? 16);
    const recovery = s?.recovery ?? 18;
    return {
      id: s ? skill : 'preview', style: (s && skillFx(skill).style) || CLASS_FX[cls].auto,
      frame: 0, startup, active, recovery, hits: s?.hits || 1, total: startup + active + recovery,
      draws: !!s && visual?.kind === 'drawn' && visual.drawFor.includes(skill),
    };
  }

  private dress(top: number): void {
    const { cls, sub, look } = this.actor;
    const key = JSON.stringify([cls, sub, look, session.theme]);
    if (key === this.key && top <= this.top) return;
    // A new class or weapon arrives with a burst of light; a new hair color doesn't.
    const kit = `${cls}/${sub}`;
    if (this.kit && kit !== this.kit) {
      this.appear = 1;
      this.burst(CLASS_FX[cls as ClassId].theme.edge);
      this.attack = null;
      this.queue = [];
    }
    this.lit?.view.destroy();
    this.rig = buildRig(this.scene, cls as ClassId, look as Appearance, undefined, sub as SubId);
    this.top = Math.max(top, this.top);
    this.lit = lightRig(this.scene, this.rig, this.top);
    this.animator = new Animator(cls as ClassId);
    this.key = key;
    this.kit = kit;
  }

  private ground(at: Stand, color: number): void {
    const pulse = 0.55 + Math.sin(this.clock * 1.6) * 0.12;
    this.glow.clear().setVisible(true);
    for (let i = 6; i > 0; i--) this.glow.fillStyle(color, 0.04).fillEllipse(at.x, at.y, i * 34 * at.scale, i * 8 * at.scale);
    this.sigil.setVisible(true).setPosition(at.x, at.y).setScale(at.scale, at.scale * 0.24);
    this.rune.setDisplaySize(150, 150).setRotation(this.clock * 0.25).setTint(color).setAlpha(pulse);
  }

  /** A glowing arc while the blade is cutting. */
  private slash(at: Stand, facing: number, color: number): void {
    const a = this.attack;
    const t = a ? a.frame - a.startup : -1;
    if (!a || t < 0 || t > a.active + 6) {
      this.arc.setVisible(false);
      return;
    }
    const length = a.active / Math.max(1, a.hits);
    const p = (t % length) / length;
    const flip = Math.floor(t / length) % 2 ? -1 : 1;
    this.arc.setVisible(true).setTint(color)
      .setPosition(at.x + facing * 22 * at.scale, at.y - 55 * at.scale)
      .setDisplaySize(140 * at.scale, 140 * at.scale)
      .setFlip(facing < 0, flip < 0)
      .setRotation(facing * flip * (-0.9 + p * 1.6))
      .setAlpha(t > a.active ? 1 - (t - a.active) / 6 : Math.min(1, 0.3 + Math.sin(p * Math.PI)));
  }

  private burst(color: number): void {
    if (!this.at) return;
    const { x, y, scale } = this.at;
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * Math.PI * 2;
      this.motes.push({ x: x + Math.cos(a) * 20 * scale, y: y - Math.random() * 100 * scale, vx: Math.cos(a) * 1.4, vy: -Math.random() * 2.2, life: 1, size: 1 + Math.random() * 2.5 });
    }
    this.sparks.fillStyle(color);
  }

  /** Motes of the class color rising around the character. */
  private drift(at: Stand, color: number, dt: number, calm: boolean): void {
    if (!calm && Math.random() < 0.15 * dt) {
      this.motes.push({ x: at.x + (Math.random() - 0.5) * 150 * at.scale, y: at.y - 4, vx: (Math.random() - 0.5) * 0.3, vy: -0.4 - Math.random() * 0.5, life: 1, size: 0.6 + Math.random() * 1.4 });
    }
    this.sparks.clear().setVisible(true);
    this.motes = this.motes.filter((m) => (m.life -= dt / 90) > 0);
    for (const m of this.motes) {
      m.x += m.vx * dt * at.scale;
      m.y += m.vy * dt * at.scale;
      this.sparks.fillStyle(color, m.life).fillCircle(m.x, m.y, m.size * at.scale * 0.7);
    }
  }
}
