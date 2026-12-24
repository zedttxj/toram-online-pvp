export type ClassId =
  "katana" | "sword" | "twoHandSword" | "halberd" | "mage" | "marksman";

export type SubWeaponId = "knuckles" | "arrows" | "sword" | "daggers";

export type ComboTag =
  "none" | "save" | "consecutive" | "smite" | "blood" | "invincible";

export type SkillCategory = "normal" | "sub" | "support" | "special";

export type FighterState =
  "idle" | "jump" | "attack" | "stun" | "dodge" | "block" | "support";

export interface InputState {
  left?: boolean;
  right?: boolean;
  jump?: boolean;
  block?: boolean;
}

export type InputAction =
  | "combo1"
  | "combo2"
  | "sub"
  | "skill"
  | "special"
  | "dodge"
  | "toggleCombo"
  | "jump";

export interface ControllerFrame {
  held: InputState;
  hit: Set<InputAction>;
}

export interface CombatActor {
  readonly id: string;
  readonly name: string;
  readonly classId: ClassId;
  readonly subWeapon: SubWeaponId;

  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;

  hp: number;
  mp: number;
  shieldHP: number;
  posture: number;

  maxHP: number;
  maxMP: number;
  maxShieldHP: number;

  state: FighterState;
  stateTimer: number;
  cooldown: number;

  comboEnabled: boolean;
  airborne: boolean;
  dodgeExempt: boolean;

  poisonTimer: number;
  poisonDamage: number;

  stunned: boolean;
  wins: number;
}

export interface SkillDefinition {
  id: string;
  name: string;
  description: string;
  category: SkillCategory;

  startup: number;
  active: number;
  recovery: number;

  damage: number;
  range: number;
  mpCost: number;

  projectile?: boolean;
  projectileSpeed?: number;
  projectileCount?: number;
  piercing?: boolean;

  stun?: number;
  armor?: boolean;
  armorBreak?: boolean;

  dash?: number;
  teleportBehind?: boolean;

  healing?: number;
  mpRecovery?: number;

  deflectWindow?: {
    start: number;
    end: number;
    counterDamage: number;
  };

  invincible?: boolean;
  poison?: {
    duration: number;
    damagePerTick: number;
    tickInterval: number;
  };

  movementMultiplier?: number;
  buffDuration?: number;
}

export interface ComboStep {
  skillId: string | null;
  tag: ComboTag;
}

export interface ComboSlot {
  steps: ComboStep[];
}

export interface ComboConfiguration {
  slots: [ComboSlot, ComboSlot];
}

export interface Loadout {
  classId: ClassId;
  subWeapon: SubWeaponId;
  combos: ComboConfiguration;
}

export interface EquipmentModifiers {
  motionSpeedMultiplier: number;

  guardSkillMultiplier: number;
  guardMobilityMultiplier: number;
  guardDamageReductionBonus: number;

  shieldRecoveryMultiplier: number;
}

export interface CombatResult {
  damage: number;
  deflects: number;
  blocks: number;
  wins: number;
  losses: number;
}

export interface AttackInstance {
  skill: SkillDefinition;
  tag: ComboTag;
  comboPosition: number;

  elapsed: number;
  startup: number;
  active: number;
  recovery: number;

  damage: number;
  mpCost: number;

  landed: boolean;
  blocked: boolean;
  punished: boolean;
  deflectResolved: boolean;
}

export interface Projectile {
  owner: CombatActor;
  attack: AttackInstance;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  piercing: boolean;
}
