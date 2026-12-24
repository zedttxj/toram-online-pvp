export type FighterClass =
  "Katana" | "Sword" | "Two-Hand Sword" | "Halberd" | "Mage" | "Marksman";

export type SubWeapon = "Knuckles" | "Arrows" | "Sword" | "Daggers";

export type ComboTag =
  "Save" | "Consecutive" | "Smite" | "Blood" | "Invincible" | null;

export type DefenseType = "None" | "AutoGuard" | "Block";

export type SkillEffect =
  | "damage"
  | "teleportBehind"
  | "buffSpeed"
  | "mpRecovery"
  | "poison"
  | "stun"
  | "postureBreak"
  | "projectile"
  | "arcane";

export interface SkillDefinition {
  id: string;
  name: string;
  description: string;
  effects: SkillEffect[];
  mpCost: number;
  damage: number;
  startup: number;
  active: number;
  recovery: number;
  range: number;
  cooldown: number;
  deflectWindow?: number;
  invincible?: boolean;
  notes: string;
}

export interface GuardMobilityModifiers {
  guardDamageMultiplier: number;
  guardMobilityMultiplier: number;
  blockDrainMultiplier: number;
  shieldRegenerationMultiplier: number;
}

export interface FighterConfig {
  id: FighterClass;
  maxHP: number;
  maxMP: number;
  maxShield: number;
  maxPosture: number;
  movementSpeed: number;
  motionSpeedMultiplier: number;
  jumpVelocity: number;
  attackDamage: number;
  attackRange: number;
  autoGuard: boolean;
  dodgeExempt: boolean;
  blockEnabled: boolean;
  guardDamageMultiplier: number;
  guardMobilityMultiplier: number;
  guardSkillModifiers: GuardMobilityModifiers;
  color: number;
}

export interface FighterStats {
  hp: number;
  mp: number;
  shield: number;
  posture: number;
  damageDealt: number;
  deflects: number;
  blocks: number;
}

export interface ActiveStatus {
  id: string;
  remaining: number;
  value: number;
  interval: number;
  elapsed: number;
}
