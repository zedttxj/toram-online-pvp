export type ClassId = 'katana' | 'sword' | 'twohand' | 'halberd' | 'mage' | 'marksman';
export type SubId = 'knuckles' | 'arrows' | 'dualsword' | 'daggers' | 'none';
export type TagId = 'none' | 'save' | 'consecutive' | 'smite' | 'blood' | 'invincible';
/** A press of hotbar slot 0-9. */
export type SlotAction = `slot${number}`;
export type Action = 'jump' | 'sub' | 'skill' | 'special' | 'dodge' | 'toggleChain' | 'auto' | SlotAction;

/** Equipment data hooks (stubbed: nothing equips these yet). */
export interface GuardModifiers {
  autoGuardChanceBonus: number;
  blockReductionBonus: number;
  shieldMaxBonus: number;
  /** Lets a non-shield class Block. */
  grantsShield?: ShieldDef;
  /** Multiplier on movement while blocking (0 = rooted). */
  blockMoveMultiplier: number;
}
export interface Equipment {
  id: string;
  name: string;
  guard: GuardModifiers;
  motionSpeedMultiplier: number;
}
export interface ShieldDef {
  max: number;
  regenPerFrame: number;
  /** Fraction of damage negated, 0..1. */
  reduction: number;
  mpRefund: number;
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
  mp: number;
  speed: number;
  motionSpeedMultiplier: number;
  dodgeExempt: boolean;
  autoGuard: AutoGuardDef | null;
  shield: ShieldDef | null;
  autoDamage: number;
  autoRange: number;
  skillU: string;
  skillI: string;
}
export interface SubDef {
  id: SubId;
  name: string;
  blurb: string;
  /** Skill on L, if any. */
  skill: string | null;
  /** More skills the sub-weapon grants, to any class that equips it. Not bound to L. */
  extraSkills?: readonly string[];
  autoDamageMultiplier: number;
  autoHits: number;
  /** Length of the auto-attack animation. Cosmetic: attack speed is unaffected. */
  autoSwingFrames?: number;
  /** Scales MP recovered by an auto attack that lands. */
  amprMultiplier?: number;
  /** L enters Knife Combat, which changes the auto attack. */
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
  texture: 'arrow' | 'bolt' | 'sub-dagger' | 'wave';
  /** Damage fades with distance, reaching `floor` of full after `over` pixels. */
  falloff?: { over: number; floor: number };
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
  /** Takes less damage and is not interrupted until the active frames end. */
  superArmor?: number;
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
  dashThrough?: { from: number; to: number; reach: number; past: number; miss: number };
  /** Against a poisoned foe: adds `bonus` damage and replaces the poison with `dot`. */
  consumesPoison?: { bonus: number; dot: DotDef };
  /** Steps toward the foe between these frames, up to `distance`, stopping short of them. */
  advance?: { from: number; to: number; distance: number };
  /** Also hits a foe behind. */
  around?: boolean;
  /** Turns into `into` when it is the next skill used after `after`. */
  becomes?: { after: string; into: string };
  /** MP restored by each hit that lands. */
  mpPerHit?: number;
  /** May walk during recovery. */
  moveInRecovery?: boolean;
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
}
export interface Loadout {
  cls: ClassId;
  sub: SubId;
  combos: ComboConfig[];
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
  | { type: 'hit'; amount: number; x: number; y: number; heavy: boolean; src: FxSource; target: 0 | 1; dir: 1 | -1 }
  | { type: 'cast'; x: number; y: number; src: FxSource; dir: 1 | -1 }
  | { type: 'buff'; x: number; y: number; src: FxSource }
  | { type: 'block'; x: number; y: number; target: 0 | 1; dir: 1 | -1 }
  | { type: 'guard'; x: number; y: number; target: 0 | 1 }
  | { type: 'break'; x: number; y: number; kind: 'shield' | 'armor' | 'posture'; target: 0 | 1 }
  | { type: 'deflect'; x: number; y: number; src: FxSource }
  | { type: 'shake'; power: number }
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
