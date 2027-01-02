export type ClassId = 'katana' | 'sword' | 'twohand' | 'halberd' | 'mage' | 'marksman' | 'bowgun' | 'knuckle';
export type SubId = 'knuckles' | 'arrows' | 'dualsword' | 'daggers' | 'shield' | 'none';
export type TagId =
  | 'none' | 'consecutive' | 'save' | 'smite' | 'swift' | 'mindseye' | 'tenacity' | 'invincible' | 'tough' | 'bloodsucker';
/** What the AI keeps a combo for. */
export type ComboRole = 'damage' | 'gapClose' | 'punish' | 'resource' | 'defense';
/** A press of hotbar slot 0-9. */
export type SlotAction = `slot${number}`;
export type Action = 'jump' | 'sub' | 'skill' | 'special' | 'dodge' | 'toggleChain' | 'toggleAuto' | 'auto' | SlotAction;

/** Active Block, paid for from a 0-100 gauge. */
export interface GuardDef {
  /** Fraction of damage negated, 0..1. */
  reduction: number;
  /** Gauge points refilled per second. */
  rechargePerSecond: number;
  mpRefund: number;
  /** Multiplier on movement while blocking (0 = rooted). */
  moveMultiplier: number;
}
/** What equipment or a sub-weapon changes. All optional; several sources add up. */
export interface DefenseModifiers {
  evasionCharges?: number;
  /** +0.25 refills 25% faster. */
  evasionRecharge?: number;
  /** Added to the fraction of damage Block negates. */
  guardReduction?: number;
  /** +0.25 refills 25% faster. */
  guardRecharge?: number;
  /** -0.1 makes each blocked hit and each second of holding 10% cheaper. */
  guardCost?: number;
  autoGuardChance?: number;
  /** Lets a class without Block use it. */
  grantsGuard?: GuardDef;
}
/** A fighter's totals, from data/defense.ts. */
export interface DefenseStats {
  evasionCharges: number;
  evasionRecharge: number;
  guard: GuardDef | null;
  guardCost: number;
  autoGuardChance: number;
}
export interface Equipment {
  id: string;
  name: string;
  motionSpeedMultiplier: number;
  defense: DefenseModifiers;
}
export interface AutoGuardDef {
  chance: number;
  reduction: number;
}
export interface ClassDef {
  id: ClassId;
  name: string;
  blurb: string;
  color: number;
  hp: number;
  /** Cells the HP bar is divided into. Display only: damage is continuous. */
  hpSegments: number;
  mp: number;
  speed: number;
  motionSpeedMultiplier: number;
  dodgeExempt: boolean;
  autoGuard: AutoGuardDef | null;
  /** Block, for classes that have it without equipment. */
  guard: GuardDef | null;
  /** Dodges stored before sub-weapon and equipment bonuses. */
  evasionCharges: number;
  autoDamage: number;
  autoRange: number;
  /** Frames between an auto attack starting and landing. Unset lands at once. */
  autoWindup?: number;
  /** The auto attack shoots this skill's projectile instead of swinging; `autoRange` is how far it flies. */
  autoShot?: string;
  skillU: string;
  skillI: string;
  /** Forward after a skill hit casts this dash. */
  pursuit?: string;
  /** Skills left off the default hotbar when there are more than it holds. */
  benched?: string[];
  /** Class skills beyond U and I. They sit between the two on the hotbar. */
  extraSkills?: string[];
  /** Skills to put on the default hotbar ahead of the rest, when there are more than fit. */
  hotbarFirst?: string[];
  /** Class skills that need a particular sub-weapon. */
  subSkills?: Partial<Record<SubId, string[]>>;
}
export interface SubDef {
  defense?: DefenseModifiers;
  id: SubId;
  name: string;
  blurb: string;
  /** The sub-weapon's main skill, if any. */
  skill: string | null;
  /** More skills the sub-weapon grants, to any class that equips it. */
  extraSkills?: readonly string[];
  autoDamageMultiplier: number;
  autoHits: number;
  /** Length of the auto-attack animation. Cosmetic: attack speed is unaffected. */
  autoSwingFrames?: number;
  /** Scales MP recovered by an auto attack that lands. */
  amprMultiplier?: number;
  /** Grants Knife Combat, which changes the auto attack. */
  knifeCombat?: boolean;
}

export interface DeflectWindow {
  from: number;
  to: number;
  counterDamage: number;
  /** Skill the parry flows into, instead of dealing counterDamage at once. One hit only. */
  counter?: string;
}
export interface BuffDef {
  frames: number;
  speedMultiplier?: number;
  /** MP restored per landed auto attack while active. */
  mpOnAutoHit?: number;
  /** Damage dealt is scaled by this while active. */
  damageMultiplier?: number;
  regenPerSecond?: number;
  /** HP spent each second. The buff ends at 10% HP. */
  drainPerSecond?: number;
}
export interface DotDef {
  frames: number;
  interval: number;
  damage: number;
}
export interface ProjectileDef {
  speed: number;
  count: number;
  /** Frames between shots. */
  spacing: number;
  pierce: boolean;
  texture: 'arrow' | 'bolt' | 'quarrel' | 'sub-shield' | 'sub-dagger' | 'wave' | 'moon' | 'beam';
  /** Aimed at the foe when fired, so it can fly up or down. */
  aimed?: boolean;
  /** Frames after startup before the first shot. */
  delay?: number;
  /** Checks the whole distance covered each frame, so a fast shot can't skip a close foe. */
  swept?: boolean;
  /** Distance flown before it fades. Unset crosses the arena. */
  travel?: number;
  /** Flies to where the foe stood (quicker when farther), then leaves a trap that bursts later. */
  trap?: { delay: number; damage: number; range: number; frames: number };
}
/** A second hit that lands where the skill was swung, a little later. */
export interface EchoDef {
  delay: number;
  damage: number;
  range: number;
  /** Frames during which the next other attack skill also gets an echo. */
  chargeFrames?: number;
}
/** Consumes stacks built by landed auto attacks. */
export interface WindDef {
  max: number;
  damagePerStack: number;
  mpPerStack: number;
  /** Projectile travel distance with no stacks, and the gain per stack. */
  travel: number;
  travelPerStack: number;
}
/** A limited number of damage reductions. */
export interface WardDef {
  frames: number;
  charges: number;
  reduction: number;
  mpPerHit: number;
  /** MP returned for each charge left when the time runs out. */
  mpPerUnused: number;
}
/** Whether a skill may be slot 1 of a combo. It can always be a follow-up or used alone. */
export type OpenerRule = 'allowed' | 'disallowed';
export interface SkillDef {
  id: string;
  name: string;
  desc: string;
  comboOpener: OpenerRule;
  mp: number;
  startup: number;
  active: number;
  recovery: number;
  /** Damage per hit. 0 = no attack. */
  damage: number;
  hits: number;
  range: number;
  posture: number;
  knockback: number;
  stun: number;
  armorBreak?: number;
  deflect?: DeflectWindow;
  /** Frame on which the user blinks behind the foe. */
  teleportAt?: number;
  buff?: BuffDef;
  dot?: DotDef;
  projectile?: ProjectileDef;
  /** Frames after startup on which each hit lands. Default: spread over `active`. */
  hitAt?: number[];
  /** Garyou stacks gained by using this skill. */
  stacks?: number;
  /** Spends every stack; each adds this much damage. */
  perStack?: number;
  /** Extra damage if the foe is armor broken. */
  breakBonus?: number;
  /** A damage buff is spent by this shot: it adds this much damage and cannot be deflected. */
  consumesAura?: number;
  /** Casting only starts a charge (frames at which each level is reached). Casting again casts `release`. */
  /** `stops`: any damaging hit freezes the level, or loses it before level 1 (Bow). */
  charged?: { release: string; levels: readonly number[]; stops?: boolean };
  /** The release of that charged skill: damage and, with `addsShots`, shots grow per level. */
  releases?: { of: string; perLevel: number; addsShots?: boolean };
  /** Turns the Overheat stance on or off (Twin Storm). */
  overheat?: boolean;
  /** Spends 5 Overheat stacks for more damage and some MP (Vanquisher). */
  consumesHeat?: number;
  /** Starts this charged skill if needed and adds one level (Quick Loader). */
  loads?: string;
  /** Takes less damage and is not interrupted until the active frames end. */
  superArmor?: number;
  /**
   * Held charge: walk while it builds; pressing the skill again from \`min\` frames, or
   * reaching \`max\`, casts \`release\`. Any clean hit breaks it.
   */
  channel?: { min: number; max: number; release: string; walk: number };
  /** A release whose reach and damage grow with the charge; a full one brings Fear. */
  beam?: { range: readonly [number, number]; damage: readonly [number, number] };
  /** Turns Asura Aura on, or off early. */
  asura?: boolean;
  /** Dodging after a hit leaves a ghost to finish the string. */
  abstract?: boolean;
  /** Toggles Eternal Nightmare. */
  nightmare?: boolean;
  /** Spends souls on release. The first hit is the inner ring, the second the ring at full size. */
  soulHunter?: { perSoul: number; innerRange: number; evadeAt: number };
  /** Invulnerable from this frame to the end. */
  invulnerableFrom?: number;
  /** Puts the user into Knife Combat instead of ending it. */
  entersKnife?: boolean;
  /**
   * Spends all remaining MP (`mp` is the minimum). Until another skill is used, each
   * landed auto attack restores this share of the MP spent, on top of the usual amount.
   */
  spendsAll?: number;
  /**
   * Slides through the foe between these frames and ends `past` pixels behind them,
   * if they are within `reach` ahead. Otherwise slides `miss` pixels forward.
   */
  // `drive` accelerates from rest and brakes (Slide); the default starts at full speed.
  dashThrough?: { from: number; to: number; reach: number; past: number; miss: number; max?: number; ease?: 'drive' };
  // A negative `past` stops that far short of the foe instead.
  /** Against a poisoned foe: adds `bonus` damage and replaces the poison with `dot`. */
  consumesPoison?: { bonus: number; dot: DotDef };
  /** Ends the `invulnerableFrom` window. Unset lasts to the end. */
  invulnerableUntil?: number;
  /** Damage multiplier against a stunned target. */
  vsStunned?: number;
  /** A paid cast makes an immediate repeat cost 0 MP, once. */
  freeRepeat?: boolean;
  /** Only the final hit knocks back, so earlier hits don't push the foe out of reach. */
  knockbackOnLast?: boolean;
  echo?: EchoDef;
  /** Using the skill again within `frames` of the last use scales its damage. */
  repeatBoost?: { frames: number; damage: number; label: string };
  wind?: WindDef;
  ward?: WardDef;
  /** A magic skill: it has a cast circle and speeds up a Magic Cannon charge. */
  spell?: boolean;
  /** Hits on both sides of the caster. */
  around?: boolean;
  /** Hits a circle fixed where the foe stood (at most `reach` ahead) and drags them in. */
  area?: { radius: number; reach: number };
  /** Halves the next skill's MP. Used again before then, it does half damage. */
  halvesNextMp?: boolean;
  /** Begins a Magic Cannon charge. */
  startsCharge?: boolean;
  /** Damage each percent of stored Magic Cannon charge adds. */
  perCharge?: number;
  /** An extra hit while the Tenryu buff is up. */
  buffHit?: { at: number; damage: number; perStack: number };
  /** A shield left on the ground with its own durability. */
  /** A ward with its own HP. It takes `meleeShare` or `rangedShare` of each hit landed on its owner inside it. */
  barrier?: { hp: number; radius: number; repairPerMp: number; meleeShare: number; rangedShare: number };
  /** A field left on the ground: it ticks every `interval` frames and drags the foe up to `pull` pixels inward. */
  storm?: { duration: number; interval: number; radius: number; pull: number };
  /** The hit knocks down (shared tumble immunity) instead of flinching. */
  interrupt?: 'tumble';
  restoreMp?: number;
  /** Frames from a cast before the same skill can be used again. */
  cooldown?: number;
  /**
   * After the last hit, a direction pressed during the skill turns the rest of it into a
   * slide that way: `frames` long, travelling for `travel` of them, then planted. The
   * slide can start from frame `from` to `to`, and ends any invulnerability.
   */
  slide?: { from: number; to: number; travel: number; frames: number; speed: number };
  // Halberd. Sources and adaptations: docs/skills/halberd/
  /**
   * Held charge. Rage fills over `frames`; a direction press or a full bar releases it,
   * an incoming area warning fills it at once. The user then dashes up to `dash` pixels.
   */
  rage?: { frames: number; perSlot: number; dash: [min: number, max: number] };
  /** Leaps to where the foe stands (at most `reach`), then returns to the starting spot. */
  leapStrike?: { reach: number; out: number; backFrom: number; backTo: number };
  /** Cannot be flinched, stunned or posture broken while performing it. Damage is unchanged. */
  unstoppable?: boolean;
  /** Damage of each hit, when they differ. */
  hitDamage?: number[];
  /** Extra damage per hit against a foe who had a status ailment when the first hit landed. */
  ailmentBonus?: number;
  /** A landed hit marks the foe: repeated damage and a little MP for a while. */
  mark?: { frames: number; interval: number; damage: number; mp: number };
  /** MP per hit on a foe carrying your mark. Only one cast per mark is paid. */
  markMp?: number;
  /** Slips behind a committed foe, and does `damage` when striking from behind. */
  backstab?: { damage: number; reach: number; from: number; to: number; past: number };
  /** Retreat that empowers the next back stab, and pays MP if timed against a warning. */
  backstep?: { distance: number; frames: number; bonus: number; warnMp: number };
  /** Shows a warning zone of this skill's `range` around the user while it winds up. */
  warns?: boolean;
  /** May walk during recovery. */
  moveInRecovery?: boolean;
  /** Pressing toward or away from the foe during the attack chains into another skill. */
  followUp?: { skill: string; press: 'forward' | 'back' };
  /** Pushes the user on frame `at`; negative speed retreats. Holding toward the foe stays put if `holdForward`. */
  lunge?: { at: number; speed: number; holdForward?: boolean };
  /** Jumps up and away on the first frame. Ground only. */
  leap?: { vy: number; back: number };
  /** Frames a landed hit leaves the foe marked, taking more from Bow arrows. */
  marks?: number;
  /** Hits that fall from above after a delay, whatever happens to the caster. */
  drops?: DropDef;
  /** Release damage at each charge level (Bow Cross Fire). */
  loadLevels?: number[];
  /** Any hit during the startup cancels it, even one that can't flinch. */
  fragile?: boolean;
  /** Places a decoy that shoots the foe. */
  decoy?: DecoyDef;
  /** Hit count grows with distance: one more past each of these. */
  moreHitsBeyond?: number[];
  /** Once the hits are out, a direction press ends the skill early. */
  moveCancel?: boolean;
  /** Ignores guard when the foe is at least this far away. */
  sureHitFrom?: number;
  /** With `teleportAt`: appear this far in front of the foe instead of behind. */
  teleportGap?: number;
  /** With `teleportGap`: farther than this, the user stays put. */
  teleportReach?: number;
  /** On hit, the next melee skill deals this much more (0.5 = +50%). */
  empowers?: number;
}

/** One entry per hit. */
export interface DropDef {
  radius: number;
  /** Frames from release until each hit lands. */
  delays: number[];
  /** Frames before each landing that its marker shows. */
  warn: number[];
  /** Frames before landing that the marker stops following the foe. Unset is fixed where the foe stood at cast. */
  lock?: number[];
}
export interface DecoyDef {
  frames: number;
  /** Frames between its arrows. */
  interval: number;
  damage: number;
  /** Damage of the extra line it adds to a Cross Fire release. */
  crossDamage: number;
}

export interface ComboSlot {
  skill: string;
  tag: TagId;
}
export type Combo = ComboSlot[];
export interface ComboConfig {
  /** Stable identity; also breaks ties if two enabled combos ever share an opener. */
  id: number;
  enabled: boolean;
  /** slots[0] is the opener: using that skill runs the combo. */
  slots: Combo;
  /** Set on AI combos only. */
  role?: ComboRole;
}
export interface Loadout {
  cls: ClassId;
  sub: SubId;
  combos: ComboConfig[];
  /** Worn pieces, each with its own stat values. See data/equipment.ts. */
  equipment?: Equipment[];
  /** Hotbar layouts the player chose, one per class and sub-weapon. */
  hotbars?: Record<string, (string | null)[]>;
}

export interface InputFrame {
  left: boolean;
  right: boolean;
  block: boolean;
  pressed: Action[];
}

/** Cosmetic only: tells the renderer who caused an effect. */
export interface FxSource {
  id: 0 | 1;
  cls: ClassId;
  /** Null for auto attacks. */
  skill: string | null;
  smite: boolean;
}

export type GameEvent =
  | { type: 'tag'; amount?: number; x: number; y: number; text: string; color: string }
  | { type: 'slash'; x: number; y: number; facing: number; range: number; color: number; src: FxSource; hit: number }
  | { type: 'hit'; resisted?: boolean; /** The same attack has more blows to come. */ more?: boolean; amount: number; x: number; y: number; heavy: boolean; src: FxSource; target: 0 | 1; dir: 1 | -1 }
  | { type: 'cast'; x: number; y: number; src: FxSource; dir: 1 | -1 }
  | { type: 'buff'; x: number; y: number; src: FxSource }
  | { type: 'block'; x: number; y: number; target: 0 | 1; dir: 1 | -1 }
  | { type: 'guard'; x: number; y: number; target: 0 | 1 }
  /** A confirmed hit worth pausing on: the drawing of these fighters holds. */
  | { type: 'hitstop'; frames: number; who: (0 | 1)[] }
  | { type: 'break'; x: number; y: number; kind: 'shield' | 'armor' | 'posture'; target: 0 | 1 }
  | { type: 'deflect'; x: number; y: number; src: FxSource }
  | { type: 'drop'; x: number; y: number; src: FxSource; radius: number }
  | { type: 'level'; x: number; y: number; src: FxSource; level: number }
  | { type: 'vanish'; x: number; y: number; src: FxSource }
  | { type: 'shake'; power: number }
  | { type: 'knockdown'; target: 0 | 1 }
  | { type: 'flash' }
  | { type: 'blink'; x: number; y: number; src: FxSource };

/** A stationary training target: it never attacks, blocks, dodges or auto-guards. */
export interface DummyConfig {
  /** Hits deal their damage, but HP never goes down. */
  infiniteHealth: boolean;
}

/** What a match enforces beyond the combat itself. */
export interface MatchRules {
  /** Ends on the round timer or a knockout. */
  competitive: boolean;
  /** Turns the second fighter into a training dummy. */
  dummy?: DummyConfig;
}

/** The ways a hit can take control away. Each has its own immunity on the victim. */
export type Interrupt = 'flinch' | 'tumble' | 'stun';
