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

const DODGE_FRAMES = 22;
/** Swift can't speed up dashes, blinks, parries or a charge. */
const canSwift = (d: SkillDef): boolean =>
  !d.dashThrough && d.teleportAt === undefined && !d.deflect && !d.startsCharge;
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
  breaksBlock?: boolean;
  /** Knocks down instead of flinching. */
  interrupt?: "tumble";
  /** A tick of a ground field: no interruption and no hitstop. */
  field?: boolean;
  src: FxSource;
}

type Outcome = "miss" | "deflect" | "block" | "hit";

export class Match {
  readonly fighters: [Fighter, Fighter];
  projectiles: Projectile[] = [];
  echoes: Echo[] = [];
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
    this.updateStorms();
    this.timeLeft--;
    this.checkEnd();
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
    if (f.charging) f.charging.frames++;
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
    if (tapped && f.action) this.readDirection(f, f.action, tapped * f.facing);
    if (f.action?.def.slide) this.slide(f, f.action, dir, tapped);

    let move = 0;
    const a = f.action;
    const sheathing =
      !!a?.def.moveInRecovery && a.frame >= a.def.startup + a.def.active;
    if ((!a || sheathing) && f.stun === 0 && f.dodge === 0) {
      move = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      const factor = f.blocking
        ? f.defense.guard!.moveMultiplier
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
      this.inReach(f, foe, f.def.autoRange)
    ) {
      this.autoAttack(f, foe);
    }
  }

  private tickTimers(f: Fighter): void {
    if (f.stun > 0) f.stun--;
    if (f.grace > 0) f.grace--;
    if (f.spirit > 0) f.spirit--;
    for (const kind of Object.keys(f.immune) as Interrupt[])
      if (f.immune[kind] > 0) f.immune[kind]--;
    if (f.armorBroken > 0) f.armorBroken--;
    if (f.dodge > 0) f.dodge--;
    if (f.dodgeCooldown > 0) f.dodgeCooldown--;
    if (f.autoCooldown > 0) f.autoCooldown--;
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
      // A dodge is the one thing that cuts a Knife Combat flurry short.
      const cancellable = !f.action || f.action.def.id === KNIFE_FLURRY;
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
        f.action = null;
        f.dodge = DODGE_FRAMES;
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
    if (f.action || f.dodge > 0 || f.blocking) return;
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
    // Magic Cannon fires only once something is stored; before that it starts storing.
    const def =
      SKILLS[
        slot.skill === "magic_cannon" && f.charge === null
          ? "cannon_charge"
          : f.charging?.id === slot.skill
            ? SKILLS[slot.skill].charged!.release
            : slot.skill
      ];
    const tag = TAGS[index === 0 ? "none" : slot.tag];
    // Mind's Eye gives up the combo rather than waste a skill on an immune foe.
    if (tag.id === "mindseye" && this.resists(foe, def)) {
      this.tag(f, "RESISTED", "#c9a2ff");
      return false;
    }
    if (f.cooldowns[def.id] > 0) {
      this.tag(f, "RECHARGING", "#8899aa");
      return false;
    }
    const cancelling = !!def.nightmare && f.nightmare.frames > 0;
    if (def.nightmare && !cancelling) {
      const reason = f.nightmare.cooldown > 0 ? 'RECHARGING' : f.hp <= f.def.hp * SOULS.nightmare.floor ? 'HP TOO LOW' : '';
      if (reason) {
        this.tag(f, reason, '#8899aa');
        return false;
      }
    }
    const recast = def.id === "tenryu" && f.ransei.frames > 0;
    const full =
      cancelling || (def.freeRepeat && f.freeRepeat === def.id) ? 0 : recast ? 10 : def.mp;
    const discounted = f.halfMp && full > 0 && !def.halvesNextMp;
    const base = discounted ? Math.round(full / 2) : full;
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
    const plan = this.plan(f, def);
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
    const areaX = Math.max(WALL_L, Math.min(WALL_R, f.x + f.facing * ahead));
    if (def.cooldown) f.cooldowns[def.id] = def.cooldown;
    f.action = {
      def,
      mods,
      plan,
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
    let damage = def.damage;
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
    const plan: { at: number; damage: number; finisher?: boolean }[] = Array.from({ length: def.hits }, (_, i) => ({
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
        const goal = found ? stop : f.x + f.facing * dash.miss;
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
    if (d.lunge?.at === a.frame) f.vx = f.facing * d.lunge.speed;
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
      if (d.projectile) {
        if (
          a.shotsFired < d.projectile.count + (d.releases?.addsShots ? f.released : 0) &&
          t >= a.shotsFired * d.projectile.spacing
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
          this.projectiles.push({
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
              (d.damage + (d.releases?.perLevel ?? 0) * f.released + a.wind * (d.wind?.damagePerStack ?? 0)) *
              a.mods.damage * (1 + 0.03 * f.heat),
            lifesteal: a.mods.lifesteal,
            sureHit: a.mods.sureHit || spent > 0,
            hit: false,
            smite: a.mods.smite,
          });
        }
      } else if (a.hitsDone < a.plan.length && t >= a.plan[a.hitsDone].at) {
        const bonus = foe.armorBroken > 0 ? (d.breakBonus ?? 0) : 0;
        const venom = foe.poison ? d.consumesPoison : undefined;
        const damage =
          (a.plan[a.hitsDone].damage + bonus + (venom?.bonus ?? 0)) *
          (d.vsStunned && foe.stun > 0 ? d.vsStunned : 1);
        const finisher = !!a.plan[a.hitsDone].finisher;
        a.hitsDone++;
        // The charge is kept if the cast is broken before the beam leaves.
        if (d.id === "magic_cannon") f.charge = null;
        if (d.halvesNextMp) f.halfMp = true;
        const src = this.source(f, d.id, a.mods.smite);
        this.events.push({
          type: "slash",
          x: f.x,
          y: f.y - 55,
          facing: f.facing,
          range: d.range,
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
            : this.inReach(f, foe, flurry ? f.def.autoRange : d.range);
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
              src,
              // Like other auto attacks, a flurry never interrupts a skill.
              light: flurry,
              interrupt: d.interrupt,
            },
            d.area ? a.areaX : undefined,
          );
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
          if (outcome === "hit" && d.empowers)
            f.empower = { frames: 480, bonus: d.empowers };
          if (outcome === "block") a.blocked = true;
          if (outcome === "deflect") return;
        }
        if (d.echo) {
          this.spawnEcho(
            f,
            d.echo.delay,
            d.echo.damage * a.mods.damage,
            d.echo.range,
            a.mods.lifesteal,
          );
          f.moonFrames = d.echo.chargeFrames ?? 0;
        }
        this.spawnMoon(f, a);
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
    if (!d.startsCharge && !d.barrier && !d.restoreMp) return;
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

  private spawnEcho(
    f: Fighter,
    delay: number,
    damage: number,
    range: number,
    lifesteal: number,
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
  private bowgunCast(f: Fighter, d: SkillDef): void {
    if (d.charged) f.charging = { id: d.id, frames: 0 };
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

  /** The moment an auto attack connects or misses. */
  private autoStrike(f: Fighter, foe: Fighter): void {
    const sub = SUBS[f.loadout.sub];
    const src = this.source(f, null, false);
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
    for (let i = 0; i < sub.autoHits; i++) {
      const outcome = this.resolve(f, foe, {
        damage:
          f.def.autoDamage *
          (f.twin ? 1 + 0.05 * f.heat : 1) *
          sub.autoDamageMultiplier *
          (f.aura.frames > 0 ? f.aura.damage : 1),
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
        this.recoverMp(f, AMPR[f.def.id] + f.buffs.mpOnHit + f.arcaneBonus);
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
    const { followUp, moveCancel, startup, active } = a.def;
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

    if (target.deflecting && inFront) {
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
      src: atk.src,
      target: target.id,
      dir: target.x >= sourceX ? 1 : -1,
    };
    this.events.push(hit);
    if (atk.armorBreak) this.breakArmor(target, atk.armorBreak);
    if (atk.dot && damage > 0) target.poison = { ...atk.dot };
    // A 0% SAVE hit is pure chaining: no stun or posture.
    if (atk.damage <= 0) return "hit";
    // A field tick hurts but never takes control away, so its area can always be left.
    if (atk.field) {
      hit.resisted = true;
      return "hit";
    }
    target.posture += atk.posture * (guarded ? 0.5 : 1);
    if (!guarded && !armor && !steady && !(atk.light && target.action)) {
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
    if (target.posture >= 100) {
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
      p.x += p.vx;
      if (p.travel !== undefined) p.travel -= Math.abs(p.vx);
      if (
        p.x < 0 ||
        p.x > WALL_R + 60 ||
        (p.travel !== undefined && p.travel < 0)
      ) {
        this.placeTrap(p);
        return false;
      }
      const target = this.fighters[1 - p.owner];
      if (
        p.hit ||
        Math.abs(p.x - target.x) > 30 ||
        Math.abs(p.y - (target.y - 55)) > 60
      )
        return true;
      const outcome = this.resolve(
        this.fighters[p.owner],
        target,
        {
          damage: p.damage,
          posture: p.def.posture,
          stun: p.def.stun,
          knockback: p.def.knockback,
          pierce: p.proj.pierce || p.sureHit,
          armorBreak: p.def.armorBreak ?? 0,
          lifesteal: p.lifesteal,
          dot: p.def.dot,
          src: this.source(this.fighters[p.owner], p.def.id, p.smite),
        },
        p.x - p.vx * 3,
      );
      if (outcome === "miss") return true;
      if (outcome === "deflect") {
        p.owner = target.id;
        p.vx = -p.vx;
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
