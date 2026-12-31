import { FLOOR_Y } from '../config';
import { CLASSES } from '../data/classes';
import { DEFENSE, defenseStats } from '../data/defense';
import { SUBS } from '../data/subweapons';
import type { Action, DummyConfig, Interrupt, ClassDef, Combo, ComboSlot, DefenseStats, Loadout, SkillDef, WardDef } from './types';
import type { ComboRun } from './combo';

/** What the combo's tags do to one skill. */
export interface Mods {
  damage: number;
  lifesteal: number;
  /** A Smite-boosted skill, for heavier effects. */
  smite: boolean;
  swift: boolean;
  /** Mind's Eye: Auto-Guard can't reduce it. */
  sureHit: boolean;
  tough: boolean;
  /** Invincibility granted once the skill completes. */
  graceAfter: boolean;
}

export interface ChainStep {
  /** The slots being played. */
  combo: Combo;
  step: number;
  run: ComboRun;
}

export interface ActiveSkill {
  def: SkillDef;
  mods: Mods;
  /** Fraction of an extra frame owed by Swift. */
  swiftDebt: number;
  frame: number;
  hitsDone: number;
  /** Every melee hit of this use: frame after startup and damage. */
  plan: { at: number; damage: number; finisher?: boolean }[];
  /** The one-hit parry has been used. */
  parried: boolean;
  /** Divine Slash has been requested during Shadowless. */
  follow: boolean;
  /** A follow-up skill the player has asked for. */
  next: string | null;
  /** Distance to the foe when the skill began. */
  castGap: number;
  shotsFired: number;
  /** Start and end of a dash-through, fixed when it begins. */
  dash?: { from: number; to: number };
  connected: boolean;
  blocked: boolean;
  /** Which combo slot is playing, for the HUD. Null for single skills. */
  chain: ChainStep | null;
  /** Wind stacks spent on this cast. */
  wind: number;
  /** Magic Cannon charge (%) behind this shot. */
  charge: number;
  /** A held charge: the release has been asked for. */
  releaseAsked?: boolean;
  /** How charged a beam was, 0..1. */
  level?: number;
  /** Frames the action still waits before starting (Fear). */
  delay?: number;
  /** This cast gets no invulnerability (another art granted it too recently). */
  noInvuln?: boolean;
  /** Where an area spell was placed. */
  areaX: number;
  /** A Lunar Slash charge still owes this skill an echo. */
  moon: boolean;
  /** A direction pressed during a skill that can slide: 1 right, -1 left. */
  slidePress?: number;
  /** The slide under way: its direction and ticks elapsed. */
  sliding?: { dir: number; t: number };
  /** Soul Hunter: enough souls were held at the cast to earn its evasion window. */
  evade?: boolean;
  /** Soul Hunter: souls spent on release. */
  souls?: number;
  /** Soul Hunter: where the slash was released. It expands from here and never moves. */
  origin?: { x: number; y: number };
  /** Draconic Charge: rage 0-100 while held, and whether it has been released. */
  rage: number;
  held: number;
  released: boolean;
  /** Where the user stood when the skill began. */
  originX: number;
  /** Extra damage per hit, fixed by the first. Null until then. */
  ailment: number | null;
  /** This cast is being paid for the foe's mark. */
  paidByMark: boolean;
  /** A back stab landed from behind. */
  behind: boolean;
}

/** Chronos Drive's repeating wound, carried by the victim. */
export interface Mark {
  owner: 0 | 1;
  frames: number;
  interval: number;
  damage: number;
  mp: number;
  /** An Infinite Dimension cast has already been paid for this mark. */
  spent: boolean;
}

export class Fighter {
  readonly def: ClassDef;
  x: number;
  y = FLOOR_Y;
  vy = 0;
  vx = 0;
  facing: 1 | -1;
  hp: number;
  mp: number;
  /** Guard gauge, 0..DEFENSE.guard.max. */
  guard: number = DEFENSE.guard.max;
  /** Set by a break; Block is refused until the gauge recovers. */
  guardLocked = false;
  /** Frames before the gauge starts to refill. */
  guardDelay = 0;
  /** Dodges stored, and progress toward the next in frames. */
  evasion: number;
  evasionProgress = 0;
  /** Totals from class, sub-weapon and equipment, fixed for the match. */
  readonly defense: DefenseStats;
  posture = 0;
  stun = 0;
  /** Frames of immunity left to each kind of interruption. */
  immune: Record<Interrupt, number> = { flinch: 0, tumble: 0, stun: 0 };
  armorBroken = 0;
  dodge = 0;
  dodgeCooldown = 0;
  autoCooldown = 0;
  autoSwing = 0;
  /** Frames until a wound-up auto attack lands. */
  autoWait = 0;
  guardFlash = 0;
  blocking = false;
  chainOn = true;
  /** Swing when idle and in range. The player chooses; the AI keeps it on. */
  autoOn = true;
  /** Knife Combat: auto attacks are flurries until another skill is used. */
  knife = false;
  /** Extra MP per landed auto attack after Arcane Strike, until another skill is used. */
  arcaneBonus = 0;
  action: ActiveSkill | null = null;
  queue: { slot: ComboSlot; index: number; combo: Combo }[] = [];
  /** Tag state of the combo being played. */
  run: ComboRun | null = null;
  /** Frames of invincibility left from an Invincible tag. */
  grace = 0;
  /** Frames left of Bloodsucker's Spirit. */
  spirit = 0;
  buffer: { action: Exclude<Action, 'toggleChain' | 'toggleAuto'>; ttl: number } | null = null;
  buffs: { speed: number; speedFrames: number; mpOnHit: number; mpFrames: number } = {
    speed: 1, speedFrames: 0, mpOnHit: 0, mpFrames: 0,
  };
  poison: { frames: number; interval: number; damage: number } | null = null;
  damageDealt = 0;
  deflects = 0;
  /** Set on a training dummy. */
  dummy: DummyConfig | null = null;
  stacks = 0;
  /** Soul Hunter gauge, and the paid HP not yet worth a whole soul. */
  souls = 0;
  soulHp = 0;
  nightmare = { frames: 0, cooldown: 0 };
  /** Frames left before each skill with a cooldown can be used again. */
  cooldowns: Record<string, number> = {};
  /** Stored Magic Cannon charge, 0-200%. Null when not charging. */
  charge: number | null = null;
  barrier: (NonNullable<SkillDef['barrier']> & { x: number }) | null = null;
  /** Magic: Storm's field. It outlives the cast; one per caster, so control never stacks. */
  storm: { x: number; y: number; def: SkillDef; age: number; damage: number; lifesteal: number } | null = null;
  /** Magic: Impact's discount on the next skill. */
  halfMp = false;
  wind = 0;
  moonFrames = 0;
  /** Frames left of Retrograde Shot's mark. */
  marked = 0;
  mark: Mark | null = null;
  /** Time left on the bonus a Backstep earned. */
  backstepFrames = 0;
  /** Time left in which a `repeatBoost` skill is boosted. */
  boost: { skill: string; frames: number } | null = null;
  ward: { charges: number; frames: number; def: WardDef } | null = null;
  /** Skill whose next cast is free. */
  freeRepeat: string | null = null;
  /** Direction held last tick, to tell a fresh press from a hold. */
  held = 0;
  /** Saber Aura. */
  aura = { frames: 0, damage: 1, drain: 0 };
  /** Bowgun: the skill being charged, the level last released, and Twin Storm's heat. */
  charging: { id: string; frames: number; stopped?: boolean } | null = null;
  released = 0;
  twin = false;
  heat = 0;
  /** Shining Cross's healing. */
  regen = { frames: 0, perSecond: 0 };
  /** Storm Reaper's bonus for the next melee skill. */
  empower = { frames: 0, bonus: 0 };
  /** Knuckles: frames left to press forward for Pursuit Step. */
  pursuit = 0;
  /** Asura Aura while it is on. */
  asura: { frames: number; strain: number } | null = null;
  /** The state after Asura ends: auto attacks bring barrages. */
  release: { frames: number; strain: number } | null = null;
  /** Abstract Step's ghost, finishing the string where the body left it. */
  ghost: { x: number; y: number; vx: number; facing: 1 | -1; action: ActiveSkill } | null = null;
  /** Just stepped out with Abstract Step: a skill can be cast at once, ending the hop. */
  quick = false;
  /** Frames before another art may grant invulnerability. */
  iframeLock = 0;
  /** Chariot's Fear: the next attack starts late. */
  fear = { frames: 0, immune: 0 };
  /** Tenryu Ransei's buff. */
  ransei = { frames: 0, stacks: 0 };

  constructor(
    readonly id: 0 | 1,
    readonly loadout: Loadout,
  ) {
    this.def = CLASSES[loadout.cls];
    this.defense = defenseStats(this.def, SUBS[loadout.sub], loadout.equipment);
    this.evasion = this.defense.evasionCharges;
    this.x = id === 0 ? 280 : 744;
    this.facing = id === 0 ? 1 : -1;
    this.hp = this.def.hp;
    this.mp = this.def.mp;
  }

  /** Dodge would leave a ghost right now. */
  get canAbstract(): boolean {
    const a = this.action;
    return !!a?.def.abstract && a.connected && a.hitsDone < a.plan.length
      && this.iframeLock === 0 && !(this.cooldowns.abstract_step > 0) && this.evasion > 0;
  }
  get grounded(): boolean {
    return this.y >= FLOOR_Y;
  }
  get invulnerable(): boolean {
    const dodging = this.dodge > 5 && this.dodge <= 19;
    const a = this.action;
    const skill = a?.def.invulnerableFrom !== undefined && !a.sliding && !a.noInvuln && (!a.def.soulHunter || !!a.evade) && a.frame >= a.def.invulnerableFrom
      && a.frame < (a.def.invulnerableUntil ?? Infinity);
    return dodging || skill || this.grace > 0;
  }
  get moveSpeed(): number {
    return this.def.speed * this.def.motionSpeedMultiplier * (this.loadout.equipment ?? []).reduce((m, e) => m * e.motionSpeedMultiplier, 1) * this.buffs.speed;
  }
  get deflecting(): boolean {
    const a = this.action;
    return !!a?.def.deflect && !a.parried && a.frame >= a.def.deflect.from && a.frame < a.def.deflect.to;
  }
  /** Damage resisted while a super-armored skill is still attacking. */
  get superArmor(): number {
    const a = this.action;
    return a?.def.superArmor && a.frame < a.def.startup + a.def.active ? a.def.superArmor : 0;
  }
  get inBarrier(): boolean {
    return !!this.barrier && Math.abs(this.x - this.barrier.x) <= this.barrier.radius;
  }
  gainMp(amount: number): void {
    this.mp = Math.min(this.def.mp, this.mp + amount);
  }
  interrupt(): void {
    if (this.autoWait > 0) this.autoWait = this.autoSwing = 0;
    this.action = null;
    this.queue = [];
    this.blocking = false;
  }
}
