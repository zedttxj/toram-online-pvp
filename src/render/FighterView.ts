import { PhantomSlideFx } from "./phantomSlide";
import { SoulView } from "./soulView";
import * as Phaser from "phaser";
import { zoneOf } from "../core/Match";
import { FLOOR_Y } from "../config";
import { drawDivine } from "./fx/divineFx";
import { DUAL_FX } from "./fx/dualFx";
import { HitStop } from "./impact";
import { KATANA_FX } from "./fx/katanaFx";
import type { Fighter } from "../core/Fighter";
import { HEIGHT_SCALES } from "../core/appearance";
import { auraLevel, lookFor } from "../core/session";
import { inked, isWebGL, paint } from "../textures/paint";
import { CharacterAura } from "./aura/CharacterAura";
import { PALETTES, type Palette, RIVAL_TRIM } from "../textures/palettes";
import { Animator } from "./animation";
import { ReactionTracker } from "./reactions";
import { buildRig, type Rig } from "./rig";
import { LIGHTING } from "../data/lighting";
import { type LightField, windupEnergy } from "./lighting/LightField";
import { type Lit, type LightState, lightRig, MAX_LIGHTS } from "./lighting/LitRig";
import { type SubVisual, subVisual } from "./subVisuals";
import { drawStars } from "./stars";
import type { Point, Pose } from "./skeleton";
import { WeaponTrail } from "./weaponTrail";
import { CLASS_FX, skillFx, themeFor } from "../data/fx";
import { KNIFE_FLURRY } from "../data/ampr";
import { AUTO_SWING_FRAMES, SUBS } from "../data/subweapons";
import type { SubId } from "../core/types";
import { SKILLS } from "../data/skills";
import { KNUCKLE_FX } from "./fx/knuckleFx";
import * as knuckle from "./knuckle";
import { ABSTRACT } from "../data/knuckleArts";

/** Height of the body's middle, which somersaults turn about. */
const PIVOT = 55;

export class FighterView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly aura: Phaser.GameObjects.Graphics;
  private readonly rig: Rig;
  /** Holds the picture on the few hits that call for it. */
  readonly hitStop = new HitStop();
  private actionSeen: object | null = null;
  private readonly lit: Lit;
  /** What the shader should add this frame, besides the lights around. */
  private effects: LightState = {};
  private lastX: number;
  private readonly animator: Animator;
  private readonly legScale: number;
  private readonly reactions = new ReactionTracker();
  private readonly stars: Phaser.GameObjects.Graphics;
  /** Spells fixed to the ground, which don't follow the fighter. */
  private readonly ground: Phaser.GameObjects.Graphics;
  private readonly souls: SoulView;
  private readonly phantom: PhantomSlideFx;
  /** The floor warning under this fighter's area attack. */
  private readonly warning: Phaser.GameObjects.Graphics;
  private readonly ribbon: WeaponTrail | null;
  private readonly ribbonB: WeaponTrail | null;
  /** Short trails for the daggers in each hand. */
  private readonly knives: [WeaponTrail, WeaponTrail] | null;
  private readonly dual: boolean;
  private readonly sub: SubId;
  private readonly visual: SubVisual | null;
  private pose!: Pose;
  /** Abstract Step: the cooldown last seen, and the flare played when it runs out. */
  private abstractWait = 0;
  private abstractFlare = 0;
  /** Abstract Step's ghost, built only while there is one. */
  private abstract: Rig | null = null;
  private lastTime = 0;
  private fall = 0;
  private lastGhost = -1;
  private flashUntil = -1;
  private frame = 0;
  /** Null in Canvas, where filters don't exist. */
  private glow: Phaser.Filters.Glow | null = null;
  private glowB: Phaser.Filters.Glow | null = null;
  private readonly trail: Phaser.GameObjects.Particles.ParticleEmitter;

  private readonly divine: Record<
    "back" | "body" | "glow",
    Phaser.GameObjects.Graphics
  >;

  /** Ground waves, particles and body glow (render/aura). Null when the setting is off. */
  private readonly energy: CharacterAura | null;

  constructor(
    private readonly scene: Phaser.Scene,
    fighter: Fighter,
    private readonly lights: LightField,
  ) {
    const id = fighter.def.id;
    const palette =
      fighter.id === 0 ? PALETTES[id] : { ...PALETTES[id], trim: RIVAL_TRIM };
    this.lastX = fighter.x;
    this.shadow = scene.add.image(fighter.x, FLOOR_Y + 2, "shadow").setDepth(8);
    this.aura = scene.add.graphics();
    this.sub = fighter.loadout.sub;
    this.visual = subVisual(id, this.sub);
    this.dual = this.visual?.kind === "dual";
    this.rig = buildRig(scene, id, lookFor(fighter.id, id), palette, this.sub);
    this.animator = new Animator(id);
    this.legScale = HEIGHT_SCALES[lookFor(fighter.id, id).height];
    // Bows, staves and fists don't cut, so they get no ribbon.
    const reach = this.rig.weapon.width;
    this.ribbon =
      id === "mage" || id === "marksman"
        ? null
        : new WeaponTrail(scene, reach * 0.3, reach * 0.86);
    this.ribbonB = this.dual
      ? new WeaponTrail(scene, reach * 0.3, reach * 0.86)
      : null;
    this.knives = SUBS[this.sub].knifeCombat
      ? [new WeaponTrail(scene, 6, 26), new WeaponTrail(scene, 6, 26)]
      : null;
    this.lit = lightRig(scene, this.rig);
    const quality = auraLevel();
    this.energy = quality === "off" ? null : new CharacterAura(scene, id, fighter.id, quality);
    this.root = scene.add
      .container(fighter.x, fighter.y, [this.aura, this.lit.view])
      .setDepth(10);
    this.stars = scene.add.graphics();
    // Divine Slash draws behind the fighters, in front of them, and glowing on top.
    this.divine = {
      back: scene.add.graphics().setDepth(9),
      body: scene.add.graphics().setDepth(11),
      glow: scene.add
        .graphics()
        .setDepth(12)
        .setBlendMode(Phaser.BlendModes.ADD),
    };
    this.ground = scene.add.graphics().setDepth(9);
    this.souls = new SoulView(scene);
    this.phantom = new PhantomSlideFx(scene);
    this.warning = scene.add.graphics().setDepth(9);
    this.root.add(this.stars);

    const theme = themeFor(id, fighter.id);
    // The character shader draws the blade glow itself.
    if (!this.lit.shaded) this.rig.weapon.enableFilters();
    // `filters` stays null without WebGL, so the blade just renders plain.
    this.glow =
      this.rig.weapon.filters?.internal.addGlow(
        theme.edge,
        1,
        0,
        1,
        false,
        8,
        12,
      ) ?? null;
    this.glow?.setPaddingOverride(null);
    if (!this.lit.shaded) this.rig.offhand?.enableFilters();
    this.glowB =
      this.rig.offhand?.filters?.internal.addGlow(
        theme.edge,
        1,
        0,
        1,
        false,
        8,
        12,
      ) ?? null;
    this.glowB?.setPaddingOverride(null);
    const glowKey = isWebGL(scene)
      ? "fxGlow"
      : inked(scene, "fxGlow", theme.edge);
    this.trail = scene.add
      .particles(0, 0, glowKey, {
        emitting: false,
        frequency: 28,
        lifespan: 260,
        speed: { min: 5, max: 30 },
        scale: { start: 0.5, end: 0 },
        alpha: { start: 0.6, end: 0 },
        blendMode: "ADD",
        tint: isWebGL(scene) ? theme.edge : 0xffffff,
      })
      .setDepth(9);
    this.trail.startFollow(this.root, 0, -14);
  }

  /** Combat events that start a reaction animation. */
  react(event: "hit" | "knockDown"): void {
    this.reactions[event]();
  }

  /** Brief white silhouette on a strong hit. */
  flash(frames = 5): void {
    this.flashUntil = this.frame + frames;
  }

  /** The edge light a Knuckles art puts on the body, if any. */
  private artRim(f: Fighter, frame: number): { color: number; strength: number } | undefined {
    if (f.def.id !== "knuckle" || f.hp <= 0) return undefined;
    const a = f.action;
    if (this.abstractFlare > frame) return { color: 0xbfd0ff, strength: 0.6 + (this.abstractFlare - frame) / 20 };
    if (f.canAbstract) return { color: 0xbfd0ff, strength: 1.2 + Math.sin(frame / 2) * 0.25 };
    if (a?.def.id === "chariot") return { color: 0xffc23a, strength: 0.6 + Math.min(1, a.frame / a.def.startup) * 0.8 };
    if (a?.def.id === "chariot_release") return { color: 0xffe9a0, strength: 1.4 };
    if (a?.def.id === "goliath_punch") return { color: 0xff7a1a, strength: 0.6 + Math.min(1, a.frame / a.def.startup) * 0.8 };
    if (f.asura) return { color: 0xff3355, strength: 0.9 + (f.asura.strain / 6) * 0.4 + Math.sin(frame / 9) * 0.1 };
    if (f.release) return { color: 0x8fd8ff, strength: 0.85 };
    return undefined;
  }

  /**
   * Abstract Step's two cues: rings at the feet while a dodge would leave a ghost, and a
   * diamond under them that fills as the step recovers and flares when it is back.
   */
  private drawStepCue(f: Fighter, frame: number, g: Phaser.GameObjects.Graphics): void {
    if (f.def.id !== "knuckle" || f.hp <= 0) return;
    const wait = f.cooldowns.abstract_step ?? 0;
    if (this.abstractWait > 0 && wait === 0) this.abstractFlare = frame + 18;
    this.abstractWait = wait;
    const full = 1 - wait / ABSTRACT.cooldown;
    g.fillStyle(0x1a1c3a, 0.9).fillTriangle(-8, 14, 0, 7, 8, 14).fillTriangle(-8, 14, 0, 21, 8, 14);
    g.fillStyle(wait ? 0x5a6490 : 0xbfd0ff, 1);
    if (wait) g.fillRect(-5, 17 - 6 * full, 10, 6 * full);
    else g.fillTriangle(-5.5, 14, 0, 9, 5.5, 14).fillTriangle(-5.5, 14, 0, 19, 5.5, 14);
    if (this.abstractFlare > frame) {
      const t = 1 - (this.abstractFlare - frame) / 18;
      g.lineStyle(3, 0xbfd0ff, 1 - t).strokeEllipse(0, 2, 30 + 70 * t, 8 + 16 * t);
    }
    if (f.canAbstract) {
      const beat = (frame % 8) / 8;
      g.lineStyle(3, 0xbfd0ff, 0.95).strokeEllipse(0, 2, 70, 17);
      g.lineStyle(2, 0xffffff, 1 - beat).strokeEllipse(0, 2, 70 + 34 * beat, 17 + 9 * beat);
    }
  }

  /** The ghost Abstract Step leaves: the same body, cold and see-through, finishing the string. */
  private drawAbstract(f: Fighter, frame: number): void {
    const g = f.hp > 0 ? f.ghost : null;
    if (!g) {
      this.abstract?.parts.destroy(true);
      this.abstract = null;
      return;
    }
    if (!this.abstract) {
      this.abstract = buildRig(this.scene, f.def.id, lookFor(f.id, f.def.id), undefined, this.sub);
      for (const [img, , key] of this.abstract.tinted) paint(img, key, 0x8fa8ff, true);
    }
    const a = g.action;
    const cast = { ...a.def, at: a.plan.map((hit) => hit.at), frame: a.frame, facing: g.facing, style: "fist" as const };
    const target = knuckle.attack(cast, { ...this.pose, turn: 0, flip: 0, lift: 0, dx: 0 });
    if (!target) return;
    const pose = target.pose;
    this.abstract.apply(pose, frame);
    this.abstract.parts
      .setPosition(g.x, g.y - pose.lift)
      .setScale(g.facing * this.spin(pose), 1)
      .setAlpha(0.55 + Math.sin(frame) * 0.1)
      .setDepth(9.6);
    KNUCKLE_FX[a.def.id]?.(this.divine, {
      id: a.def.id, frame: a.frame, startup: a.def.startup, at: cast.at, x: g.x, y: g.y, facing: g.facing, lift: pose.lift,
    });
  }

  /** A fading copy of the current pose, left where the fighter stood. */
  private ghost(f: Fighter, x: number, color: number, alpha: number): void {
    const copy = buildRig(
      this.scene,
      f.def.id,
      lookFor(f.id, f.def.id),
      undefined,
      this.sub,
    );
    copy.apply(this.pose, this.frame);
    for (const [img, , key] of copy.tinted) paint(img, key, color, true);
    copy.parts
      .setPosition(x, f.y)
      .setScale(f.facing, 1)
      .setAlpha(alpha)
      .setDepth(9);
    this.scene.tweens.add({
      targets: copy.parts,
      alpha: 0,
      duration: 230,
      onComplete: () => copy.parts.destroy(true),
    });
  }

  private attackFx(f: Fighter, frame: number, previousX: number): void {
    const a = f.action;
    const theme = themeFor(f.def.id, f.id, a?.def.id ?? null);
    const fx = skillFx(a?.def.id ?? null);
    const windup = !!a && a.def.damage > 0 && a.frame < a.def.startup;
    const heavy = !!a && (!!fx.heavy || a.mods.smite);

    const charge = windup
      ? 2 + (a!.frame / a!.def.startup) * (heavy ? 8 : 4)
      : 0;
    const idle = CLASS_FX[f.def.id].idleGlow;
    const strength = f.deflecting
      ? 7
      : a
        ? Math.max(charge, 3)
        : f.autoSwing > 0
          ? 3
          : idle;
    this.effects = {
      rim: this.artRim(f, frame),
      glow: { color: theme.edge, strength: strength / 4 },
      energy: windup
        ? windupEnergy(a!.def.id, a!.frame / a!.def.startup, theme.edge)
        : undefined,
    };
    if (this.glow) {
      this.glow.color = theme.edge;
      this.glow.outerStrength = strength;
      // Skip the filter pass entirely when there's nothing to draw.
      this.glow.setActive(this.glow.outerStrength > 0);
      if (this.glowB) {
        this.glowB.color = theme.edge;
        this.glowB.outerStrength = this.glow.outerStrength;
        this.glowB.setActive(this.glow.active);
      }
    }
    // Heavy and Smite windups pulse the blade and ribbon.
    if (windup && heavy && frame % 8 < 4) {
      paint(this.rig.weapon, `wpn-${f.def.id}`, theme.edge);
      if (this.rig.offhand)
        paint(this.rig.offhand, `wpn-${f.def.id}`, theme.edge);
      if (this.rig.cape) paint(this.rig.cape, "cape", theme.edge);
    }

    const jumped = Math.abs(f.x - previousX) > 60;
    const slide = a?.def.dashThrough;
    // Knuckles' Slide leaves its own trail (knuckleFx.ts).
    const sliding =
      !!slide &&
      a!.def.id !== "slide" &&
      a!.frame > slide.from &&
      a!.frame <= (slide.from + slide.to) / 2;
    const lunging =
      sliding ||
      (!!a &&
        !!fx.lunge &&
        a.frame >= a.def.startup &&
        a.frame < a.def.startup + 10);
    const dashing = f.dodge > 8;
    if (isWebGL(this.scene)) this.trail.particleTint = theme.edge;
    else this.trail.setTexture(inked(this.scene, "fxGlow", theme.edge));
    // The Katana leaves a trail when walking; others only when dashing or hasted.
    const brisk = f.def.id === "katana" || f.buffs.speedFrames > 0;
    const running = brisk && Math.abs(f.x - previousX) > 3 && f.grounded;
    this.trail.emitting = f.hp > 0 && (dashing || lunging || running);
    if (jumped) {
      // Teleport: a row of echoes from where we left to where we arrived.
      for (let i = 0; i < 4; i++)
        this.ghost(
          f,
          previousX + ((f.x - previousX) * i) / 4,
          theme.edge,
          0.2 + i * 0.12,
        );
    } else if (
      (dashing || lunging) &&
      frame !== this.lastGhost &&
      frame % (lunging ? 2 : 4) === 0
    ) {
      this.lastGhost = frame;
      this.ghost(f, lunging ? f.x - f.facing * 24 : f.x, theme.edge, 0.45);
    }
  }

  /** Width multiplier for a turn about the vertical axis; never quite edge-on. */
  private spin(pose: Pose): number {
    const c = Math.cos(pose.turn * Math.PI * 2);
    return Math.abs(c) < 0.4 ? (c < 0 ? -0.4 : 0.4) : c;
  }

  /** A point rotated by the somersault, about the body's middle, and raised. */
  private tumbled(p: Point, pose: Pose): Point {
    const [cos, sin, dx, dy] = [
      Math.cos(pose.flip),
      Math.sin(pose.flip),
      p.x - pose.dx,
      p.y + PIVOT,
    ];
    return {
      x: pose.dx + dx * cos - dy * sin,
      y: -PIVOT + dx * sin + dy * cos - pose.lift,
    };
  }

  /** Applies spin, somersault and lift to the drawn body only. */
  private place(pose: Pose): void {
    const origin = this.tumbled({ x: 0, y: 0 }, pose);
    this.rig.parts
      .setPosition(origin.x * this.spin(pose), origin.y)
      .setRotation(pose.flip)
      .setScale(this.spin(pose), 1);
  }

  /** Rage while Draconic Charge is held, and the Chronos Drive wound. */
  private drawHalberd(f: Fighter, frame: number, g: Phaser.GameObjects.Graphics): void {
    const a = f.action;
    // Warning on the floor: red, hatched and pulsing, so it reads apart from spell art.
    const zone = zoneOf(f);
    if (zone && a) {
      const world = this.warning.clear();
      const pulse = 0.16 + 0.1 * Math.abs(Math.sin(frame / 5));
      world.fillStyle(0xff2a2a, pulse).fillEllipse(zone.x, FLOOR_Y + 3, zone.radius * 2, 34);
      world.lineStyle(2.5, 0xff5050, 0.95).strokeEllipse(zone.x, FLOOR_Y + 3, zone.radius * 2, 34);
      for (let x = -zone.radius + 16; x < zone.radius; x += 26) world.lineStyle(2, 0xffb0a0, 0.6).lineBetween(zone.x + x - 7, FLOOR_Y + 10, zone.x + x + 7, FLOOR_Y - 4);
    } else this.warning.clear();
    if (a?.def.rage && !a.released) {
      const full = a.rage >= 100;
      const color = full ? 0xfff0a0 : 0xffa126;
      // Embers rise faster and thicker as rage builds; the bar says exactly how far.
      for (let i = 0; i < 3 + Math.floor(a.rage / 12); i++) {
        const rise = (frame * (1 + a.rage / 90) + i * 23) % 70;
        g.fillStyle(color, 1 - rise / 90).fillCircle(Math.sin(i * 2.4) * (24 + (i % 3) * 9), -rise, 4);
      }
      g.fillStyle(0x14121c, 0.85).fillRect(-27, -158, 54, 8);
      g.fillStyle(color).fillRect(-25, -156, a.rage / 2, 4);
      if (full) g.lineStyle(2, color, 0.5 + 0.4 * Math.sin(frame / 4)).strokeRect(-28, -159, 56, 10);
    }
    if (f.mark) {
      const spin = frame / 20;
      g.lineStyle(2.5, 0x9d86ff, 0.9).beginPath().arc(0, -132, 9, spin, spin + 4.6).strokePath();
      g.lineBetween(0, -132, 0, -139).lineBetween(0, -132, 5, -130);
    }
  }

  /** Cast circle, cannon charge and cannon beam. */
  private drawSpells(
    f: Fighter,
    frame: number,
    g: Phaser.GameObjects.Graphics,
  ): void {
    this.drawHalberd(f, frame, g);
    const world = this.ground.clear();
    const a = f.action;
    // The reworked Mage spells draw their own buildup, storm and barrier (fx/mageFx.ts).
    const own =
      a?.def.id === "magic_impact" ||
      a?.def.id === "magic_lances" ||
      a?.def.id === "magic_storm" ||
      a?.def.id === "enchanted_barrier";
    if (a?.def.spell && !own && a.frame < a.def.startup) {
      const color = themeFor(f.def.id, f.id, a.def.id).edge;
      const grow = 0.4 + 0.6 * (a.frame / a.def.startup);
      g.lineStyle(3, color, 0.9).strokeEllipse(0, 0, 100 * grow, 26 * grow);
      for (let i = 0; i < 5; i++) {
        const turn = frame / 12 + (i * Math.PI * 2) / 5;
        g.fillStyle(color, 0.9).fillCircle(
          Math.cos(turn) * 50 * grow,
          Math.sin(turn) * 13 * grow,
          3,
        );
      }
    }
    if (f.charge !== null) {
      // The orb grows with the charge and turns gold-white past 100%.
      const over = f.charge > 100;
      const r = 5 + f.charge / 14;
      g.fillStyle(over ? 0xfff0a0 : 0xffa63a, 0.85).fillCircle(-30, -128, r);
      g.lineStyle(2, 0xffffff, 0.8).strokeCircle(
        -30,
        -128,
        r + 4 + Math.sin(frame / (over ? 3 : 8)) * 2,
      );
    }
    if (
      a?.def.id === "magic_cannon" &&
      a.frame >= a.def.startup &&
      a.frame < a.def.startup + a.def.active
    ) {
      // A standing beam for the whole release, thicker with more charge.
      const color = themeFor(f.def.id, f.id, a.def.id).edge;
      const [from, to] = [f.x + f.facing * 40, f.x + f.facing * a.def.range];
      const width = 10 + a.charge / 8 + Math.sin(frame) * 2;
      for (const [w, tone, alpha] of [
        [width * 2, color, 0.3],
        [width, color, 0.75],
        [width * 0.35, 0xffffff, 0.95],
      ]) {
        world
          .lineStyle(w, tone, alpha)
          .lineBetween(from, f.y - 62, to, f.y - 62);
        world.fillStyle(tone, alpha).fillCircle(from, f.y - 62, w * 0.75);
      }
    }
  }

  /** Hands this frame's lights and effects to the character shader. */
  private shade(f: Fighter, wash: number | null, flashing: boolean): void {
    const matrix = this.root.getLocalTransformMatrix();
    const local = (x: number, y: number) => matrix.applyInverse(x, y);
    const near = this.lights.near(f.x, f.y - PIVOT);
    // The aura's release flash only ever uses a spare slot, and only lights its own fighter.
    const own = this.energy?.light();
    const lights = (own && near.length < MAX_LIGHTS ? [...near, own] : near)
      .map((l) => ({ ...l, ...local(l.x, l.y) }));
    const hit = this.lights.impactOn(f.id);
    const flash = flashing ? (this.flashUntil - this.frame) / 5 : 0;
    this.lit.render({
      ...this.effects,
      // The floor under the feet, which a somersault leaves well below the rig's origin.
      feet: -this.pose.lift,
      lights,
      wash,
      impact: hit ? { ...hit, ...local(hit.x, hit.y) } : undefined,
      // White as it lands, then the color of whatever hit.
      flash: flashing
        ? {
            color: flash > 0.6 || !hit ? 0xffffff : hit.color,
            amount: Math.min(0.85, flash),
          }
        : undefined,
      jitter: hit && hit.power === 3 && hit.age < 8 ? LIGHTING.jitter : 0,
    });
  }

  sync(f: Fighter, frame: number, foe: Fighter): void {
    const previousX = this.lastX;
    this.lastX = f.x;
    this.frame = frame;
    this.root.setPosition(f.x, f.y);
    this.root.scaleX = f.facing;
    const air = Phaser.Math.Clamp((FLOOR_Y - f.y) / 150, 0, 1);
    this.shadow
      .setPosition(f.x, FLOOR_Y + 2)
      .setScale(1 - air * 0.5)
      .setAlpha(1 - air * 0.5);

    // Wall-clock frames, so the knockout still plays after the match stops ticking.
    const now = (this.scene.time.now * 60) / 1000;
    const dt = this.lastTime ? Math.min(4, now - this.lastTime) : 1;
    this.lastTime = now;
    // Slow motion delays only what is drawn: `a` is the action as shown, a little
    // behind the match during an impact. Match-stopped frames do not advance it.
    if (f.action !== this.actionSeen) {
      this.actionSeen = f.action;
      this.hitStop.reset();
    }
    // Held: leave every part where it is. The match runs on underneath.
    if (this.hitStop.step(dt)) return;
    const lag = this.hitStop.lag;
    const a =
      f.action && lag > 0
        ? { ...f.action, frame: Math.max(0, f.action.frame - lag) }
        : f.action;
    const moved = f.x - previousX;
    const reaction = this.reactions.update(
      {
        stun: f.stun,
        push: f.vx * f.facing,
        busy:
          !!a ||
          f.autoSwing > 0 ||
          f.dodge > 0 ||
          f.blocking ||
          !f.grounded ||
          Math.abs(moved) > 0.3 * dt,
      },
      dt,
    );
    const {
      pose,
      cutting,
      tilt = 0,
      hop = 0,
    } = this.animator.update(
      {
        cls: f.def.id,
        moved: f.stun > 0 ? 0 : moved * f.facing,
        grounded: f.grounded,
        vy: f.vy,
        charge: f.charging
          ? SKILLS[f.charging.id].charged!.levels.filter((at) => f.charging!.frames >= at).length
          : undefined,
        attack: a && {
          ...a.def,
          shots: (a.def.projectile?.count ?? 0) + (a.def.releases?.addsShots ? f.released : 0),
          spacing: a.def.projectile?.spacing,
          at: a.plan.map((hit) => hit.at),
          frame: a.frame,
          sliding: a.sliding,
          facing: f.facing,
          style: skillFx(a.def.id).style ?? CLASS_FX[f.def.id].auto,
        },
        autoSwing: f.stun > 0 || f.autoSwing <= 0 ? 0 : f.autoSwing + lag,
        autoLength:
          (SUBS[this.sub].autoSwingFrames ?? AUTO_SWING_FRAMES) +
          (f.def.autoWindup ?? 0),
        autoWindup: f.def.autoWindup,
        drawsSub:
          !!a &&
          this.visual?.kind === "drawn" &&
          this.visual.drawFor.includes(a.def.id),
        blocking: f.blocking,
        dodging: f.dodge > 0,
        reaction,
        dead: f.hp <= 0,
        height: this.legScale,
        dual: this.dual,
      },
      dt,
    );
    this.pose = pose;
    const { rig } = this;
    // A teleport isn't movement, so it mustn't whip the hair and cape.
    const speed =
      Math.abs(moved) > 60 ? 0 : (moved * f.facing) / Math.max(dt, 0.5);
    const joints = rig.apply(pose, now, speed);
    // Support skills deal no damage and shouldn't leave a ribbon.
    const slicing =
      cutting &&
      f.def.id !== "knuckle" &&
      pose.draw < 0.5 &&
      (!a || a.def.damage > 0);
    // Ribbons follow each hand through the same spin and somersault the body is drawn with.
    const color = themeFor(f.def.id, f.id, a?.def.id ?? null).edge;
    const facing = f.facing * this.spin(pose);
    const tip = (hand: Point, angle: number) => {
      const at = this.tumbled(hand, pose);
      const turned = angle + pose.flip;
      return {
        x: f.x + at.x * facing,
        y: f.y + at.y,
        angle: facing > 0 ? turned : Math.PI - turned,
      };
    };
    this.souls.draw(f, frame, foe, tip(joints.hand, pose.blade));
    this.phantom.draw(f);
    this.ribbon?.update(
      slicing ? tip(joints.hand, pose.blade) : null,
      now,
      color,
    );
    this.ribbonB?.update(
      slicing ? tip(joints.handB, pose.bladeB) : null,
      now,
      color,
    );
    // The daggers lie along the forearms, not at the main weapon's angle.
    const stabbing =
      cutting &&
      (a?.def.id === KNIFE_FLURRY ||
        a?.def.id === "flincher_knife" ||
        a?.def.id === "arcane_strike");
    const along = (hand: Point, elbow: Point) =>
      tip(hand, Math.atan2(hand.y - elbow.y, hand.x - elbow.x));
    this.knives?.[0].update(
      stabbing ? along(joints.hand, joints.elbow) : null,
      now,
      color,
    );
    this.knives?.[1].update(
      stabbing ? along(joints.handB, joints.elbowB) : null,
      now,
      color,
    );
    this.place(pose);

    const wash = f.stun > 0 ? 0xff8888 : f.poison ? 0x99ff88 : null;
    const flashing = frame < this.flashUntil;
    // The shader washes and flashes over the real colors; without it, parts are repainted.
    for (const [img, tint, key] of rig.tinted) {
      paint(
        img,
        key,
        this.lit.shaded ? tint : flashing ? 0xffffff : (wash ?? tint),
        flashing && !this.lit.shaded,
      );
    }
    this.attackFx(f, frame, previousX);
    drawDivine(
      this.divine,
      a?.def.id === "divine_slash" && f.hp > 0
        ? {
            frame: a.frame,
            startup: a.def.startup,
            x: f.x,
            y: f.y,
            facing: f.facing,
          }
        : null,
    );
    // Same layers, just cleared by drawDivine. Effects follow the action frame and
    // vanish with it, so hit-stop freezes them and an interrupt leaves nothing behind.
    if (a && f.hp > 0) {
      (KATANA_FX[a.def.id] ?? DUAL_FX[a.def.id])?.(this.divine, {
        id: a.def.id,
        frame: a.frame,
        startup: a.def.startup,
        at: a.plan.map((hit) => hit.at),
        x: f.x,
        y: f.y,
        facing: f.facing,
        lift: this.pose.lift,
      });
      KNUCKLE_FX[a.def.id]?.(this.divine, {
        id: a.def.id,
        frame: a.frame,
        startup: a.def.startup,
        at: a.plan.map((hit) => hit.at),
        x: f.x,
        y: f.y,
        facing: f.facing,
        from: a.dash?.from,
        level: a.level,
        reach: a.def.beam ? a.def.beam.range[0] + (a.def.beam.range[1] - a.def.beam.range[0]) * (a.level ?? 0) : undefined,
      });
    }
    this.drawAbstract(f, frame);
    this.root.alpha = f.invulnerable && frame % 6 < 3 ? 0.4 : 1;
    // Sonic Blade all but vanishes while it travels, leaving only afterimages.
    const dash = a?.def.id === "sonic_blade" ? a.def.dashThrough : undefined;
    if (dash && a!.frame >= dash.from && a!.frame < dash.to)
      this.root.alpha = 0.12;
    // Topple over instead of snapping flat.
    this.fall = f.hp <= 0 ? Math.min(1, this.fall + dt / 28) : 0;
    const lying = f.hp <= 0 ? this.fall * this.fall : tilt;
    this.root.angle = -85 * f.facing * lying;
    // Rest the back on the floor rather than sinking into it.
    this.root.y = f.y - 14 * Math.abs(lying) - hop;
    this.stars.clear();
    if (reaction?.kind === "stun" && f.hp > 0)
      drawStars(this.stars, joints.neck, now);

    this.energy?.sync(
      f,
      {
        x: f.x + this.pose.dx * f.facing,
        feet: f.y - this.pose.lift,
        facing: f.facing,
        // Fades with a fighter who is nearly invisible or lying down.
        alpha: this.root.alpha < 0.3 ? 0 : 1 - lying,
        busy: Math.min(1, this.lights.near(f.x, f.y - PIVOT).reduce((sum, l) => sum + l.power, 0)),
      },
      dt / 60,
    );
    if (this.lit.shaded) this.shade(f, wash, flashing);

    const g = this.aura.clear();
    if (f.deflecting) g.lineStyle(5, 0xffffff, 0.9).strokeCircle(0, -58, 64);
    if (f.blocking) g.fillStyle(0x6fb7ff, 0.3).fillEllipse(32, -58, 26, 120);
    if (f.guardFlash > 0)
      g.lineStyle(3, 0x9dffb4, f.guardFlash / 12).strokeCircle(0, -58, 58);
    if (f.grace > 0)
      g.lineStyle(3, 0xfff3a0, 0.8).strokeEllipse(0, -58, 94, 134);
    if (f.aura.frames > 0)
      g.lineStyle(3, 0xffd23f, 0.55 + Math.sin(frame / 6) * 0.25).strokeEllipse(
        0,
        -56,
        74,
        128,
      );
    if (f.buffs.speedFrames > 0)
      g.fillStyle(0x66ffcc, 0.35).fillEllipse(0, 0, 70, 14);
    if (f.buffs.mpFrames > 0)
      g.lineStyle(2, 0x4aa8ff, 0.5 + Math.sin(frame / 8) * 0.3).strokeCircle(
        0,
        -112,
        9,
      );
    // One pip per remaining Gladiate charge, and per stored Wind stack.
    for (let i = 0; i < (f.ward?.charges ?? 0); i++)
      g.fillStyle(0xffd36b, 0.95).fillCircle(-12 + i * 12, -150, 4);
    for (let i = 0; i < f.wind; i++)
      g.fillStyle(0x6fe8b0, 0.9).fillCircle(-24 + i * 12, -138, 3);
    this.drawStepCue(f, frame, g);
    // Asura's strain, out of six; the last three cost HP.
    for (let i = 0; f.asura && i < 6; i++)
      g.fillStyle(i < f.asura.strain ? (i >= 3 ? 0xff3355 : 0xffb347) : 0x3a2030, 0.95).fillCircle(-25 + i * 10, -162, 3.5);
    if (f.moonFrames > 0)
      g.lineStyle(2, 0x9fb4ff, 0.8)
        .beginPath()
        .arc(-34, -112, 8, 0.8, 5.4)
        .strokePath();
    this.drawSpells(f, frame, g);
    if (f.knife) g.lineStyle(2, 0x7de0ff, 0.7).strokeEllipse(0, 0, 80, 18);
  }
}
