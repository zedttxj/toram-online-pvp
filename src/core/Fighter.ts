import { FLOOR_Y } from '../config';
import { CLASSES, NO_EQUIPMENT } from '../data/classes';
import type { Action, ClassDef, Combo, ComboSlot, Equipment, Loadout, ShieldDef, SkillDef } from './types';
import type { TagMods } from '../data/tags';

export interface ChainStep {
  /** The slots being played. */
  combo: Combo;
  step: number;
}

export interface ActiveSkill {
  def: SkillDef;
  mods: TagMods;
  frame: number;
  hitsDone: number;
  shotsFired: number;
  connected: boolean;
  blocked: boolean;
  punished: boolean;
  /** Which combo slot is playing, for the HUD. Null for single skills. */
  chain: ChainStep | null;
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
  shield: number;
  posture = 0;
  stun = 0;
  armorBroken = 0;
  dodge = 0;
  dodgeCooldown = 0;
  autoCooldown = 0;
  autoSwing = 0;
  guardFlash = 0;
  blocking = false;
  chainOn = true;
  recoveryMode = false;
  action: ActiveSkill | null = null;
  queue: { slot: ComboSlot; index: number; combo: Combo }[] = [];
  buffer: { action: Exclude<Action, 'toggleChain'>; ttl: number } | null = null;
  buffs: { speed: number; speedFrames: number; mpOnHit: number; mpFrames: number } = {
    speed: 1, speedFrames: 0, mpOnHit: 0, mpFrames: 0,
  };
  poison: { frames: number; interval: number; damage: number } | null = null;
  damageDealt = 0;
  deflects = 0;

  constructor(
    readonly id: 0 | 1,
    readonly loadout: Loadout,
    readonly equipment: Equipment = NO_EQUIPMENT,
  ) {
    this.def = CLASSES[loadout.cls];
    this.x = id === 0 ? 280 : 744;
    this.facing = id === 0 ? 1 : -1;
    this.hp = this.def.hp;
    this.mp = this.def.mp;
    this.shield = this.shieldMax;
    this.recoveryMode = loadout.sub === 'daggers';
  }

  get shieldDef(): ShieldDef | null {
    return this.def.shield ?? this.equipment.guard.grantsShield ?? null;
  }
  get shieldMax(): number {
    const s = this.shieldDef;
    return s ? s.max + this.equipment.guard.shieldMaxBonus : 0;
  }
  get grounded(): boolean {
    return this.y >= FLOOR_Y;
  }
  get invulnerable(): boolean {
    const dodging = this.dodge > 5 && this.dodge <= 19;
    return dodging || (this.action?.mods.invincible ?? false);
  }
  get moveSpeed(): number {
    return this.def.speed * this.def.motionSpeedMultiplier * this.equipment.motionSpeedMultiplier * this.buffs.speed;
  }
  get deflecting(): boolean {
    const a = this.action;
    return !!a?.def.deflect && a.frame >= a.def.deflect.from && a.frame < a.def.deflect.to;
  }
  gainMp(amount: number): void {
    this.mp = Math.min(this.def.mp, this.mp + amount);
  }
  interrupt(): void {
    this.action = null;
    this.queue = [];
    this.blocking = false;
  }
}
