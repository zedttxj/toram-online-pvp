/**
 * What the battle HUD shows, read from a match. No Phaser and no DOM, so it can
 * be tested against real matches.
 */
import { FPS } from '../config';
import type { Fighter } from '../core/Fighter';
import { activeCombo, hotbar, usableSlots } from '../core/loadout';
import { chargeLevel, DIVINE_STACKS, type Match, MAX_STACKS } from '../core/Match';
import { skillCost, skillRefusal, skillToUse } from '../core/skillCost';
import { AUTO, KNIFE_FLURRY } from '../data/ampr';
import { DEFENSE } from '../data/defense';
import { SKILLS } from '../data/skills';
import { SOULS } from '../data/souls';
import { TAGS } from '../data/tags';

/** poor: not enough MP. locked: refused whatever the MP. busy: the fighter can't start anything. on: being performed. */
export type SlotState = 'ready' | 'poor' | 'locked' | 'busy' | 'on';

export interface SlotModel {
  skill: string | null;
  name: string;
  cost: number;
  state: SlotState;
  /** MP still missing, when poor. */
  need: number;
  /** How much of the cost the fighter has, 0 to 1. */
  have: number;
  /** Steps in the combo this slot starts; 0 when it uses the skill alone. */
  combo: number;
  /** Words over the icon: why it can't be used, or the level a charge has reached. */
  note: string;
}

export interface Cooldown {
  /** Share of the cooldown still to run, 0 to 1. */
  left: number;
  seconds: number;
}

export interface Step {
  label: string;
  note: string;
  color: string | null;
  active: boolean;
  off: boolean;
}

export interface SideModel {
  name: string;
  cls: string;
  hp: number;
  hpMax: number;
  /** HP recently lost, still draining. */
  ghost: number;
  cells: number;
  infinite: boolean;
  poisoned: boolean;
  mp: number;
  mpMax: number;
  guard: { label: string; ratio: number } | null;
  posture: number;
  chips: string[];
  /** The combo being played: up to three steps around the live one. */
  steps: Step[];
}

export interface HudModel {
  timer: string;
  sides: [SideModel, SideModel];
  slots: SlotModel[];
  dodge: Cooldown | null;
  /** Stored dodges. */
  evasion: { have: number; max: number };
  attack: Cooldown | null;
  /** Null when the fighter has nothing to block with. */
  block: { ready: boolean } | null;
  auto: boolean;
  chain: boolean;
}

const shortName = (id: string): string => SKILLS[id].name.replace('Poison Death Reception', 'Poison Reception');

export function slotModel(f: Fighter, skill: string | null): SlotModel {
  const empty: SlotModel = { skill: null, name: '', cost: 0, state: 'ready', need: 0, have: 1, combo: 0, note: '' };
  if (!skill) return empty;
  const combo = activeCombo(f.loadout, skill);
  const length = combo && f.chainOn ? usableSlots(f.loadout, combo).length : 1;
  const a = f.action;
  // Garyou pressed during Shadowless Slash becomes Divine Slash, so it can be pressed mid-skill.
  const follow = skill === 'garyou' && a?.def.id === 'shadowless' && !a.follow && f.stacks >= DIVINE_STACKS && f.stun === 0;
  const def = skillToUse(f, skill);
  const cost = follow ? 0 : skillCost(f, def).cost;
  const refused = skillRefusal(f, def);
  const performing = !!a && (a.def.id === def.id || (a.chain?.combo[0]?.skill === skill && a.chain.combo.length > 1));
  const busy = f.stun > 0 || !!a || f.dodge > 0 || f.blocking;
  const poor = !refused && f.mp < cost;
  const state: SlotState = performing ? 'on' : follow ? 'ready' : refused ? 'locked' : poor ? 'poor' : busy ? 'busy' : 'ready';
  const level = f.charging?.id === skill ? chargeLevel(f) : null;
  return {
    skill, name: shortName(skill), cost, state,
    need: poor ? Math.ceil(cost - f.mp) : 0,
    have: cost > 0 ? Math.min(1, f.mp / cost) : 1,
    combo: length > 1 ? length : 0,
    note: f.cooldowns[def.id] > 0 ? `${Math.ceil(f.cooldowns[def.id] / FPS)}s` : refused ? refused.toLowerCase().replace('hp', 'HP') : poor ? `need ${Math.ceil(cost - f.mp)}` : level === null ? '' : `Lv ${level}`,
  };
}

const cooldown = (frames: number, total: number): Cooldown | null =>
  frames > 0 ? { left: Math.min(1, frames / total), seconds: frames / FPS } : null;

function chips(f: Fighter, side: number): string[] {
  const list = [
    // The player's own Chain state is on its button.
    side === 1 && !f.chainOn ? 'Chain off' : '', f.knife ? 'Knife Combat' : '', f.aura.frames > 0 ? 'Saber Aura' : '',
    f.empower.frames > 0 ? 'Empowered' : '', f.armorBroken ? 'Armor Break' : '',
  ];
  if (f.def.id === 'twohand' || f.def.id === 'halberd') list.push(`Souls ${f.souls}/${SOULS.max}`);
  if (f.cooldowns.phantom_slash > 0) list.push(`Phantom ${Math.ceil(f.cooldowns.phantom_slash / FPS)}s`);
  if (f.nightmare.frames) list.push(`Nightmare ${Math.ceil(f.nightmare.frames / FPS)}s`);
  if (f.twin) list.push(`Overheat ${f.heat}`);
  if (f.charging) list.push(`Charging ${shortName(f.charging.id)}${f.def.id === 'marksman' ? ` Lv${chargeLevel(f)}${f.charging.stopped ? ' stopped' : ''}` : ''}`);
  if (f.marked) list.push(`Marked ${Math.ceil(f.marked / FPS)}s`);
  if (f.wind) list.push(`Wind ${f.wind}`);
  if (f.ward) list.push(`Gladiate ${f.ward.charges}`);
  if (f.moonFrames) list.push('Moon');
  for (const [kind, left] of Object.entries(f.immune)) {
    if (left > 0) list.push(`${kind[0].toUpperCase()}${kind.slice(1)} immune ${Math.ceil(left / FPS)}s`);
  }
  if (f.charge !== null) list.push(`Cannon ${Math.floor(f.charge)}%`);
  if (f.barrier) list.push(`Barrier ${Math.ceil(f.barrier.hp)}`);
  if (f.halfMp) list.push('Next MP ½');
  if (f.def.id === 'katana') {
    list.push(`Garyou ${f.stacks}/${MAX_STACKS}`);
    if (f.ransei.frames) list.push(`Ransei x${f.ransei.stacks} ${Math.ceil(f.ransei.frames / FPS)}s`);
  }
  return list.filter(Boolean);
}

function steps(f: Fighter): Step[] {
  const chain = f.action?.chain;
  if (!chain || chain.combo.length < 2) return [];
  // Long chains scroll, keeping the live skill in view.
  const first = Math.max(0, Math.min(chain.step - 1, chain.combo.length - 3));
  return chain.combo.slice(first, first + 3).map((entry, i) => {
    const index = first + i;
    const tag = index > 0 && entry.tag !== 'none' ? TAGS[entry.tag] : null;
    return {
      label: shortName(entry.skill),
      note: `${index + 1}/${chain.combo.length}${tag ? ` ${tag.label}` : ''}`,
      color: tag?.color ?? null,
      active: chain.step === index,
      off: !f.chainOn && index > 0,
    };
  });
}

function sideModel(f: Fighter, side: number, ghost: number): SideModel {
  return {
    name: `${side === 0 ? 'P1' : f.dummy ? 'Dummy' : 'AI'} ${f.def.name}`,
    cls: f.def.id,
    hp: f.hp, hpMax: f.def.hp, ghost, cells: f.def.hpSegments,
    infinite: !!f.dummy?.infiniteHealth,
    poisoned: !!f.poison,
    mp: f.mp, mpMax: f.def.mp,
    guard: f.dummy ? null : f.defense.guard
      ? { label: `Guard ${Math.floor(f.guard)}${f.guardLocked ? ' locked' : ''}`, ratio: f.guard / DEFENSE.guard.max }
      : f.def.autoGuard ? { label: 'Auto-Guard', ratio: f.armorBroken ? 0 : 1 } : null,
    posture: f.posture / 100,
    chips: chips(f, side),
    steps: steps(f),
  };
}

/** `ghost` carries the draining HP between frames. */
export function hudModel(match: Match, ghost: number[]): HudModel {
  match.fighters.forEach((f, i) => {
    ghost[i] = ghost[i] === undefined || f.hp >= ghost[i] ? f.hp : Math.max(f.hp, ghost[i] - f.def.hp * 0.004);
  });
  const me = match.fighters[0];
  const knife = SKILLS[KNIFE_FLURRY];
  const attackTotal = me.knife ? Math.max(AUTO.cooldown, knife.startup + knife.active + knife.recovery) : AUTO.cooldown;
  return {
    timer: match.rules.competitive ? String(Math.ceil(match.timeLeft / FPS)) : '∞',
    sides: [sideModel(me, 0, ghost[0]), sideModel(match.fighters[1], 1, ghost[1])],
    slots: hotbar(me.loadout).map((skill) => slotModel(me, skill)),
    // With no dodge stored the wait is for the next charge, not the gap between dodges.
    dodge: me.evasion > 0 ? cooldown(me.dodgeCooldown, DEFENSE.dodge.cooldownFrames)
      : cooldown((DEFENSE.dodge.rechargeFrames - me.evasionProgress) / me.defense.evasionRecharge, DEFENSE.dodge.rechargeFrames / me.defense.evasionRecharge),
    evasion: { have: me.evasion, max: me.defense.evasionCharges },
    attack: cooldown(me.autoCooldown, attackTotal),
    block: me.defense.guard ? { ready: !me.guardLocked && me.guard > 0 } : null,
    auto: me.autoOn,
    chain: me.chainOn,
  };
}
