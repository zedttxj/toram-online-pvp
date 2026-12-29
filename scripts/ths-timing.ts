/**
 * Two-Hand Sword timing experiments (issue #86). Changes values in memory only. Run:
 *   npx esbuild scripts/ths-timing.ts --bundle --platform=node --outfile=/tmp/ths.js
 *   node /tmp/ths.js <variant> <ai|reactive|evasive> [seeds]
 */
import { aiLoadout, hotbar, makeLoadout } from '../src/core/loadout';
import { Match } from '../src/core/Match';
import type { ClassId, InputFrame, SubId } from '../src/core/types';
import { CLASSES } from '../src/data/classes';
import { SKILLS } from '../src/data/skills';
import { AIController } from '../src/input/AIController';
import type { Controller } from '../src/input/Controller';

type Mutable<T> = { -readonly [K in keyof T]: T[K] };
const THS_SKILLS = ['cleaver', 'hammer_slam', 'lunar_slash', 'sonic_blade', 'storm_blaze', 'meteor_breaker'];
const windup = (n: number) => { (CLASSES.twohand as Mutable<typeof CLASSES.twohand>).autoWindup = n; };
const recovery = (by: number) => THS_SKILLS.forEach((id) => { (SKILLS[id] as Mutable<(typeof SKILLS)[string]>).recovery -= by; });

export const VARIANTS: Record<string, { swift?: boolean; untagged?: boolean; apply?: () => void }> = {
  current: {},
  'windup-13': { apply: () => windup(13) },
  'windup-12': { apply: () => windup(12) },
  'windup-11': { apply: () => windup(11) },
  'windup-9': { apply: () => windup(9) },
  'recovery-4': { apply: () => recovery(4) },
  'recovery-8': { apply: () => recovery(8) },
  'windup-11+recovery-4': { apply: () => { windup(11); recovery(4); } },
  /** The control for `swift`: the same follow-ups with no tag at all. */
  untagged: { untagged: true },
  swift: { swift: true },
};

/** Frames before a test bot notices a wind-up: about a quarter of a second. Set REACTION to change it. */
const REACTION = Number(process.env.REACTION ?? 15);

/** The game AI plus an answer to wind-ups: parry or dodge, or (evasive) also step away. */
class Watchful implements Controller {
  private seen = 0;
  private retreat = 0;
  constructor(private readonly ai: AIController, private readonly evasive: boolean) {}
  read(m: Match, self: 0 | 1): InputFrame {
    const me = m.fighters[self];
    const foe = m.fighters[1 - self];
    const base = this.ai.read(m, self);
    const winding = (!!foe.action && foe.action.def.damage > 0 && foe.action.frame < foe.action.def.startup) || foe.autoWait > 0;
    this.seen = winding && Math.abs(foe.x - me.x) < 200 ? this.seen + 1 : 0;
    if (this.retreat > 0) {
      this.retreat--;
      const left = foe.x > me.x;
      return { left, right: !left, block: false, pressed: [] };
    }
    if (this.seen !== REACTION || me.action || me.stun > 0) return base;
    const parry = hotbar(me.loadout).indexOf('zantei');
    if (this.evasive) this.retreat = 24;
    return { left: false, right: false, block: false, pressed: [parry >= 0 && me.mp >= 18 ? `slot${parry}` : 'dodge'] };
  }
  destroy(): void {}
}

const SUB: Record<ClassId, SubId> = {
  katana: 'daggers', sword: 'knuckles', twohand: 'none', halberd: 'daggers', mage: 'knuckles', marksman: 'arrows',
};

function loadout(cls: ClassId, swift: boolean, untagged = false) {
  const l = aiLoadout(makeLoadout(cls, SUB[cls]));
  if ((!swift && !untagged) || cls !== 'twohand') return l;
  // Swift on every follow-up that can take it (Sonic Blade is a dash, so it can't).
  return { ...l, combos: l.combos.map((c) => ({ ...c, slots: c.slots.map((s, i) => (i > 0 && s.skill !== 'sonic_blade' ? { ...s, tag: swift ? 'swift' as const : 'none' as const } : s)) })) };
}

function run(name: string, bot: string, seeds: number) {
  const v = VARIANTS[name];
  v.apply?.();
  const t = { matches: 0, wins: 0, frames: 0, dealt: 0, taken: 0, autos: 0, autoHit: 0, autoCancel: 0, skills: 0, landed: 0 };
  /** What cancelled each wind-up. */
  const cause = { hit: 0, ownSkill: 0, ownDodge: 0, ownBlock: 0 };
  const by: Record<string, [number, number]> = {};
  for (const foe of ['katana', 'sword', 'halberd', 'mage', 'marksman'] as ClassId[]) {
    by[foe] = [0, 0];
    for (let seed = 1; seed <= seeds; seed++) {
      for (const side of [0, 1] as const) {
        let n = seed * 7919 + side;
        const rng = () => (n = (n * 48271) % 2147483647) / 2147483647;
        const mine = loadout('twohand', !!v.swift, !!v.untagged);
        const theirs = loadout(foe, false);
        const m = new Match(side ? theirs : mine, side ? mine : theirs, seed);
        const bots: Controller[] = [new AIController(rng), new AIController(rng)];
        if (bot !== 'ai') bots[1 - side] = new Watchful(bots[1 - side] as AIController, bot === 'evasive');
        let seenAction: object | null = null;
        let landed = false;
        let wait = 0;
        while (m.winner === null) {
          m.step([bots[0].read(m, 0), bots[1].read(m, 1)]);
          const f = m.fighters[side];
          const act = f.action;
          if (act && act.def.damage > 0 && act !== seenAction) {
            seenAction = act;
            landed = false;
            t.skills++;
          }
          if (f.autoWait > 0 && wait === 0) t.autos++;
          let struck = false;
          for (const e of m.events.splice(0)) {
            if (e.type === 'slash' && e.src.id === side && !e.src.skill) struck = true;
            if (e.type !== 'hit' || e.src.id !== side) continue;
            if (!e.src.skill) t.autoHit++;
            else if (!landed) { landed = true; t.landed++; }
          }
          if (wait > 0 && f.autoWait === 0 && !struck) {
            t.autoCancel++;
            cause[f.stun > 0 ? 'hit' : f.action ? 'ownSkill' : f.dodge > 0 ? 'ownDodge' : 'ownBlock']++;
          }
          wait = f.autoWait;
        }
        t.matches++;
        by[foe][1]++;
        if (m.winner === side) { t.wins++; by[foe][0]++; }
        t.frames += m.fighters.length ? 240 * 60 - m.timeLeft : 0;
        t.dealt += m.fighters[side].damageDealt;
        t.taken += m.fighters[1 - side].damageDealt;
      }
    }
  }
  const pct = (a: number, b: number) => Math.round((100 * a) / Math.max(1, b));
  console.log(JSON.stringify({
    variant: name, bot, matches: t.matches, win: pct(t.wins, t.matches), seconds: +(t.frames / t.matches / 60).toFixed(1),
    dpm: Math.round((t.dealt / t.frames) * 3600), takenPm: Math.round((t.taken / t.frames) * 3600),
    autoLands: pct(t.autoHit, t.autos), autoCancelled: pct(t.autoCancel, t.autos), skillLands: pct(t.landed, t.skills),
    cancelledBy: Object.fromEntries(Object.entries(cause).map(([k, n]) => [k, pct(n, t.autoCancel)])),
    by: Object.fromEntries(Object.entries(by).map(([k, [w, g]]) => [k, pct(w, g)])),
  }));
}

run(process.argv[2] ?? 'current', process.argv[3] ?? 'ai', Number(process.argv[4] ?? 40));
