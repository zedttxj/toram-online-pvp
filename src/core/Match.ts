import {
  FLOOR_Y,
  GRAVITY,
  JUMP_VY,
  ROUND_FRAMES,
  WALL_L,
  WALL_R,
} from "../config";
import {
  AMPR,
  AUTO,
  KNIFE,
  KNIFE_COMBAT,
  KNIFE_FLURRY,
  MP_REGEN,
} from "../data/ampr";
import { DEFENSE } from "../data/defense";
import { HITSTOP } from "../data/hitstop";
import { IMMUNITY, STUN_FROM } from "../data/interrupts";
import { SKILLS } from "../data/skills";
import { AUTO_SWING_FRAMES, SUBS } from "../data/subweapons";
import { TAGS } from "../data/tags";
import { comboStep, MP_UNIT, newRun } from "./combo";
import { skillCost, skillRefusal, skillToUse } from "./skillCost";
import {
  type ActiveSkill,
  type ChainStep,
  Fighter,
  type Mods,
} from "./Fighter";
import {
  activeCombo,
  hotbar,
  sanitize,
  skillPool,
  specialSkill,
  usableSlots,
} from "./loadout";
import type {
  Action,
  ComboSlot,
  FxSource,
  GameEvent,
  InputFrame,
  Interrupt,
  Loadout,
  MatchRules,
  ProjectileDef,
  SkillDef,
} from "./types";
import { SOULS } from '../data/souls';
import { ABSTRACT, ASURA, FEAR, IFRAME_LOCK, PURSUIT, RELEASE } from '../data/knuckleArts';

const DODGE_FRAMES = 22;
/** Swift can't speed up dashes, blinks, parries or a charge. */
const canSwift = (d: SkillDef): boolean =>
  !d.dashThrough && !d.rage && !d.leapStrike && !d.backstab && d.teleportAt === undefined && !d.deflect && !d.startsCharge && !d.channel;
const REACH_Y = 90;
const usesSouls = (f: Fighter): boolean => f.def.id === 'twohand' || f.def.id === 'halberd';
export const MAX_STACKS = 5;
export const DIVINE_STACKS = 4;
const RANSEI_FRAMES = 600;
/** Frames to charge Magic Cannon to 100%. Past that it charges at half speed. */
const CHARGE_FRAMES = 480;
export const MAX_CHARGE = 200;
const CAST_CHARGE = 15;
/** How long a knockdown holds: posture breaks and tumbling hits alike. */
export const TUMBLE_FRAMES = 75;

export interface Projectile {
  x: number;
  y: number;
  vx: number;
  owner: 0 | 1;
  def: SkillDef;
  proj: ProjectileDef;
  damage: number;
  lifesteal: number;
  sureHit: boolean;
  hit: boolean;
  smite: boolean;
  /** Distance left before it fades; unset flies to the wall. */
  travel?: number;
  /** Set on an aimed shot. */
  vy?: number;
  /** A normal attack: restores MP to its owner on a hit and never interrupts a skill. */
  auto?: boolean;
  /** Where the last step started, for swept shots. */
  from?: number;
  /** A decoy's arrow: never interrupts a skill, restores nothing. */
  light?: boolean;
  /** Another shot of the same cast follows. Drawing only. */
  more?: boolean;
}

/** A hit falling from above. It lands even if its owner has been interrupted. */
export interface Drop {
  owner: 0 | 1;
  def: SkillDef;
  x: number;
  delay: number;
  warn: number;
  /** Follows the foe while `delay` is above this. */
  lock: number;
  radius: number;
  damage: number;
  lifesteal: number;
  sureHit: boolean;
  smite: boolean;
  /** Another fall of the same cast follows. Drawing only. */
  more?: boolean;
}

export interface Decoy {
  owner: 0 | 1;
  def: SkillDef;
  x: number;
  facing: 1 | -1;
  frames: number;
  cooldown: number;
}

/** Frames of charging needed to reach each Cross Fire level. */
/** How many levels the charge a fighter is holding has reached. */
export const chargeLevel = (f: Fighter): number =>
  f.charging ? SKILLS[f.charging.id].charged!.levels.filter((at) => f.charging!.frames >= at).length : 0;
/** Extra damage Bow arrows do to a marked foe. */
const MARK_BONUS = 0.1;

export interface Zone { owner: 0 | 1; x: number; radius: number; frames: number }

/** The ground an area attack will hit, while it winds up or strikes. Shared by combat and drawing. */
export function zoneOf(f: Fighter): Zone | null {
  const a = f.action;
  if (!a) return null;
  const d = a.def;
  const left = d.startup + d.active - a.frame;
  if (left <= 0 || (!d.area && !d.around && !d.warns)) return null;
  // A released slash (Soul Hunter) spreads from where it left, not from wherever the caster is now.
  return { owner: f.id, x: d.area ? a.areaX : a.origin?.x ?? f.x, radius: d.area ? d.area.radius : d.range, frames: left };
}

/** A delayed hit fixed in place: it lands even if its owner has moved or been interrupted. */
export interface Echo {
  owner: 0 | 1;
  x: number;
  y: number;
  facing: 1 | -1;
  delay: number;
  damage: number;
  range: number;
  lifesteal: number;
  /** Set when a skill's trap made this echo. */
  skill?: string;
}

interface Attack {
  damage: number;
  posture: number;
  stun: number;
  knockback: number;
  pierce: boolean;
  armorBreak: number;
  lifesteal: number;
  dot?: SkillDef["dot"];
  /** Auto attacks: never interrupt a skill in progress. */
  light?: boolean;
  /** Not the last blow of its attack. Drawing only. */
  more?: boolean;
  /** Arrives from the sky: facing doesn't matter and it can't be parried. */
  fromAbove?: boolean;
  breaksBlock?: boolean;
  /** Knocks down instead of flinching. */
  interrupt?: "tumble";
  /** A tick of a ground field: no interruption and no hitstop. */
  field?: boolean;
  /** A ghost or a phantom fist: damage only. No flinch, posture or MP. */
  phantom?: boolean;
  src: FxSource;
}

type Outcome = "miss" | "deflect" | "block" | "hit";

/** One of Asura's phantom fists, flying from its owner to the foe. */
export interface Fist {
  owner: 0 | 1;
  /** Frames before it leaves, then frames in the air. */
  delay: number;
  t: number;
  flight: number;
  x: number;
  y: number;
  damage: number;
  /** Which of the barrage it is, for its path. */
  index: number;
  kind: 'arm' | 'barrage';
}

export class Match {
  readonly fighters: [Fighter, Fighter];
  projectiles: Projectile[] = [];
  echoes: Echo[] = [];
  drops: Drop[] = [];
  decoys: Decoy[] = [];
  fists: Fist[] = [];
  events: GameEvent[] = [];
  timeLeft = ROUND_FRAMES;
  winner: 0 | 1 | "draw" | null = null;
  private seed: number;

  constructor(
    a: Loadout,
    b: Loadout,
    seed = 12345,
    readonly rules: MatchRules = { competitive: true },
  ) {
    this.fighters = [new Fighter(0, sanitize(a)), new Fighter(1, sanitize(b))];
    this.seed = seed >>> 0 || 1;
    this.fighters[1].dummy = rules.dummy ?? null;
  }

  private random(): number {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 0x100000000;
  }

  /** Advance one fixed 60 Hz frame. */
  step(inputs: [InputFrame, InputFrame]): void {
    if (this.winner !== null) return;
    this.fighters.forEach((f, i) => this.bufferInput(f, inputs[i].pressed));
    // Alternate who acts first so neither side wins every trade.
    const first = this.timeLeft % 2;
    for (const i of [first, 1 - first])
      this.updateFighter(this.fighters[i], this.fighters[1 - i], inputs[i]);
    this.updateProjectiles();
    this.updateEchoes();
    this.updateGhosts();
    this.updateFists();
    this.updateStorms();
    this.updateDrops();
    this.updateDecoys();
    this.timeLeft--;
    this.checkEnd();
  }

  /**
   * Area attacks still winding up or striking: where they will land. This one list drives
   * both the warning on the floor and everything that reacts to being warned.
   */
  zones(): Zone[] {
    return this.fighters.flatMap((f) => zoneOf(f) ?? []);
  }

  /** Is `f` standing where an enemy area attack is about to land? */
  warned(f: Fighter): boolean {
    return this.zones().some((z) => z.owner !== f.id && Math.abs(f.x - z.x) <= z.radius);
  }

  private bufferInput(f: Fighter, pressed: Action[]): void {
    for (const action of pressed) {
      if (action === "toggleChain") {
        f.chainOn = !f.chainOn;
        f.queue = [];
      } else if (action === "toggleAuto") {
        f.autoOn = !f.autoOn;
      } else if (this.hasEffect(f, action)) {
        // Empty hotbar slots and an empty sub-weapon must not overwrite a buffered press.
        f.buffer = { action, ttl: 8 };
      }
    }
  }

  private hasEffect(f: Fighter, action: Action): boolean {
    if (action.startsWith("slot")) return !!this.slotSkill(f, action);
    const sub = SUBS[f.loadout.sub];
    return action !== "sub" || !!sub.skill || !!sub.knifeCombat;
  }

  private updateFighter(f: Fighter, foe: Fighter, input: InputFrame): void {
    this.tickTimers(f);
    if (f.hp <= 0) return;

    const free = f.stun === 0 && !f.action && f.dodge === 0;
    f.blocking =
      free &&
      f.grounded &&
      input.block &&
      !!f.defense.guard &&
      !f.guardLocked &&
      f.guard > 0;
    if (free && !f.blocking) f.facing = foe.x >= f.x ? 1 : -1;

    if (f.stun === 0) this.consumeBuffer(f, foe, input);
    if (f.charging && !f.charging.stopped) this.buildCharge(f, f.charging);
    // A long stun breaks Twin Storm and vents half the heat.
    if (f.twin && f.stun > 30) {
      f.twin = false;
      f.heat = Math.floor(f.heat / 2);
    }
    if (f.autoWait > 0) {
      // Being hit, or doing anything else, abandons the wind-up.
      if (f.stun > 0 || f.action || f.dodge > 0 || f.blocking)
        f.autoWait = f.autoSwing = 0;
      else if (--f.autoWait === 0) this.autoStrike(f, foe);
    }

    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const tapped = dir !== f.held ? dir : 0;
    f.held = dir;
    if (!(tapped && tapped * f.facing === 1 && this.tryPursuit(f, foe)) && tapped && f.action)
      this.readDirection(f, f.action, tapped * f.facing);
    if (f.action?.def.slide) this.slide(f, f.action, dir, tapped);

    let move = 0;
    const a = f.action;
    const sheathing =
      !!a?.def.moveInRecovery && a.frame >= a.def.startup + a.def.active;
    const channel = a?.def.channel;
    if (channel) f.facing = foe.x >= f.x ? 1 : -1;
    if ((!a || sheathing || channel) && f.stun === 0 && f.dodge === 0) {
      move = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      const factor = f.blocking
        ? f.defense.guard!.moveMultiplier
        : channel
          ? channel.walk
          : sheathing
          ? 0.7
          : 1;
      f.x += move * f.moveSpeed * factor;
    }
    // A long auto-attack animation stops as soon as the fighter does anything else.
    if (
      SUBS[f.loadout.sub].autoSwingFrames &&
      (f.stun > 0 ||
        f.action ||
        f.dodge > 0 ||
        f.blocking ||
        move !== 0 ||
        !f.grounded)
    ) {
      f.autoSwing = 0;
    }
    f.x += f.vx;
    f.vx *= 0.8;
    f.vy += GRAVITY;
    f.y = Math.min(FLOOR_Y, f.y + f.vy);
    if (f.y >= FLOOR_Y) f.vy = 0;
    f.x = Math.max(WALL_L, Math.min(WALL_R, f.x));

    if (f.action) {
      const a = f.action;
      this.updateAction(f, foe);
      // Swift: every other frame plays twice. A spell's cast time is not motion.
      if (
        a.mods.swift &&
        f.action === a &&
        (!a.def.spell || a.frame > a.def.startup)
      ) {
        a.swiftDebt += 0.5;
        if (a.swiftDebt >= 1) {
          a.swiftDebt--;
          this.updateAction(f, foe);
        }
      }
    } else if (
      AUTO.automatic &&
      f.autoOn &&
      !f.dummy &&
      f.stun === 0 &&
      f.dodge === 0 &&
      !f.blocking &&
      move === 0 &&
      (this.inReach(f, foe, f.def.autoRange) ||
        this.decoyInReach(f, f.def.autoRange))
    ) {
      this.autoAttack(f, foe);
    }
  }

  private tickTimers(f: Fighter): void {
    if (f.stun > 0) f.stun--;
    this.tickArts(f);
    if (f.grace > 0) f.grace--;
    if (f.spirit > 0) f.spirit--;
    for (const kind of Object.keys(f.immune) as Interrupt[])
      if (f.immune[kind] > 0) f.immune[kind]--;
    if (f.armorBroken > 0) f.armorBroken--;
    if (f.dodge > 0 && --f.dodge === 0) f.quick = false;
    if (f.dodgeCooldown > 0) f.dodgeCooldown--;
    if (f.autoCooldown > 0) f.autoCooldown--;
    if (f.backstepFrames > 0) f.backstepFrames--;
    const mark = f.mark;
    if (mark) {
      mark.frames--;
      // A tick timed against dodge or invincibility frames is simply lost.
      if (mark.frames % mark.interval === 0 && !f.invulnerable && f.hp > 0) {
        const owner = this.fighters[mark.owner];
        const dealt = this.damage(owner, f, mark.damage);
        this.recoverMp(owner, mark.mp);
        this.tag(f, `${dealt}`, '#b9a2ff', dealt);
      }
      if (mark.frames <= 0) f.mark = null;
    }
    if (f.autoSwing > 0) f.autoSwing--;
    if (f.guardFlash > 0) f.guardFlash--;
    // Automatic flurries follow each other closely, so a skill pressed during one waits
    // for it to end instead of expiring.
    const waiting =
      f.action?.def.id === KNIFE_FLURRY &&
      !!f.buffer &&
      /^(slot\d|skill|special|sub)$/.test(f.buffer.action);
    if (f.buffer && !waiting && --f.buffer.ttl <= 0) f.buffer = null;
    if (f.ransei.frames > 0 && --f.ransei.frames === 0) f.ransei.stacks = 0;
    if (f.empower.frames > 0) f.empower.frames--;
    if (f.regen.frames > 0) {
      f.regen.frames--;
      this.heal(f, f.regen.perSecond / 60);
    }
    if (f.aura.frames > 0) {
      f.aura.frames--;
      f.hp -= f.aura.drain / 60;
      // It never kills: at 10% HP the aura goes out.
      if (f.hp <= f.def.hp * 0.1) {
        f.aura.frames = 0;
        f.buffs.speedFrames = 0;
        f.buffs.speed = 1;
        this.tag(f, "AURA FADES", "#ffd27a");
      }
    }
    if (f.buffs.speedFrames > 0 && --f.buffs.speedFrames === 0)
      f.buffs.speed = 1;
    if (f.buffs.mpFrames > 0 && --f.buffs.mpFrames === 0) f.buffs.mpOnHit = 0;
    if (f.moonFrames > 0) f.moonFrames--;
    this.tickNightmare(f);
    for (const id in f.cooldowns) if (f.cooldowns[id] > 0) f.cooldowns[id]--;
    if (f.boost && --f.boost.frames <= 0) f.boost = null;
    if (f.ward && --f.ward.frames <= 0) {
      this.restoreMp(f, f.ward.charges * f.ward.def.mpPerUnused);
      f.ward = null;
    }
    if (f.charge !== null)
      f.charge = Math.min(
        MAX_CHARGE,
        f.charge + (f.charge < 100 ? 100 : 50) / CHARGE_FRAMES,
      );
    if (f.marked > 0) f.marked--;
    f.posture = Math.max(0, f.posture - 0.12);
    f.gainMp(MP_REGEN);
    this.updateEvasion(f);
    this.updateGuard(f);
    if (f.poison) {
      f.poison.frames--;
      if (f.poison.frames % f.poison.interval === 0) {
        const dealt = this.damage(this.fighters[1 - f.id], f, f.poison.damage);
        this.tag(f, "POISON", "#8cff6a", dealt);
      }
      if (f.poison.frames <= 0) f.poison = null;
    }
  }

  private tickArts(f: Fighter): void {
    if (f.pursuit > 0) f.pursuit--;
    if (f.iframeLock > 0) f.iframeLock--;
    if (f.fear.frames > 0) f.fear.frames--;
    if (f.fear.immune > 0) f.fear.immune--;
    if (f.release && --f.release.frames <= 0) f.release = null;
    if (f.asura && --f.asura.frames <= 0) this.endAsura(f);
  }

  private startAsura(f: Fighter): void {
    f.asura = { frames: ASURA.frames, strain: 0 };
    f.release = null;
    this.events.push({ type: 'buff', x: f.x, y: f.y, src: this.source(f, 'asura_aura', false) });
    this.tag(f, 'ASURA AURA', '#ff5a6e');
  }

  /** The stance goes out and its strain comes back as the barrage state. */
  private endAsura(f: Fighter): void {
    const strain = f.asura!.strain;
    f.asura = null;
    f.cooldowns.asura_aura = ASURA.cooldown;
    f.release = { frames: RELEASE.frames + RELEASE.framesPerStrain * strain, strain };
    this.events.push({ type: 'buff', x: f.x, y: f.y, src: this.source(f, 'asura_release', false) });
    this.tag(f, 'ASURA RELEASED', '#8fd8ff');
  }

  /** Each attack under Asura strains the body; past a point it costs HP, then ends it. */
  private strain(f: Fighter, def: SkillDef): void {
    const asura = f.asura;
    // Follow-ups of a cast already counted don't count again.
    if (!asura || !(def.damage > 0 || def.channel) || def.id === 'energy_counter' || def.beam) return;
    asura.strain = Math.min(ASURA.strainLimit, asura.strain + (def.channel ? 2 : 1));
    if (asura.strain >= ASURA.strainCost) this.payHp(f, Math.round(f.def.hp * ASURA.hpCost));
    if (asura.strain >= ASURA.strainLimit) this.endAsura(f);
  }

  /** Forward, shortly after a skill hit: a short dash back into reach. */
  private tryPursuit(f: Fighter, foe: Fighter): boolean {
    const id = f.def.pursuit;
    if (!id || f.pursuit <= 0 || f.stun > 0 || f.dodge > 0 || f.blocking) return false;
    const a = f.action;
    // Only once the hits are out, so it never throws away part of a string.
    if (a && (a.def.projectile ? a.shotsFired < a.def.projectile.count : !a.plan.length || a.def.damage === 0 || a.hitsDone < a.plan.length)) return false;
    const gap = (foe.x - f.x) * f.facing;
    const def = SKILLS[id];
    if (gap < PURSUIT.minGap || f.cooldowns[id] > 0 || f.mp < def.mp) return false;
    // A combo still waiting carries on after the dash.
    const queue = f.queue;
    if (!this.startSkill(f, { skill: id, tag: 'none' }, 0)) return false;
    f.queue = queue;
    f.pursuit = 0;
    this.tag(f, 'PURSUIT', '#ffd27a');
    return true;
  }

  /** Dodging out of a string that has landed leaves a ghost to finish it. */
  private abstractStep(f: Fighter): void {
    const a = f.action;
    if (!a?.def.abstract || !a.connected || a.hitsDone >= a.plan.length) return;
    if (f.cooldowns.abstract_step > 0 || f.iframeLock > 0) return;
    f.ghost = { x: f.x, y: f.y, vx: f.vx, facing: f.facing, action: { ...a } };
    f.cooldowns.abstract_step = ABSTRACT.cooldown;
    f.iframeLock = DODGE_FRAMES + IFRAME_LOCK;
    f.queue = [];
    this.events.push({ type: 'blink', x: f.x, y: f.y, src: this.source(f, 'abstract_step', false) });
    this.tag(f, 'ABSTRACT STEP', '#9fb4ff');
  }

  private updateGhosts(): void {
    for (const f of this.fighters) {
      const g = f.ghost;
      if (!g) continue;
      const foe = this.fighters[1 - f.id];
      const a = g.action;
      const d = a.def;
      a.frame++;
      if (d.lunge?.at === a.frame) g.vx = g.facing * d.lunge.speed;
      g.x = Math.max(WALL_L, Math.min(WALL_R, g.x + g.vx));
      g.vx *= 0.8;
      const t = a.frame - d.startup;
      if (a.hitsDone < a.plan.length && t >= a.plan[a.hitsDone].at) {
        const damage = a.plan[a.hitsDone].damage * a.mods.damage * ABSTRACT.damage;
        a.hitsDone++;
        const src = this.source(f, d.id, false);
        this.events.push({ type: 'slash', x: g.x, y: g.y - 55, facing: g.facing, range: d.range, color: f.def.color, src, hit: a.hitsDone - 1 });
        const dx = (foe.x - g.x) * g.facing;
        if (dx > -30 && dx <= d.range && Math.abs(foe.y - g.y) < REACH_Y)
          this.resolve(f, foe, this.phantomAttack(damage, src), g.x);
      }
      if (f.hp <= 0 || (a.hitsDone >= a.plan.length && t >= d.active + ABSTRACT.linger)) f.ghost = null;
    }
  }

  private phantomAttack(damage: number, src: FxSource): Attack {
    return { damage, posture: 0, stun: 0, knockback: 0, pierce: false, armorBreak: 0, lifesteal: 0, phantom: true, src };
  }

  private updateFists(): void {
    this.fists = this.fists.filter((fist) => {
      if (fist.delay > 0) {
        // It leaves from wherever its owner is by then.
        if (--fist.delay === 0) {
          const owner = this.fighters[fist.owner];
          fist.x = owner.x;
          fist.y = owner.y;
        }
        return true;
      }
      if (++fist.t < fist.flight) return true;
      const owner = this.fighters[fist.owner];
      const target = this.fighters[1 - fist.owner];
      if (owner.hp <= 0) return false;
      if (Math.abs(target.x - fist.x) <= RELEASE.reach && Math.abs(target.y - fist.y) < REACH_Y)
        this.resolve(owner, target, this.phantomAttack(fist.damage, this.source(owner, 'phantom_fist', false)), fist.x);
      return false;
    });
  }

  private sendFist(f: Fighter, kind: Fist['kind'], index: number, delay: number, flight: number, damage: number): void {
    this.fists.push({ owner: f.id, delay, t: 0, flight, x: f.x, y: f.y, damage, index, kind });
  }

  /** Charges refill one at a time. */
  private updateEvasion(f: Fighter): void {
    if (f.evasion >= f.defense.evasionCharges) {
      f.evasionProgress = 0;
      return;
    }
    f.evasionProgress += f.defense.evasionRecharge;
    if (f.evasionProgress >= DEFENSE.dodge.rechargeFrames) {
      f.evasion++;
      f.evasionProgress = 0;
    }
  }

  private updateGuard(f: Fighter): void {
    const guard = f.defense.guard;
    if (!guard) return;
    const rules = DEFENSE.guard;
    if (f.blocking) {
      f.guardDelay = rules.delayFrames;
      f.guard = Math.max(
        0,
        f.guard - (rules.holdPerSecond * f.defense.guardCost) / 60,
      );
      // Holding it dry only drops the guard: a self-inflicted stun would also hand out stun immunity.
      if (f.guard === 0) this.breakGuard(f, false);
    } else if (f.guardDelay > 0) {
      f.guardDelay--;
    } else {
      f.guard = Math.min(rules.max, f.guard + guard.rechargePerSecond / 60);
      if (f.guard >= rules.unlockAt) f.guardLocked = false;
    }
  }

  private breakGuard(f: Fighter, stun: boolean): void {
    f.guard = 0;
    f.guardLocked = true;
    f.blocking = false;
    f.guardDelay = DEFENSE.guard.delayFrames;
    if (stun && this.tryInterrupt(f, "stun")) f.stun = DEFENSE.guard.breakStun;
    this.tag(f, "GUARD BREAK", "#ff9a3c");
    this.breakEvent(f, "shield");
  }

  private consumeBuffer(f: Fighter, foe: Fighter, input: InputFrame): void {
    const b = f.buffer;
    if (!b) return;
    if (b.action === "dodge") {
      // A dodge cuts a Knife Combat flurry or a charge short (its MP is lost), and can leave a landed string behind.
      const abstract = f.canAbstract;
      const charging = !!f.action?.def.rage && !f.action.released;
      const cancellable = !f.action || f.action.def.id === KNIFE_FLURRY || !!f.action.def.channel || abstract || charging;
      if (
        !f.def.dodgeExempt &&
        cancellable &&
        f.dodgeCooldown === 0 &&
        f.dodge === 0
      ) {
        if (f.evasion <= 0) {
          this.tag(f, "NO EVASION", "#8899aa");
          f.buffer = null;
          return;
        }
        f.evasion--;
        if (abstract) this.abstractStep(f);
        if (charging) f.queue = [];
        f.action = null;
        f.dodge = DODGE_FRAMES;
        f.quick = abstract;
        f.dodgeCooldown = DEFENSE.dodge.cooldownFrames;
        // Dash the held direction; backstep if none.
        f.vx = ((input.right ? 1 : 0) - (input.left ? 1 : 0) || -f.facing) * 18;
        f.buffer = null;
      }
      return;
    }
    // Garyou Tensei pressed during Shadowless Slash becomes Divine Slash.
    const current = f.action;
    if (
      current?.def.id === "shadowless" &&
      !current.follow &&
      f.stacks >= DIVINE_STACKS &&
      this.pressedSkill(f, b.action) === "garyou"
    ) {
      current.follow = true;
      f.buffer = null;
      return;
    }
    if (current?.def.channel && this.pressedSkill(f, b.action) === current.def.id) {
      current.releaseAsked = true;
      f.buffer = null;
      return;
    }
    if (f.action || (f.dodge > 0 && !f.quick) || f.blocking) return;
    // An early press waits out the cooldown for as long as the buffer lasts.
    if (b.action === "auto" && f.autoCooldown > 0) return;
    f.buffer = null;
    const { cls, sub } = f.loadout;
    switch (b.action) {
      case "auto":
        this.autoAttack(f, foe);
        break;
      case "jump":
        if (f.grounded) f.vy = JUMP_VY;
        break;
      case "sub": {
        const id = SUBS[sub].skill;
        if (id) this.useSkill(f, id);
        else if (SUBS[sub].knifeCombat) this.useSkill(f, KNIFE_COMBAT);
        break;
      }
      case "skill":
        this.useSkill(f, f.def.skillU);
        break;
      case "special":
        this.useSkill(f, specialSkill(cls, sub));
        break;
      default: {
        const id = this.slotSkill(f, b.action);
        if (id) this.useSkill(f, id);
      }
    }
  }

  private pressedSkill(f: Fighter, action: Action): string | null {
    if (action === "skill") return f.def.skillU;
    if (action === "special") return specialSkill(f.loadout.cls, f.loadout.sub);
    if (action === "sub") return SUBS[f.loadout.sub].skill;
    return action.startsWith("slot") ? this.slotSkill(f, action) : null;
  }

  private slotSkill(f: Fighter, action: Action): string | null {
    return hotbar(f.loadout)[Number(action.slice(4))] ?? null;
  }

  /** Every skill press lands here: run the opener's enabled combo, else the skill alone. */
  private useSkill(f: Fighter, id: string): void {
    const combo = activeCombo(f.loadout, id);
    if (!combo) {
      f.queue = [];
      this.startSkill(f, { skill: id, tag: "none" }, 0);
      return;
    }
    const slots = usableSlots(f.loadout, combo);
    // Chain OFF: only the opener is performed.
    f.queue = (f.chainOn ? slots : slots.slice(0, 1)).map(
      (slot, index, list) => ({ slot, index, combo: list }),
    );
    f.run = newRun();
    this.startNext(f);
  }

  private startNext(f: Fighter): void {
    const next = f.queue.shift();
    const run = f.run ?? newRun();
    if (
      next &&
      !this.startSkill(f, next.slot, next.index, {
        combo: next.combo,
        step: next.index,
        run,
      })
    )
      f.queue = [];
  }

  private startSkill(
    f: Fighter,
    slot: ComboSlot,
    index: number,
    chain: ChainStep | null = null,
  ): boolean {
    const foe = this.fighters[1 - f.id];
    const def = skillToUse(f, slot.skill);
    if (def.loadLevels && !chargeLevel(f)) {
      this.tag(f, "NOT CHARGED", "#8899aa");
      return false;
    }
    if (def.leap && !f.grounded) return false;
    const tag = TAGS[index === 0 ? "none" : slot.tag];
    // Mind's Eye gives up the combo rather than waste a skill on an immune foe.
    if (tag.id === "mindseye" && this.resists(foe, def)) {
      this.tag(f, "RESISTED", "#c9a2ff");
      return false;
    }
    const reason = skillRefusal(f, def);
    if (reason) {
      this.tag(f, reason, "#8899aa");
      return false;
    }
    const { cost: base, discounted } = skillCost(f, def);
    // Skills a combo adds by itself (counters, follow-ups) start at place 0 and carry no tag.
    const step = chain
      ? comboStep(chain.run, tag.id, index, chain.combo.length, base)
      : null;
    const cost = step ? Math.round(step.cost) : base;
    let hpCost = 0;
    if (f.mp < cost) {
      if (tag.id === "tenacity")
        hpCost =
          Math.ceil((cost - f.mp) / MP_UNIT) * Math.round(f.def.hp * 0.1);
      if (!hpCost || f.hp <= hpCost) {
        this.tag(f, "NO MP", "#8899aa");
        return false;
      }
    }
    // Arcane Strike takes everything, unless a tag makes it free.
    const spent = def.spendsAll && cost > 0 ? f.mp : Math.min(cost, f.mp);
    f.mp -= spent;
    this.payHp(f, hpCost);
    const place = index + 1;
    const run = step?.run;
    const mods: Mods = {
      damage: step?.damage ?? 1,
      lifesteal: 0,
      smite: !!run && run.smitePenalty,
      swift: tag.id === "swift" && canSwift(def),
      sureHit: tag.id === "mindseye",
      tough: tag.id === "tough" || !!run?.toughNext,
      graceAfter: false,
    };
    if (run) {
      // Tough carries to the next skill, unless that one is Tough itself.
      run.toughNext = tag.id === "tough" && !run.toughNext;
      if (tag.id === "invincible" && !run.invincibleUsed) {
        run.invincibleUsed = true;
        mods.graceAfter = this.random() < 0.1 * place;
      }
      chain!.run = f.run = run;
    }
    if (tag.id === "bloodsucker") {
      mods.lifesteal = (place - 1) / 100;
      if (f.spirit > 0) {
        this.payHp(f, Math.round((f.def.hp * Math.max(0, 10 - place)) / 100));
        mods.damage *= 1 + (10 + place) / 100;
      }
      f.spirit = 600;
    }
    if (discounted) f.halfMp = false;
    if (
      def.spell &&
      !def.startsCharge &&
      f.charge !== null &&
      def.id !== "magic_cannon"
    ) {
      f.charge = Math.min(MAX_CHARGE, f.charge + CAST_CHARGE);
    }
    if (def.id !== KNIFE_FLURRY)
      f.arcaneBonus = def.spendsAll ? spent * def.spendsAll : 0;
    // Knife Combat lasts until a different skill is used. Using it again changes nothing.
    if (def.id === KNIFE_COMBAT) {
      if (!f.knife) this.tag(f, "KNIFE COMBAT", "#7de0ff");
      f.knife = true;
    } else if (def.entersKnife) f.knife = true;
    else if (def.id !== KNIFE_FLURRY) f.knife = false;
    if (f.aura.frames > 0) mods.damage *= f.aura.damage;
    if (f.asura && def.damage > 0) mods.damage *= ASURA.damage;
    const plan = this.plan(f, def);
    if (def.hitDamage) plan.forEach((hit, i) => (hit.damage = def.hitDamage![i]));
    f.freeRepeat = def.freeRepeat && cost > 0 ? def.id : null;
    let wind = 0;
    if (def.wind) {
      wind = f.wind;
      f.wind = 0;
      this.restoreMp(f, wind * def.wind.mpPerStack);
    }
    // The charge is spent by the next attack skill other than the one that granted it.
    const moon = f.moonFrames > 0 && def.damage > 0 && !def.echo;
    if (moon) f.moonFrames = 0;
    const charge = def.id === "magic_cannon" ? (f.charge ?? 0) : 0;
    const ahead = Math.max(
      0,
      Math.min(def.area?.reach ?? 0, (foe.x - f.x) * f.facing),
    );
    const areaX = def.drops
      ? foe.x
      : Math.max(WALL_L, Math.min(WALL_R, f.x + f.facing * ahead));
    if (def.cooldown) f.cooldowns[def.id] = def.cooldown;
    if (f.quick) {
      // Acting ends the hop and its invulnerability, and turns back to the foe.
      f.quick = false;
      f.dodge = 0;
      f.facing = foe.x >= f.x ? 1 : -1;
    }
    f.action = {
      def,
      mods,
      plan,
      rage: def.rage ? Math.min(70, (chain ? index : 0) * def.rage.perSlot) : 0,
      held: 0,
      released: false,
      originX: f.x,
      ailment: null,
      paidByMark: false,
      behind: false,
      next: null,
      castGap: Math.abs(foe.x - f.x),
      charge,
      areaX,
      frame: 0,
      hitsDone: 0,
      shotsFired: 0,
      parried: false,
      follow: false,
      connected: false,
      blocked: false,
      swiftDebt: 0,
      chain,
      wind,
      moon,
      evade: !!def.soulHunter && f.souls >= def.soulHunter.evadeAt,
    };
    if (def.asura) {
      // Turning it off early is never a free escape.
      f.action.noInvuln = !!f.asura || f.iframeLock > 0;
      if (!f.action.noInvuln) f.iframeLock = def.invulnerableUntil! + IFRAME_LOCK;
    }
    if (f.fear.frames > 0 && (def.damage > 0 || def.channel)) {
      f.fear.frames = 0;
      f.action.delay = FEAR.delay;
      this.tag(f, 'SHAKEN', '#c59bff');
    }
    this.strain(f, def);
    if (def.backstep && this.warned(f)) {
      f.gainMp(def.backstep.warnMp);
      this.tag(f, `TIMED BACKSTEP +${def.backstep.warnMp} MP`, "#7de0ff");
    }
    if (tag.id !== "none") this.tag(f, tag.label, tag.color);
    if (f.arcaneBonus > 0 && def.spendsAll)
      this.tag(f, `AMPR +${Math.round(f.arcaneBonus)}`, "#7de0ff");
    if (tag.id === "smite") {
      this.events.push({ type: "flash" }, { type: "shake", power: 0.006 });
    }
    return true;
  }

  /** Works out this use's hits, and spends or builds the Katana's stacks and buff. */
  private plan(f: Fighter, def: SkillDef): { at: number; damage: number; finisher?: boolean }[] {
    let damage = def.loadLevels
      ? def.loadLevels[chargeLevel(f) - 1]
      : def.damage;
    let count = def.hits;
    if (def.moreHitsBeyond) {
      const gap = Math.abs(this.fighters[1 - f.id].x - f.x);
      count = 1 + def.moreHitsBeyond.filter((d) => gap > d).length;
    }
    if (def.id === "magic_cannon") {
      // Charge adds both power and hits.
      const charge = f.charge ?? 0;
      const hits = 1 + Math.min(4, Math.floor(charge / 50));
      return Array.from({ length: hits }, (_, i) => ({
        at: i * 5,
        damage: (def.damage + (def.perCharge ?? 0) * charge) / hits,
      }));
    }
    if (def.halvesNextMp && f.halfMp) damage *= 0.5;
    if (def.repeatBoost) {
      if (f.boost?.skill === def.id) {
        damage *= def.repeatBoost.damage;
        this.tag(f, def.repeatBoost.label, "#bfe4ff");
      }
      f.boost = { skill: def.id, frames: def.repeatBoost.frames };
    }
    if (def.id === "tenryu") {
      // A recast adds power but never refreshes the timer.
      if (f.ransei.frames > 0)
        f.ransei.stacks = Math.min(4, f.ransei.stacks + 1);
      else f.ransei = { frames: RANSEI_FRAMES, stacks: 0 };
      damage *= 1 + 0.25 * f.ransei.stacks;
    }
    if (def.perStack !== undefined) {
      damage += def.perStack * f.stacks;
      f.stacks = 0;
    }
    if (
      damage > 0 &&
      !def.projectile &&
      !def.empowers &&
      def.id !== KNIFE_FLURRY &&
      f.empower.frames > 0
    ) {
      damage *= 1 + f.empower.bonus;
      f.empower.frames = 0;
      this.tag(f, "EMPOWERED", "#ffe38a");
    }
    const plan: { at: number; damage: number; finisher?: boolean }[] = Array.from({ length: count }, (_, i) => ({
      at: def.hitAt?.[i] ?? Math.floor((i * def.active) / def.hits),
      damage:
        def.id === KNIFE_FLURRY
          ? f.def.autoDamage * KNIFE.damagePerHit
          : damage,
    }));
    if (def.id === "kasumisetsu" && f.ransei.frames > 0) {
      const extra = def.buffHit!;
      plan.push({
        at: extra.at,
        damage: extra.damage + extra.perStack * f.ransei.stacks,
        finisher: true,
      });
      f.ransei = { frames: RANSEI_FRAMES + 180 * f.ransei.stacks, stacks: 0 };
      this.tag(f, "ZAN'I", "#ffd0e0");
    }
    f.stacks = Math.min(MAX_STACKS, f.stacks + (def.stacks ?? 0));
    return plan;
  }

  private updateAction(f: Fighter, foe: Fighter): void {
    const a = f.action!;
    const d = a.def;
    if (a.delay) {
      a.delay--;
      return;
    }
    if (d.channel) return this.updateChannel(f, a);
    if (d.asura && a.frame === d.startup) {
      if (f.asura) this.endAsura(f);
      else this.startAsura(f);
    }
    if (d.rage && !a.released) {
      this.holdCharge(f, a);
      return;
    }
    if (d.rage && a.dash) {
      // Ten frames of dash, arriving as the thrust lands.
      const u = Math.min(1, (a.frame - d.startup) / 10);
      f.x = a.dash.from + (a.dash.to - a.dash.from) * (1 - (1 - u) ** 2);
    }
    if (d.leapStrike) this.leapStrike(f, foe, a);
    if (d.backstab) this.slip(f, foe, a);
    if (d.backstep && a.frame === 14 && Math.abs(f.x - a.originX) >= d.backstep.distance) {
      f.backstepFrames = d.backstep.frames;
      this.tag(f, 'BACKSTEP', '#7de0ff');
    }
    const front = d.teleportGap !== undefined;
    if (
      d.teleportAt === a.frame &&
      (!front || Math.abs(foe.x - f.x) <= (d.teleportReach ?? Infinity))
    ) {
      this.events.push({
        type: "blink",
        x: f.x,
        y: f.y,
        src: this.source(f, d.id, false),
      });
      // In front: on the side the user came from. Otherwise: behind the foe.
      const goal = front
        ? foe.x - (Math.sign(foe.x - f.x) || f.facing) * d.teleportGap!
        : foe.x - foe.facing * 70;
      f.x = Math.max(WALL_L, Math.min(WALL_R, goal));
      f.facing = foe.x >= f.x ? 1 : -1;
      this.events.push({
        type: "blink",
        x: f.x,
        y: f.y,
        src: this.source(f, d.id, false),
      });
    }
    const dash = d.dashThrough;
    if (dash && a.frame >= dash.from && a.frame <= dash.to) {
      if (!a.dash) {
        const ahead = (foe.x - f.x) * f.facing;
        const found =
          ahead > -30 && ahead <= dash.reach && Math.abs(foe.y - f.y) < REACH_Y;
        // Stopping short never drags the user backward.
        const stop =
          dash.past >= 0
            ? foe.x + f.facing * dash.past
            : f.x + f.facing * Math.max(0, ahead + dash.past);
        let goal = found ? stop : f.x + f.facing * dash.miss;
        if (dash.max !== undefined) goal = f.x + f.facing * Math.min(dash.max, Math.abs(goal - f.x));
        a.dash = { from: f.x, to: Math.max(WALL_L, Math.min(WALL_R, goal)) };
      }
      // Momentum: fast through the foe, then slowing to a stop beyond them.
      const p = (a.frame - dash.from) / (dash.to - dash.from);
      const u = dash.ease === 'drive' ? 1 - (1 - p ** 1.5) ** 2.2 : 1 - (1 - p) ** 3;
      f.x = a.dash.from + (a.dash.to - a.dash.from) * u;
      // Turn round only once the slide has stopped.
      if (a.frame === dash.to) f.facing = foe.x >= f.x ? 1 : -1;
    }
    if (d.nightmare && a.frame === d.startup) this.toggleNightmare(f, d);
    if (d.soulHunter && a.frame === d.startup) this.releaseSouls(f, a);
    if (d.lunge?.at === a.frame && !(d.lunge.holdForward && f.held === f.facing))
      f.vx = f.facing * d.lunge.speed;
    if (d.leap && a.frame === 0) {
      f.vy = d.leap.vy;
      f.vx = -f.facing * d.leap.back;
    }
    if (d.buff && a.frame === d.startup) {
      const { frames, damageMultiplier, regenPerSecond, drainPerSecond } =
        d.buff;
      if (damageMultiplier)
        f.aura = {
          frames,
          damage: damageMultiplier,
          drain: drainPerSecond ?? 0,
    };
      if (regenPerSecond) f.regen = { frames, perSecond: regenPerSecond };
      if (d.buff.speedMultiplier) {
        f.buffs.speed = d.buff.speedMultiplier;
        f.buffs.speedFrames = d.buff.frames;
      }
      if (d.buff.mpOnAutoHit) {
        f.buffs.mpOnHit = d.buff.mpOnAutoHit;
        f.buffs.mpFrames = d.buff.frames;
      }
      this.events.push({
        type: "buff",
        x: f.x,
        y: f.y,
        src: this.source(f, d.id, false),
      });
      this.tag(f, d.name.toUpperCase(), "#a0ffcf");
    }
    // Recasting while a ward is up changes nothing, so it can't be refreshed for free.
    if (d.ward && a.frame === d.startup && !f.ward) {
      f.ward = { charges: d.ward.charges, frames: d.ward.frames, def: d.ward };
      this.events.push({
        type: "buff",
        x: f.x,
        y: f.y,
        src: this.source(f, d.id, false),
      });
      this.tag(f, d.name.toUpperCase(), "#ffd98a");
    }
    if (a.frame === d.startup) {
      this.castEffects(f, d);
      this.bowgunCast(f, d);
    }
    const t = a.frame - d.startup;
    // A storm deals its damage through updateStorms, not through the cast.
    if (d.damage > 0 && !d.storm && t >= 0 && t < d.active) {
      if (d.drops) {
        if (!a.shotsFired) {
          a.shotsFired = 1;
          this.spawnDrops(f, foe, a);
        }
      } else if (d.projectile) {
        const count = d.moreHitsBeyond
          ? a.plan.length
          : d.projectile.count + (d.releases?.addsShots ? f.released : 0);
        if (
          a.shotsFired < count &&
          t >= (d.projectile.delay ?? 0) + a.shotsFired * d.projectile.spacing
        ) {
          a.shotsFired++;
          this.events.push({
            type: "cast",
            x: f.x + f.facing * 46,
            y: f.y - 60,
            dir: f.facing,
            src: this.source(f, d.id, a.mods.smite),
          });
          this.spawnMoon(f, a);
          // Vanquisher spends the damage buff for a heavier, sure shot.
          const spent = d.consumesAura && f.aura.frames > 0 ? d.consumesAura : 0;
          if (spent) f.aura = { frames: 0, damage: 1, drain: 0 };
          let heated = 0;
          if (d.consumesHeat && f.heat >= 5) {
            f.heat -= 5;
            f.mp = Math.min(f.def.mp, f.mp + 20);
            heated = d.consumesHeat;
          }
          const base = d.loadLevels ? d.loadLevels[f.released - 1] : d.damage;
          const shot: Projectile = {
            x: f.x + f.facing * 40,
            y: f.y - 60,
            vx: f.facing * (d.projectile.trap
              ? Math.max(6, Math.min(450, Math.max(120, Math.abs(this.fighters[1 - f.id].x - f.x))) / d.projectile.trap.frames)
              : d.projectile.speed),
            owner: f.id,
            def: d,
            proj: d.projectile,
            travel: d.projectile.trap
              ? Math.min(450, Math.max(120, Math.abs(this.fighters[1 - f.id].x - f.x))) - 40
              : d.wind
                ? d.wind.travel + a.wind * d.wind.travelPerStack
                : d.projectile.travel,
            damage: spent + heated +
              (base + (d.releases?.perLevel ?? 0) * f.released + a.wind * (d.wind?.damagePerStack ?? 0)) *
              a.mods.damage * (1 + 0.03 * f.heat),
            lifesteal: a.mods.lifesteal,
            sureHit: a.mods.sureHit || spent > 0,
            hit: false,
            smite: a.mods.smite,
            more: a.shotsFired < count,
          };
          if (d.projectile.swept) shot.from = f.x;
          if (d.projectile.aimed) this.aim(shot, foe);
          this.projectiles.push(shot);
          if (d.loadLevels) this.releaseLoad(f, a);
        }
      } else if (a.hitsDone < a.plan.length && t >= a.plan[a.hitsDone].at) {
        const reach = d.beam ? d.beam.range[0] + (d.beam.range[1] - d.beam.range[0]) * a.level! : d.range;
        const bonus = foe.armorBroken > 0 ? (d.breakBonus ?? 0) : 0;
        const venom = foe.poison ? d.consumesPoison : undefined;
        // Judged on the first hit and copied to the rest, so the thrusts can't feed themselves.
        a.ailment ??= foe.poison || foe.armorBroken > 0 || foe.stun > 0 ? (d.ailmentBonus ?? 0) : 0;
        let base = a.plan[a.hitsDone].damage;
        if (d.backstab) {
          a.behind = (f.x - foe.x) * foe.facing < 0;
          if (a.behind) {
            base = d.backstab.damage;
            if (f.backstepFrames > 0) base *= 1 + SKILLS.backstep.backstep!.bonus;
            this.tag(f, 'BACK STAB', '#ff5d8d');
          }
          f.backstepFrames = 0;
        }
        const power = d.rage ? 0.55 + (0.45 * a.rage) / 100 : 1;
        const damage = (base + a.ailment + bonus + (venom?.bonus ?? 0)) * power * (d.vsStunned && foe.stun > 0 ? d.vsStunned : 1);
        const finisher = !!a.plan[a.hitsDone].finisher;
        a.hitsDone++;
        const more = a.hitsDone < a.plan.length;
        // The charge is kept if the cast is broken before the beam leaves.
        if (d.id === "magic_cannon") f.charge = null;
        if (d.halvesNextMp) f.halfMp = true;
        const src = this.source(f, d.id, a.mods.smite);
        this.events.push({
          type: "slash",
          x: f.x,
          y: f.y - 55,
          facing: f.facing,
          range: reach,
          color: f.def.color,
          src,
          hit: a.hitsDone - 1,
        });
        const flurry = d.id === KNIFE_FLURRY;
        const near = Math.abs(foe.y - f.y) < REACH_Y;
        const reached = d.area
          ? near && Math.abs(foe.x - a.areaX) <= d.area.radius
          : d.soulHunter
            ? near && Math.abs(foe.x - a.origin!.x) <= (a.hitsDone === 1 ? d.soulHunter.innerRange : d.range)
          : d.around
            ? near && Math.abs(foe.x - f.x) <= d.range
            : this.inReach(f, foe, flurry ? f.def.autoRange : reach);
        if (reached) {
          const outcome = this.resolve(
            f,
            foe,
            {
              damage: damage * a.mods.damage,
              posture: d.posture,
              stun: d.stun,
              knockback:
                d.knockbackOnLast && a.hitsDone < a.plan.length
                  ? 0
                  : d.knockback,
              pierce:
                a.mods.sureHit ||
                a.charge > 100 ||
                (d.sureHitFrom !== undefined && a.castGap >= d.sureHitFrom),
              breaksBlock: a.charge > 100,
              armorBreak: d.armorBreak ?? 0,
              lifesteal: a.mods.lifesteal,
              dot: venom?.dot ?? d.dot,
              more,
              src,
              // Like other auto attacks, a flurry never interrupts a skill.
              light: flurry,
              interrupt: d.interrupt,
            },
            // A beam counts as ranged: it can be parried but never countered.
            d.area ? a.areaX : d.beam ? f.x : undefined,
          );
          if (outcome === "hit" && f.def.pursuit) f.pursuit = PURSUIT.window;
          // Fear: a full charge that lands makes the foe's next attack start late.
          if (outcome === "hit" && d.beam && a.level! >= 1 && !f.asura && foe.fear.immune === 0) {
            foe.fear = { frames: FEAR.window, immune: FEAR.immunity };
            this.tag(foe, 'FEAR', '#c59bff');
          }
          const pause =
            d.id === "divine_slash"
              ? HITSTOP.divineSlash
              : d.id === "zantei_counter"
                ? HITSTOP.zanteiCounter
                : finisher
                  ? HITSTOP.kasumisetsuFinisher
                  : 0;
          if (pause && outcome === "hit")
            this.events.push({ type: "hitstop", frames: pause, who: [f.id, foe.id] });
          if (flurry && outcome === "hit") {
            // The Focus bonus is per auto attack, so it pays on the first strike only.
            this.recoverMp(
              f,
              KNIFE.amprPerHit + (a.connected ? 0 : f.buffs.mpOnHit),
            );
          }
          // Souls give MP back once, and only if the ring lands.
          if (d.soulHunter && outcome === "hit" && !a.connected)
            this.recoverMp(f, (a.souls ?? 0) * SOULS.mpPerSoul);
          if (outcome === "hit") a.connected = true;
          if (outcome === "hit" && d.mark) foe.mark = { owner: f.id, ...d.mark, spent: false };
          if (outcome === "hit" && d.markMp && foe.mark?.owner === f.id && (!foe.mark.spent || a.paidByMark)) {
            a.paidByMark = foe.mark.spent = true;
            this.recoverMp(f, d.markMp);
          }
          if (outcome === "hit" && d.empowers)
            f.empower = { frames: 480, bonus: d.empowers };
          if (outcome === "block") a.blocked = true;
          if (outcome === "deflect") return;
        }
        if (d.echo) {
          this.spawnEcho(
            f,
            d.echo.delay,
            d.echo.damage * a.mods.damage * (d.rage ? 0.55 + (0.45 * a.rage) / 100 : 1),
            d.echo.range,
            a.mods.lifesteal,
            d.id,
          );
          f.moonFrames = d.echo.chargeFrames ?? 0;
        }
        this.spawnMoon(f, a);
        this.strikeDecoy(f, d.range, d.around ? 'around' : d.area ? a.areaX : undefined, d.area?.radius);
      }
    }
    // A deflect counter or posture break may have cancelled us.
    if (f.action !== a) return;
    a.frame++;
    // In a combo, a queued Garyou after Shadowless becomes Divine Slash, keeping its tag.
    const queued = f.queue[0];
    if (
      d.id === "shadowless" &&
      !a.follow &&
      a.chain &&
      a.hitsDone >= a.plan.length &&
      queued?.slot.skill === "garyou" &&
      f.stacks >= DIVINE_STACKS
    ) {
      const rest = f.queue.slice(1);
      const chain = {
        combo: queued.combo,
        step: queued.index,
        run: f.run ?? a.chain.run,
      };
      if (
        this.startSkill(
          f,
          { skill: "divine_slash", tag: queued.slot.tag },
          queued.index,
          chain,
        )
      ) {
        f.queue = rest;
        this.tag(f, "DIVINE SLASH", "#e8d4ff");
        return;
      }
    }
    if (a.follow && a.hitsDone >= a.plan.length) {
      a.follow = false;
      // Without the MP, Shadowless simply finishes.
      const queue = f.queue;
      if (
        this.startSkill(f, { skill: "divine_slash", tag: "none" }, 0, a.chain)
      ) {
        f.queue = queue;
        this.tag(f, "DIVINE SLASH", "#e8d4ff");
        return;
      }
    }
    if (a.next && a.hitsDone >= a.plan.length) {
      const skill = a.next;
      a.next = null;
      const queue = f.queue;
      // Without the MP, the first skill simply finishes.
      if (this.startSkill(f, { skill, tag: "none" }, 0, a.chain)) {
        f.queue = queue;
        this.tag(f, SKILLS[skill].name.toUpperCase(), "#e8d4ff");
        return;
      }
    }
    const end = d.startup + d.active + d.recovery;
    if (a.sliding ? a.sliding.t >= d.slide!.frames : a.frame >= end) {
      if (a.mods.graceAfter) {
        f.grace = 120;
        this.tag(f, "INVINCIBLE", "#fff3a0");
      }
      f.action = null;
      this.startNext(f);
    }
  }

  private updateChannel(f: Fighter, a: ActiveSkill): void {
    const { min, max, release } = a.def.channel!;
    a.frame++;
    if (a.frame < max && !(a.releaseAsked && a.frame >= min)) return;
    const level = Math.max(0, Math.min(1, (a.frame - min) / (max - min)));
    const queue = f.queue;
    if (!this.startSkill(f, { skill: release, tag: 'none' }, 0, a.chain)) {
      f.action = null;
      return;
    }
    f.queue = queue;
    const next = f.action!;
    const [low, high] = next.def.beam!.damage;
    next.level = level;
    next.mods.damage *= a.mods.damage;
    next.mods.lifesteal = a.mods.lifesteal;
    next.plan = [{ at: 0, damage: low + (high - low) * level }];
  }

  /** What a support spell does on the frame its cast completes. */
  private castEffects(f: Fighter, d: SkillDef): void {
    if (d.storm) {
      const a = f.action!;
      f.storm = {
        x: a.areaX,
        y: f.y,
        def: d,
        age: 0,
        damage: d.damage * a.mods.damage,
        lifesteal: a.mods.lifesteal,
      };
    }
    if (d.decoy) {
      // One at a time: a new one replaces the old.
      this.decoys = this.decoys.filter((x) => x.owner !== f.id);
      const x = Math.max(WALL_L, Math.min(WALL_R, f.x + f.facing * 60));
      this.decoys.push({ owner: f.id, def: d, x, facing: f.facing, frames: d.decoy.frames, cooldown: d.decoy.interval });
    }
    if (!d.startsCharge && !d.barrier && !d.restoreMp && !d.decoy) return;
    if (d.startsCharge) {
      f.charge = 0;
      this.tag(f, "CHARGING", "#9ff4ff");
    }
    if (d.barrier) {
      // Recasting moves a standing barrier with its remaining HP. A broken one is cast anew at full HP.
      if (f.barrier) f.barrier.x = f.x;
      else f.barrier = { x: f.x, ...d.barrier };
      this.tag(f, "ENCHANTED BARRIER", "#9ff4ff");
    }
    if (d.restoreMp) {
      this.restoreMp(f, d.restoreMp);
      this.tag(f, `MP +${d.restoreMp}`, "#7de0ff");
    }
    this.events.push({
      type: "buff",
      x: f.x,
      y: f.y,
      src: this.source(f, d.id, false),
    });
  }

  /**
   * Every MP recovery except passive regeneration goes through here, once per event.
   * Inside the barrier, the MP actually gained (none when full) also repairs it.
   */
  private restoreMp(f: Fighter, amount: number): void {
    const before = f.mp;
    f.gainMp(amount);
    if (!f.barrier || !f.inBarrier) return;
    const full = SKILLS.enchanted_barrier.barrier!.hp;
    f.barrier.hp = Math.min(
      full,
      f.barrier.hp + (f.mp - before) * f.barrier.repairPerMp,
    );
  }

  /** Takes the barrier's share of a hit out of its HP and returns what still reaches the fighter. */
  private soak(target: Fighter, amount: number, ranged: boolean): number {
    const barrier = target.barrier;
    if (!barrier || !target.inBarrier || amount <= 0) return amount;
    const soaked = Math.min(
      barrier.hp,
      amount * (ranged ? barrier.rangedShare : barrier.meleeShare),
    );
    barrier.hp -= soaked;
    this.tag(target, "BARRIER", "#9ff4ff");
    if (barrier.hp <= 0) {
      target.barrier = null;
      this.tag(target, "BARRIER BROKEN", "#ff9a3c");
    }
    return amount - soaked;
  }

  private updateStorms(): void {
    for (const owner of this.fighters) {
      const s = owner.storm;
      if (!s) continue;
      const { duration, interval, radius, pull } = s.def.storm!;
      const target = this.fighters[1 - owner.id];
      if (owner.hp <= 0 || ++s.age > duration) {
        owner.storm = null;
        continue;
      }
      if (s.age % interval !== 0) continue;
      if (
        Math.abs(target.x - s.x) > radius ||
        Math.abs(target.y - s.y) >= REACH_Y
      )
        continue;
      const outcome = this.resolve(
        owner,
        target,
        {
          damage: s.damage,
          posture: s.def.posture,
          stun: 0,
          knockback: 0,
          pierce: false,
          armorBreak: 0,
          lifesteal: s.lifesteal,
          src: this.source(owner, s.def.id, false),
          field: true,
        },
        s.x,
      );
      // Guarding, super armor and standing in one's own barrier all hold against the pull.
      if (
        outcome === "hit" &&
        !target.blocking &&
        !target.superArmor &&
        !target.inBarrier
      ) {
        // vx decays by a fifth each frame, so it covers five times its starting value.
        target.vx = Math.max(-pull, Math.min(pull, s.x - target.x)) / 5;
      }
    }
  }

  private leapStrike(f: Fighter, foe: Fighter, a: ActiveSkill): void {
    const { reach, out, backFrom, backTo } = a.def.leapStrike!;
    const t = a.frame - a.def.startup;
    if (t < 0) return;
    if (t === 0) {
      f.facing = foe.x >= f.x ? 1 : -1;
      // The landing spot is the foe's position at take-off; walking away escapes it.
      const gap = Math.min(reach, Math.max(0, Math.abs(foe.x - f.x) - 46));
      a.dash = { from: f.x, to: Math.max(WALL_L, Math.min(WALL_R, f.x + f.facing * gap)) };
    }
    const { from, to } = a.dash!;
    if (t <= out) f.x = from + (to - from) * (t / out);
    else if (t >= backFrom && t <= backTo) f.x = to + (from - to) * ((t - backFrom) / (backTo - backFrom));
    f.vx = 0;
  }

  /** Assassin Stab: pass a foe who can't turn round, because they are busy or stunned. */
  private slip(f: Fighter, foe: Fighter, a: ActiveSkill): void {
    const { reach, from, to, past } = a.def.backstab!;
    if (a.frame === from) {
      const ahead = (foe.x - f.x) * f.facing;
      const open = foe.stun > 0 || (!!foe.action && foe.action.def.id !== KNIFE_FLURRY);
      // Aim for their back, whichever side that is. Already there means there's nothing to pass.
      const goal = foe.x - foe.facing * past;
      const behind = (f.x - foe.x) * foe.facing < 0;
      if (open && !behind && ahead > 0 && ahead <= reach && goal >= WALL_L && goal <= WALL_R) a.dash = { from: f.x, to: goal };
    }
    if (a.dash && a.frame >= from && a.frame <= to) {
      f.x = a.dash.from + (a.dash.to - a.dash.from) * ((a.frame - from) / (to - from));
      if (a.frame === to) f.facing = foe.x >= f.x ? 1 : -1;
    }
  }

  private spawnEcho(
    f: Fighter,
    delay: number,
    damage: number,
    range: number,
    lifesteal: number,
    skill?: string,
  ): void {
    this.echoes.push({
      owner: f.id,
      x: f.x,
      y: f.y,
      facing: f.facing,
      delay,
      damage,
      range,
      lifesteal,
      skill,
    });
  }

  /** The follow-up owed by an earlier Lunar Slash, once per skill. */
  private spawnMoon(f: Fighter, a: NonNullable<Fighter["action"]>): void {
    if (!a.moon) return;
    a.moon = false;
    const echo = SKILLS.lunar_slash.echo!;
    this.spawnEcho(
      f,
      echo.delay,
      echo.damage * a.mods.damage,
      echo.range,
      a.mods.lifesteal,
    );
  }

  /** Charges, Twin Storm and Quick Loader take effect on the cast's startup frame. */
  private buildCharge(f: Fighter, charge: NonNullable<Fighter["charging"]>): void {
    charge.frames++;
    const { levels, stops } = SKILLS[charge.id].charged!;
    // The Bow announces each level; the Bowgun shows its own.
    const level = levels.indexOf(charge.frames) + 1;
    if (!stops || !level) return;
    this.tag(f, level === levels.length ? "CROSS FIRE MAX" : `CROSS FIRE Lv${level}`, "#c8ffe0");
    this.events.push({ type: "level", x: f.x, y: f.y, level, src: this.source(f, charge.id, false) });
  }

  private bowgunCast(f: Fighter, d: SkillDef): void {
    if (d.charged) {
      f.charging = { id: d.id, frames: 0 };
      if (d.charged.stops) this.tag(f, "CROSS FIRE", "#c8ffe0");
    }
    if (d.releases) {
      const levels = SKILLS[d.releases.of].charged!.levels;
      f.released = f.charging ? levels.filter((at) => f.charging!.frames >= at).length : 0;
      f.charging = null;
    }
    if (d.overheat) {
      f.twin = !f.twin;
      if (!f.twin) f.heat = 0;
    }
    if (d.loads) {
      if (f.charging?.id !== d.loads) f.charging = { id: d.loads, frames: 0 };
      const next = SKILLS[d.loads].charged!.levels.find((at) => at > f.charging!.frames);
      if (next !== undefined) f.charging.frames = next;
    }
  }

  private placeTrap(p: Projectile): void {
    const trap = p.proj.trap;
    if (!trap) return;
    const facing = p.vx > 0 ? 1 : -1;
    this.echoes.push({
      owner: p.owner, x: p.x - facing * (trap.range / 2), y: FLOOR_Y, facing,
      delay: trap.delay, damage: trap.damage, range: trap.range, lifesteal: p.lifesteal, skill: p.def.id,
    });
  }

  private updateEchoes(): void {
    this.echoes = this.echoes.filter((e) => {
      if (--e.delay > 0) return true;
      const owner = this.fighters[e.owner];
      const target = this.fighters[1 - e.owner];
      if (owner.hp <= 0) return false;
      const src = this.source(owner, e.skill ?? "lunar_slash", false);
      this.events.push({
        type: "slash",
        x: e.x,
        y: e.y - 55,
        facing: e.facing,
        range: e.range,
        color: owner.def.color,
        src,
        hit: 1,
      });
      this.breakDecoys(e.owner, (x) => (x - e.x) * e.facing > -30 && (x - e.x) * e.facing <= e.range);
      const dx = (target.x - e.x) * e.facing;
      if (dx > -30 && dx <= e.range && Math.abs(target.y - e.y) < REACH_Y) {
        this.resolve(
          owner,
          target,
          {
            damage: e.damage,
            posture: 10,
            stun: 12,
            knockback: 6,
            pierce: false,
            armorBreak: 0,
            lifesteal: e.lifesteal,
            src,
          },
          e.x,
        );
      }
      return false;
    });
  }

  /** One auto attack: a single swing, or a flurry in Knife Combat. Out of reach, it whiffs. */
  private autoAttack(f: Fighter, foe: Fighter): void {
    const sub = SUBS[f.loadout.sub];
    if (f.autoCooldown > 0 || foe.hp <= 0) return;
    if (f.knife) {
      f.queue = [];
      this.startSkill(f, { skill: KNIFE_FLURRY, tag: "none" }, 0);
      // Cancelling doesn't shorten the wait for the next one.
      const { startup, active, recovery } = SKILLS[KNIFE_FLURRY];
      f.autoCooldown = Math.max(AUTO.cooldown, startup + active + recovery);
      return;
    }
    f.autoCooldown = AUTO.cooldown;
    if (f.twin) f.heat = Math.min(10, f.heat + 1);
    f.autoSwing =
      (sub.autoSwingFrames ?? AUTO_SWING_FRAMES) + (f.def.autoWindup ?? 0);
    if (f.def.autoWindup) f.autoWait = f.def.autoWindup;
    else this.autoStrike(f, foe);
  }

  private aim(shot: Projectile, foe: Fighter): void {
    const speed = shot.proj.speed;
    const facing = Math.sign(shot.vx) || 1;
    // Never aims behind the shooter.
    const dx = Math.max(10, (foe.x - shot.x) * facing);
    const dy = foe.y - 55 - shot.y;
    const length = Math.hypot(dx, dy);
    shot.vx = (facing * speed * dx) / length;
    shot.vy = (speed * dy) / length;
  }

  /** A Bow release is also fired by the decoy, if one is out. */
  private releaseLoad(f: Fighter, a: ActiveSkill): void {
    const decoy = this.decoys.find((x) => x.owner === f.id);
    if (!decoy) return;
    const foe = this.fighters[1 - f.id];
    const dir = foe.x >= decoy.x ? 1 : -1;
    const spec = decoy.def.decoy!;
    decoy.facing = dir;
    this.projectiles.push({
      x: decoy.x + dir * 40, from: decoy.x, y: FLOOR_Y - 60, vx: dir * a.def.projectile!.speed, owner: f.id,
      def: a.def, proj: a.def.projectile!, damage: spec.crossDamage * a.mods.damage, lifesteal: 0,
      sureHit: a.mods.sureHit, hit: false, smite: a.mods.smite,
    });
    this.events.push({ type: 'cast', x: decoy.x + dir * 46, y: FLOOR_Y - 60, dir, src: this.source(f, a.def.id, a.mods.smite) });
  }

  private spawnDrops(f: Fighter, foe: Fighter, a: ActiveSkill): void {
    const d = a.def;
    const spec = d.drops!;
    a.plan.forEach((hit, i) => this.drops.push({
      owner: f.id, def: d, x: spec.lock ? foe.x : a.areaX, delay: spec.delays[i], warn: spec.warn[i],
      lock: spec.lock?.[i] ?? Infinity, radius: spec.radius, damage: hit.damage * a.mods.damage,
      lifesteal: a.mods.lifesteal, sureHit: a.mods.sureHit, smite: a.mods.smite, more: i < a.plan.length - 1,
    }));
    this.events.push({ type: 'cast', x: f.x, y: f.y - 90, dir: f.facing, src: this.source(f, d.id, a.mods.smite) });
  }

  private updateDrops(): void {
    this.drops = this.drops.filter((drop) => {
      const owner = this.fighters[drop.owner];
      const target = this.fighters[1 - drop.owner];
      if (owner.hp <= 0) return false;
      if (drop.delay > drop.lock && drop.delay <= drop.warn) drop.x = target.x;
      if (--drop.delay > 0) return true;
      const src = this.source(owner, drop.def.id, drop.smite);
      this.events.push({ type: 'drop', x: drop.x, y: FLOOR_Y, src, radius: drop.radius });
      this.breakDecoys(drop.owner, (x) => Math.abs(x - drop.x) <= drop.radius);
      if (Math.abs(target.x - drop.x) <= drop.radius) {
        this.resolve(owner, target, {
          damage: this.marked(owner, target, drop.damage), posture: drop.def.posture, stun: drop.def.stun,
          knockback: drop.def.knockback, pierce: drop.sureHit, armorBreak: 0, lifesteal: drop.lifesteal, src,
          // Falls from above, so a parry or a raised shield in front doesn't stop it.
          fromAbove: true, breaksBlock: true, more: drop.more,
        }, drop.x);
      }
      return false;
    });
  }

  private marked(owner: Fighter, target: Fighter, damage: number): number {
    return owner.def.id === 'marksman' && target.marked > 0 ? damage * (1 + MARK_BONUS) : damage;
  }

  private updateDecoys(): void {
    this.decoys = this.decoys.filter((decoy) => {
      const owner = this.fighters[decoy.owner];
      const foe = this.fighters[1 - decoy.owner];
      const spec = decoy.def.decoy!;
      if (--decoy.frames <= 0 || owner.hp <= 0) {
        this.vanish(decoy);
        return false;
      }
      decoy.facing = foe.x >= decoy.x ? 1 : -1;
      if (--decoy.cooldown <= 0) {
        decoy.cooldown = spec.interval;
        const proj = SKILLS.bow_arrow.projectile!;
        this.projectiles.push({
          x: decoy.x + decoy.facing * 40, from: decoy.x, y: FLOOR_Y - 60, vx: decoy.facing * proj.speed, owner: decoy.owner,
          def: SKILLS.bow_arrow, proj, travel: 400, damage: spec.damage, lifesteal: 0, sureHit: false, hit: false,
          smite: false, light: true,
        });
      }
      return true;
    });
  }

  private vanish(decoy: Decoy): void {
    const owner = this.fighters[decoy.owner];
    this.events.push({ type: 'vanish', x: decoy.x, y: FLOOR_Y, src: this.source(owner, decoy.def.id, false) });
  }

  private decoyInReach(f: Fighter, range: number): boolean {
    return this.decoys.some((d) => d.owner !== f.id && (d.x - f.x) * f.facing > -30 && (d.x - f.x) * f.facing <= range
      && Math.abs(FLOOR_Y - f.y) < REACH_Y);
  }

  /** A melee swing breaks any enemy decoy it covers. `at` centers it elsewhere. */
  private strikeDecoy(f: Fighter, range: number, at?: number | 'around', radius = 0): void {
    this.breakDecoys(f.id, (x) => {
      const dx = (x - f.x) * f.facing;
      return typeof at === 'number' ? Math.abs(x - at) <= radius
        : Math.abs(FLOOR_Y - f.y) < REACH_Y && (at === 'around' ? Math.abs(x - f.x) <= range : dx > -30 && dx <= range);
    });
  }

  /** Removes decoys belonging to `attacker`'s opponent wherever `covers` their position. */
  private breakDecoys(attacker: 0 | 1, covers: (x: number) => boolean): void {
    this.decoys = this.decoys.filter((d) => {
      const hit = d.owner !== attacker && covers(d.x);
      if (hit) this.vanish(d);
      return !hit;
    });
  }

  /** The moment an auto attack connects or misses. */
  private autoStrike(f: Fighter, foe: Fighter): void {
    const sub = SUBS[f.loadout.sub];
    const src = this.source(f, null, false);
    if (f.def.autoShot) {
      const def = SKILLS[f.def.autoShot];
      const proj = def.projectile!;
      this.events.push({ type: 'cast', x: f.x + f.facing * 46, y: f.y - 60, dir: f.facing, src });
      this.projectiles.push({
        x: f.x + f.facing * 40, from: f.x, y: f.y - 60, vx: f.facing * proj.speed, owner: f.id, def, proj,
        travel: f.def.autoRange, damage: f.def.autoDamage * sub.autoDamageMultiplier * (f.aura.frames > 0 ? f.aura.damage : 1),
        lifesteal: 0, sureHit: false, hit: false, smite: false, auto: true,
      });
      return;
    }
    this.strikeDecoy(f, f.def.autoRange);
    this.events.push({
      type: "slash",
      x: f.x,
      y: f.y - 55,
      facing: f.facing,
      range: f.def.autoRange,
      color: 0xffffff,
      src,
      hit: 0,
    });
    if (!this.inReach(f, foe, f.def.autoRange)) return;
    if (f.release) {
      const damage = RELEASE.damage + RELEASE.damagePerStrain * f.release.strain;
      for (let i = 0; i < RELEASE.fists; i++)
        this.sendFist(f, 'barrage', i, 1 + i * RELEASE.spacing, RELEASE.flight, damage);
    }
    for (let i = 0; i < sub.autoHits; i++) {
      const outcome = this.resolve(f, foe, {
        damage:
          f.def.autoDamage *
          (f.twin ? 1 + 0.05 * f.heat : 1) *
          sub.autoDamageMultiplier *
          (f.aura.frames > 0 ? f.aura.damage : 1) *
          (f.asura ? ASURA.damage : 1),
        posture: 6,
        stun: 8,
        knockback: 2,
        pierce: false,
        armorBreak: 0,
        lifesteal: 0,
        light: true,
        src,
      });
      if (outcome !== "hit") break;
      // MP is restored once per swing, however many strikes it has.
      if (i === 0) {
        if (f.asura) this.sendFist(f, 'arm', 0, ASURA.armDelay, ASURA.armFlight, f.def.autoDamage * ASURA.armDamage);
        else this.recoverMp(f, AMPR[f.def.id] + f.buffs.mpOnHit + f.arcaneBonus);
        const wind = skillPool(f.loadout.cls, f.loadout.sub)
          .map((id) => SKILLS[id].wind)
          .find(Boolean);
        if (wind) f.wind = Math.min(wind.max, f.wind + 1);
      }
    }
  }

  private recoverMp(f: Fighter, amount: number): void {
    const gained = amount * (SUBS[f.loadout.sub].amprMultiplier ?? 1);
    this.restoreMp(f, gained);
  }

  /** A fresh direction press during a skill; `toward` is 1 for forward, -1 for back. */
  private readDirection(f: Fighter, a: ActiveSkill, toward: number): void {
    const { followUp, moveCancel, startup, active, rage } = a.def;
    // "Activates when it is full or when you move."
    if (rage && !a.released) {
      this.release(f, a);
      return;
    }
    if (
      followUp &&
      a.frame < startup + active &&
      toward === (followUp.press === "forward" ? 1 : -1)
    ) {
      a.next = followUp.skill;
    } else if (moveCancel && a.plan.length > 0 && a.hitsDone >= a.plan.length) {
      f.action = null;
      this.startNext(f);
    }
  }

  /** Starts and drives a skill's escape slide. It is a continuation of the skill, not a cancel. */
  private slide(f: Fighter, a: ActiveSkill, dir: number, tapped: number): void {
    const { from, to, travel, speed } = a.def.slide!;
    if (a.sliding) {
      // Fastest at the push-off, easing to nothing as the feet plant.
      f.x += a.sliding.dir * speed * Math.max(0, 1 - a.sliding.t / travel);
      a.sliding.t++;
      return;
    }
    // Only a press made during the skill counts: a key already held from a walk doesn't.
    if (tapped) a.slidePress = tapped;
    if (dir && dir === a.slidePress && a.frame >= from && a.frame <= to && a.hitsDone >= a.plan.length) {
      a.sliding = { dir, t: 0 };
    }
  }

  /** Lets a held charge go: the path is fixed now and does not home in afterwards. */
  private release(f: Fighter, a: ActiveSkill): void {
    const foe = this.fighters[1 - f.id];
    const [near, far] = a.def.rage!.dash;
    a.released = true;
    a.frame = a.def.startup;
    f.facing = foe.x >= f.x ? 1 : -1;
    const wanted = Math.max(0, Math.abs(foe.x - f.x) - 90);
    const reach = near + ((far - near) * a.rage) / 100;
    const to = Math.max(WALL_L, Math.min(WALL_R, f.x + f.facing * Math.min(wanted, reach)));
    a.dash = { from: f.x, to };
    this.tag(f, `RAGE ${Math.round(a.rage)}%`, '#ffb347');
    this.events.push({ type: 'cast', x: f.x, y: f.y - 60, dir: f.facing, src: this.source(f, a.def.id, a.mods.smite) });
  }

  private holdCharge(f: Fighter, a: ActiveSkill): void {
    const { frames } = a.def.rage!;
    a.held++;
    // The stance settles over the first frames and then stays put.
    a.frame = Math.min(a.held, a.def.startup - 1);
    const danger = this.warned(f);
    if (danger && a.rage < 100) {
      a.rage = 100;
      this.tag(f, 'DANGER: FULL RAGE', '#ff6a3c');
    }
    a.rage = Math.min(100, a.rage + 100 / frames);
    // Warned, a full charge waits for the player; the warning ending lets it go.
    if ((a.rage >= 100 && !danger) || a.held > 600) this.release(f, a);
  }

  private inReach(f: Fighter, foe: Fighter, range: number): boolean {
    const dx = (foe.x - f.x) * f.facing;
    return dx > -30 && dx <= range && Math.abs(foe.y - f.y) < REACH_Y;
  }

  /** Priority: i-frames > Deflect > Block > Auto-Guard > clean hit. */
  /** `origin` is set for hits that don't come from the attacker's body: projectiles and echoes. */
  private resolve(
    attacker: Fighter,
    target: Fighter,
    atk: Attack,
    origin?: number,
  ): Outcome {
    if (target.hp <= 0 || target.invulnerable) {
      if (target.invulnerable && origin === undefined)
        this.tag(target, "EVADE", "#cccccc");
      return "miss";
    }
    const sourceX = origin ?? attacker.x;
    const inFront = (sourceX - target.x) * target.facing >= 0;

    if (target.deflecting && inFront && !atk.fromAbove) {
      target.deflects++;
      this.tag(target, "DEFLECT!", "#ffffff");
      this.events.push({ type: "shake", power: 0.004 });
      this.events.push({
        type: "deflect",
        x: target.x,
        y: target.y - 60,
        src: this.source(target, target.action!.def.id, false),
      });
      const parry = target.action!;
      const { counter: followUp, counterDamage } = parry.def.deflect!;
      // Zantei nullifies a single hit.
      if (followUp) parry.parried = true;
      // An Invincible attacker is negated but cannot be countered.
      if (origin === undefined && !attacker.invulnerable && followUp) {
        attacker.interrupt();
        attacker.stun = 36;
        const queue = target.queue;
        this.startSkill(
          target,
          { skill: followUp, tag: "none" },
          0,
          parry.chain,
        );
        target.queue = queue;
      } else if (origin === undefined && !attacker.invulnerable) {
        const countered = this.damage(target, attacker, counterDamage);
        attacker.interrupt();
        attacker.stun = 36;
        attacker.vx = target.facing * 10;
        this.events.push({
          type: "hit",
          x: attacker.x,
          y: attacker.y - 55,
          amount: countered,
          heavy: true,
          target: attacker.id,
          dir: target.facing,
          src: this.source(target, target.action?.def.id ?? null, false),
        });
      }
      return "deflect";
    }

    const warded = target.inBarrier;
    const steady = warded && !!target.action;
    let incoming = atk.damage;
    if (warded && incoming > 0) {
      const barrier = target.barrier!;
      const soaked = Math.min(
        barrier.hp,
        incoming * (origin === undefined ? 0.5 : 1),
      );
      barrier.hp -= soaked;
      incoming -= soaked;
      if (barrier.hp <= 0) {
        target.barrier = null;
        this.tag(target, "BARRIER BROKEN", "#ff9a3c");
      }
      // Fully soaked: no damage, flinch or posture.
      if (incoming <= 0) {
        this.tag(target, "BARRIER", "#9ff4ff");
        this.events.push({
          type: "block",
          x: target.x,
          y: target.y - 58,
          target: target.id,
          dir: target.x >= sourceX ? 1 : -1,
        });
        return "hit";
      }
    }

    const block = target.defense.guard;
    if (target.blocking && block && inFront && !atk.breaksBlock) {
      const armor = target.armorBroken > 0 ? 0.5 : 1;
      this.heal(
        attacker,
        this.damage(
          attacker,
          target,
          atk.damage * (1 - block.reduction * armor),
        ) * atk.lifesteal,
      );
      if (atk.damage > 0) {
        const rules = DEFENSE.guard;
        const share = (100 * atk.damage) / target.def.hp;
        const cost =
          (rules.hitCost + rules.damageCost * share) *
          target.defense.guardCost *
          (atk.armorBreak ? rules.armorBreakCost : 1);
        target.guard = Math.max(0, target.guard - cost);
        target.guardDelay = rules.delayFrames;
        target.gainMp(block.mpRefund);
      }
      if (atk.armorBreak) this.breakArmor(target, atk.armorBreak);
      this.tag(target, "BLOCKED", "#8fc7ff");
      this.events.push({
        type: "block",
        x: target.x,
        y: target.y - 58,
        target: target.id,
        dir: target.x >= sourceX ? 1 : -1,
      });
      if (target.guard === 0) this.breakGuard(target, true);
      return "block";
    }

    const armor = target.superArmor;
    let damage =
      atk.damage * (1 - armor) * (target.action?.mods.tough ? 0.7 : 1);
    let guarded = false;
    const guard = target.def.autoGuard;
    if (
      guard &&
      !target.dummy &&
      !atk.pierce &&
      inFront &&
      !target.action &&
      target.stun === 0 &&
      target.armorBroken === 0
    ) {
      if (this.random() < guard.chance + target.defense.autoGuardChance) {
        damage *= 1 - guard.reduction;
        guarded = true;
        target.guardFlash = 12;
        this.tag(target, "GUARD", "#b8f5c8");
        this.events.push({
          type: "guard",
          x: target.x,
          y: target.y - 58,
          target: target.id,
        });
      }
    }
    // Asura takes a share off each hit, paid for in MP.
    if (target.asura && damage > 0 && target.mp >= ASURA.mpPerHit) {
      target.mp -= ASURA.mpPerHit;
      damage *= 1 - ASURA.reduction;
    }
    const ward = target.ward;
    if (ward && damage > 0) {
      damage *= 1 - ward.def.reduction;
      this.restoreMp(target, ward.def.mpPerHit);
      if (--ward.charges <= 0) target.ward = null;
      this.tag(target, "GLADIATE", "#ffd98a");
    }
    // The barrier is the last layer, on top of guard, armor and wards.
    const dealt = this.damage(
      attacker,
      target,
      this.soak(target, damage, origin !== undefined),
    );
    this.heal(attacker, dealt * atk.lifesteal);
    const heavy = dealt >= 90;
    const hit: GameEvent = {
      type: "hit",
      x: target.x,
      y: target.y - 55,
      amount: dealt,
      heavy,
      more: atk.more,
      src: atk.src,
      target: target.id,
      dir: target.x >= sourceX ? 1 : -1,
    };
    // Phantom hits show their contact but never stagger the drawing.
    if (atk.phantom) hit.resisted = true;
    this.events.push(hit);
    if (atk.armorBreak) this.breakArmor(target, atk.armorBreak);
    if (atk.dot && damage > 0) target.poison = { ...atk.dot };
    if (atk.damage > 0 && !atk.phantom) this.disturb(target);
    // Any clean hit breaks a charge; its MP is gone.
    if (target.action?.def.channel && dealt > 0 && !guarded) {
      target.action = null;
      target.queue = [];
      this.tag(target, 'CHARGE BROKEN', '#ff9a3c');
    }
    // Ghosts and phantom fists only hurt.
    if (atk.phantom) return "hit";
    // A 0% SAVE hit is pure chaining: no stun or posture.
    if (atk.damage <= 0) return "hit";
    // A field tick hurts but never takes control away, so its area can always be left.
    if (atk.field) {
      hit.resisted = true;
      return "hit";
    }
    target.posture += atk.posture * (guarded ? 0.5 : 1);
    const unstoppable = !!target.action?.def.unstoppable;
    if (!guarded && !armor && !steady && !unstoppable && !(atk.light && target.action)) {
      // While immune the hit still hurts, but takes no control away.
      if (target.charging && target.charging.frames < SKILLS[target.charging.id].charged!.levels[0]) target.charging = null;
      const down = atk.interrupt === "tumble";
      if (
        this.tryInterrupt(
          target,
          down ? "tumble" : atk.stun >= STUN_FROM ? "stun" : "flinch",
        )
      ) {
        target.interrupt();
        target.stun = Math.max(target.stun, down ? TUMBLE_FRAMES : atk.stun);
        if (down) this.events.push({ type: "knockdown", target: target.id });
        target.vx = (target.x >= sourceX ? 1 : -1) * atk.knockback;
      } else hit.resisted = true;
    }
    if (target.posture >= 100 && !unstoppable) {
      if (this.tryInterrupt(target, "tumble")) {
        target.posture = 0;
        target.interrupt();
        target.stun = TUMBLE_FRAMES;
        this.tag(target, "POSTURE BREAK", "#ffb347");
        this.breakEvent(target, "posture");
      } else {
        // Posture stays full, so the first hit after the immunity ends breaks it.
        target.posture = 100;
      }
    }
    return "hit";
  }

  /** What any landed hit breaks: a Cross Fire charge, and a Snipe's aim. */
  private disturb(f: Fighter): void {
    const charge = f.charging;
    if (charge && !charge.stopped && SKILLS[charge.id].charged!.stops) {
      if (chargeLevel(f)) charge.stopped = true;
      else f.charging = null;
      this.tag(f, f.charging ? "CHARGE STOPPED" : "CHARGE LOST", "#ff9a3c");
    }
    const a = f.action;
    if (a?.def.fragile && a.frame < a.def.startup) f.interrupt();
  }

  private resists(foe: Fighter, def: SkillDef): boolean {
    return (
      def.damage > 0 &&
      foe.immune[def.interrupt ?? (def.stun >= STUN_FROM ? "stun" : "flinch")] >
        0
    );
  }

  private tryInterrupt(f: Fighter, kind: Interrupt): boolean {
    if (f.immune[kind] > 0) return false;
    f.immune[kind] = IMMUNITY[kind];
    return true;
  }

  private breakArmor(f: Fighter, frames: number): void {
    if (f.armorBroken === 0) {
      this.tag(f, "ARMOR BREAK", "#ff7b54");
      this.breakEvent(f, "armor");
    }
    f.armorBroken = frames;
  }

  private source(f: Fighter, skill: string | null, smite: boolean): FxSource {
    return { id: f.id, cls: f.def.id, skill, smite };
  }

  private breakEvent(f: Fighter, kind: "shield" | "armor" | "posture"): void {
    this.events.push({
      type: "break",
      x: f.x,
      y: f.y - 70,
      kind,
      target: f.id,
    });
  }

  /**
   * The only way a fighter pays HP, and so the only source of souls: each payment is
   * counted once, and nothing that reacts to souls can pay HP again.
   */
  private payHp(f: Fighter, amount: number, floor = 1): void {
    const paid = Math.max(0, Math.min(amount, f.hp - floor));
    if (paid <= 0) return;
    f.hp -= paid;
    if (!usesSouls(f) || f.souls >= SOULS.max) return;
    const unit = f.def.hp * SOULS.hpPerSoul;
    f.soulHp += paid;
    // The 0.001 absorbs rounding in "exactly one share" payments.
    const whole = Math.floor(f.soulHp / unit + 0.001);
    if (!whole) return;
    const gained = Math.min(whole, SOULS.maxPerPayment, SOULS.max - f.souls);
    f.soulHp = whole > gained ? 0 : Math.max(0, f.soulHp - whole * unit);
    f.souls += gained;
    if (f.souls === SOULS.max) this.tag(f, 'SOULS FULL', '#d9b3ff');
  }

  private toggleNightmare(f: Fighter, d: SkillDef): void {
    if (f.nightmare.frames > 0) return this.endNightmare(f, 'NIGHTMARE ENDS');
    f.nightmare.frames = SOULS.nightmare.frames;
    this.events.push({ type: 'buff', x: f.x, y: f.y, src: this.source(f, d.id, false) });
    this.tag(f, d.name.toUpperCase(), '#c59bff');
  }

  private endNightmare(f: Fighter, label: string): void {
    f.nightmare = { frames: 0, cooldown: SOULS.nightmare.cooldown };
    this.tag(f, label, '#c59bff');
  }

  private tickNightmare(f: Fighter): void {
    if (f.nightmare.cooldown > 0) f.nightmare.cooldown--;
    if (f.nightmare.frames <= 0 || f.hp <= 0) return;
    const { frames, interval, drain, floor } = SOULS.nightmare;
    f.nightmare.frames--;
    const elapsed = frames - f.nightmare.frames;
    // It never kills: the drain stops at the floor and the effect goes out.
    if (elapsed % interval === 0) this.payHp(f, f.def.hp * drain, f.def.hp * floor);
    if (f.nightmare.frames === 0 || f.hp <= f.def.hp * floor) this.endNightmare(f, 'NIGHTMARE ENDS');
  }

  /** Souls leave when the ring does: a cast broken during the windup keeps them. */
  private releaseSouls(f: Fighter, a: NonNullable<Fighter['action']>): void {
    a.souls = f.souls;
    a.origin = { x: f.x, y: f.y };
    f.souls = 0;
    f.soulHp = 0;
    a.plan = a.plan.map((hit, i) => (i === 0 ? hit : { ...hit, damage: hit.damage + a.def.soulHunter!.perSoul * a.souls! }));
    this.tag(f, `SOUL HUNTER x${a.souls}`, '#d9b3ff');
  }

  private heal(f: Fighter, amount: number): void {
    if (amount > 0 && f.hp > 0) f.hp = Math.min(f.def.hp, f.hp + amount);
  }

  private damage(source: Fighter, target: Fighter, amount: number): number {
    const endless = !!target.dummy?.infiniteHealth;
    const dealt = endless
      ? Math.round(amount)
      : Math.min(target.hp, Math.round(amount));
    if (!endless) target.hp -= dealt;
    source.damageDealt += dealt;
    return dealt;
  }

  private updateProjectiles(): void {
    this.projectiles = this.projectiles.filter((p) => {
      const before = p.from ?? p.x;
      p.x += p.vx;
      p.y += p.vy ?? 0;
      if (p.from !== undefined) p.from = p.x;
      if (p.travel !== undefined) p.travel -= Math.abs(p.vx);
      if (
        p.x < 0 ||
        p.x > WALL_R + 60 ||
        p.y > FLOOR_Y ||
        (p.travel !== undefined && p.travel < 0)
      ) {
        this.placeTrap(p);
        return false;
      }
      const owner = this.fighters[p.owner];
      const target = this.fighters[1 - p.owner];
      // Swept shots cover everything since the last step.
      const [low, high] = [Math.min(before, p.x), Math.max(before, p.x)];
      const covers = (x: number) => (p.proj.swept ? x >= low - 30 && x <= high + 30 : Math.abs(p.x - x) <= 30);
      const decoy = this.decoys.find((d) => d.owner !== p.owner && covers(d.x) && Math.abs(p.y - (FLOOR_Y - 55)) <= 60);
      if (decoy) {
        this.vanish(decoy);
        this.decoys = this.decoys.filter((d) => d !== decoy);
        if (!p.proj.pierce) return false;
      }
      if (
        p.hit ||
        !covers(target.x) ||
        Math.abs(p.y - (target.y - 55)) > 60
      )
        return true;
      const outcome = this.resolve(
        owner,
        target,
        {
          damage: this.marked(owner, target, p.damage),
          posture: p.def.posture,
          stun: p.def.stun,
          knockback: p.def.knockback,
          light: p.auto || p.light,
          pierce: p.proj.pierce || p.sureHit,
          armorBreak: p.def.armorBreak ?? 0,
          lifesteal: p.lifesteal,
          dot: p.def.dot,
          more: p.more,
          src: this.source(owner, p.auto ? null : p.def.id, p.smite),
        },
        p.x - p.vx * 3,
      );
      if (outcome === "hit" && p.auto)
        this.recoverMp(owner, AMPR[owner.def.id] + owner.buffs.mpOnHit + owner.arcaneBonus);
      if (outcome === "hit" && p.def.marks) {
        target.marked = p.def.marks;
        this.tag(target, "MARKED", "#d8ff6a");
      }
      if (outcome === "miss") return true;
      if (outcome === "hit" && this.fighters[p.owner].def.pursuit)
        this.fighters[p.owner].pursuit = PURSUIT.window;
      if (outcome === "deflect") {
        p.owner = target.id;
        p.vx = -p.vx;
        if (p.vy) p.vy = -p.vy;
        p.auto = false;
        return true;
      }
      p.hit = true;
      // The trap goes down whether the shot lands or flies its full distance.
      this.placeTrap(p);
      return p.proj.pierce && outcome === "hit";
    });
  }

  private checkEnd(): void {
    // Practice never ends. The clock still cycles, as it decides who acts first.
    if (!this.rules.competitive) {
      if (this.timeLeft <= 0) this.timeLeft = ROUND_FRAMES;
      return;
    }
    const [a, b] = this.fighters;
    if (a.hp > 0 && b.hp > 0 && this.timeLeft > 0) return;
    const ra = a.hp / a.def.hp;
    const rb = b.hp / b.def.hp;
    this.winner = ra === rb ? "draw" : ra > rb ? 0 : 1;
    this.fists = [];
    for (const f of this.fighters) f.ghost = null;
  }

  private tag(f: Fighter, text: string, color: string, amount?: number): void {
    this.events.push({
      type: "tag",
      x: f.x,
      y: f.y - 130,
      text,
      color,
      amount,
    });
  }
}
