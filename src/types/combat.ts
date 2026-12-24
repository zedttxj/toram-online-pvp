export type ControlAction =
  | "left"
  | "right"
  | "jump"
  | "swap"
  | "s1"
  | "s2"
  | "sub"
  | "parry"
  | "dodge"
  | "toggle";

export type FighterState =
  "idle" | "guard" | "parry" | "dodge" | "stun" | "atk";

export type StrikeOutcome = "dodge" | "parry" | "block" | "hit" | null;

export interface SkillExtras {
  dash?: number;
  vy?: number;
  armor?: number;
  proj?: "arrow" | "orb";
  v?: number;
  beam?: number;
  stance?: number;
  n3?: number;
  rapid?: number;
  stun?: number;
  brk?: number;
  pierce?: number;
  bleed?: number;
  heal?: number;
}

export interface SkillSpec extends SkillExtras {
  n: string;
  s: number; // startup frames
  a: number; // active frames
  r: number; // recovery frames
  d: number; // base damage
  rng: number; // range in px
  mp: number;
}

export interface ClassSpec {
  n: string;
  c: number;
  info: string;
  parry?: number;
  hp?: number;
  sk: [SkillSpec, SkillSpec, SkillSpec];
}

export type ComboStepTuple = [skillIndex: number, tagIndex: number];
export type ComboChain = [ComboStepTuple, ComboStepTuple, ComboStepTuple];

export interface LoadoutState {
  cls: number;
  sub: number;
  combo: [ComboChain, ComboChain];
}

export interface ControllerFrameInput {
  held: Partial<Record<ControlAction, boolean>>;
  hit: Set<ControlAction>;
}

export interface ActiveAttack {
  sk: SkillSpec;
  tag: number;
  t: number;
  landed: boolean;
  dodged?: boolean;
  done?: boolean;
  s: number;
  r: number;
  d: number;
}

export interface ProjectileEntity {
  img: Phaser.GameObjects.Image;
  owner: FighterLike;
  atk: ActiveAttack;
  vx: number;
  vy: number;
  life: number;
}

export interface MatchStats {
  dmg: number;
  def: number;
  ko: number;
}

export interface OverSceneData extends MatchStats {
  win: boolean;
  score: number;
  w: number;
  l: number;
}

export interface FighterLike {
  x: number;
  y: number;
  vx: number;
  vy: number;
  face: 1 | -1;
  cls: number;
  sub: number;
  c: ClassSpec;
  hp: number;
  max: number;
  mp: number;
  post: number;
  state: FighterState;
  t: number;
  atk: ActiveAttack | null;
  auto: boolean;
  wins: number;
  score: number;
  bleed: number;
  stance: number;
  lane?: number;
  first(comboIndex: 0 | 1): SkillSpec | null;
  set(state: FighterState, frames: number): void;
  reset(x: number): void;
  tick(foe: FighterLike): void;
  draw(): void;
}
