/**
 * Measurements behind docs/balance/class-audit.md. Changes nothing in the game.
 * Regenerate docs/balance/class-audit-results.md with: sh scripts/class-audit.sh
 * Every match is seeded, so the same code gives the same output.
 */
import { CLASSES, CLASS_IDS } from '../src/data/classes';
import { COMPATIBLE_SUBS } from '../src/data/compatibility';
import { SKILLS } from '../src/data/skills';
import { SUBS } from '../src/data/subweapons';
import { aiLoadout, makeLoadout, skillPool } from '../src/core/loadout';
import { Match } from '../src/core/Match';
import type { ClassId, InputFrame, Loadout, SubId } from '../src/core/types';
import { AIController } from '../src/input/AIController';
import type { Controller } from '../src/input/Controller';
import { WALL_L, WALL_R } from '../src/config';

const SEEDS = 100;
/** Frames before the test bot reacts to a wind-up: about a quarter of a second. */
const REACTION = 15;
const IDLE: InputFrame = { left: false, right: false, block: false, pressed: [] };

const KITS: [ClassId, SubId][] = CLASS_IDS.flatMap((c) => (COMPATIBLE_SUBS[c].length
  ? COMPATIBLE_SUBS[c].map((s): [ClassId, SubId] => [c, s]) : [[c, 'none'] as [ClassId, SubId]]));
const name = (l: [ClassId, SubId]) => (l[1] === 'none' ? l[0] : `${l[0]}+${l[1]}`);
const table = (head: string[], rows: (string | number)[][]) =>
  console.log([head, head.map(() => '---'), ...rows].map((r) => `| ${r.join(' | ')} |`).join('\n'));

// ---- One skill against a standing dummy ----

function probe(cls: ClassId, sub: SubId, id: string, gap: number): { damage: number; hits: number; moved: number } {
  const bare: Loadout = { cls, sub, combos: [] };
  const m = new Match(bare, makeLoadout('sword', 'knuckles'), 1, { competitive: false, dummy: { infiniteHealth: true } });
  const [a, b] = m.fighters;
  a.x = Math.max(WALL_L, Math.min(WALL_R - gap, 300));
  b.x = a.x + gap;
  a.autoOn = false;
  const from = a.x;
  (m as unknown as { startSkill(f: typeof a, s: object, i: number): boolean }).startSkill(a, { skill: id, tag: 'none' }, 0);
  let hits = 0;
  for (let i = 0; i < 700; i++) {
    m.step([IDLE, IDLE]);
    for (const e of m.events.splice(0)) if (e.type === 'hit' && e.src.id === 0) hits++;
  }
  return { damage: a.damageDealt, hits, moved: Math.round(a.x - from) };
}

function skillTable(): void {
  console.log('\n## Skills against a standing dummy (no stacks, buffs or combo tags)\n');
  const rows: (string | number)[][] = [];
  const seen = new Set<string>();
  for (const [cls, sub] of KITS) {
    for (const id of skillPool(cls, sub)) {
      const d = SKILLS[id];
      if (seen.has(id) || d.damage <= 0) continue;
      seen.add(id);
      let best = 0, hits = 0, far = 0;
      for (let gap = 40; gap <= 700; gap += 5) {
        const r = probe(cls, sub, id, gap);
        if (r.damage > best) { best = r.damage; hits = r.hits; }
        if (r.damage > 0) far = gap;
      }
      const frames = d.startup + d.active + d.recovery;
      rows.push([d.name, name([cls, sub]), d.startup, d.active, d.recovery, frames, d.mp, best, hits,
        d.mp ? (best / d.mp).toFixed(1) : '-', far >= 660 ? 'arena' : far]);
    }
  }
  table(['Skill', 'Measured on', 'Start', 'Active', 'Recover', 'Total', 'MP', 'Damage', 'Hits', 'Dmg/MP', 'Farthest hit'], rows);
}

function autoTable(): void {
  console.log('\n## Normal attacks (48-frame cooldown for every class)\n');
  table(['Kit', 'HP', 'MP', 'Speed', 'Reach', 'Windup', 'Damage/s'], KITS.map(([c, s]) => {
    const d = CLASSES[c];
    const mult = s === 'daggers' ? 0.3 : s === 'dualsword' ? 0.65 * 2 : 1;
    return [name([c, s]), d.hp, d.mp, d.speed, d.autoRange, d.autoWindup ?? 0, ((d.autoDamage * mult * 60) / 48).toFixed(1)];
  }));
}

// ---- AI matches ----

/** The game AI, plus a late but reliable answer to threats it can see. */
class Defender implements Controller {
  private seen = 0;
  constructor(private readonly ai: AIController) {}
  read(m: Match, self: 0 | 1): InputFrame {
    const me = m.fighters[self];
    const foe = m.fighters[1 - self];
    const base = this.ai.read(m, self);
    const free = !me.action && me.stun === 0 && me.dodge === 0;
    const shot = m.projectiles.some((p) => p.owner !== self && !p.hit && (me.x - p.x) * p.vx > 0 && Math.abs(me.x - p.x) < 160);
    if (shot && free && me.grounded) return { ...IDLE, pressed: ['jump'] };
    const winding = !!foe.action && foe.action.def.damage > 0 && !foe.action.def.projectile && foe.action.frame < foe.action.def.startup;
    this.seen = winding && Math.abs(foe.x - me.x) < 220 ? this.seen + 1 : 0;
    // A shield is held until the attack is over.
    if (me.blocking && foe.action && foe.action.def.damage > 0) return { ...IDLE, block: true };
    if (this.seen !== REACTION || !free) return base;
    const parry = m.fighters[self].def.id === 'katana' ? 'slot0' as const : null;
    if (parry && me.mp >= 18) return { ...IDLE, pressed: [parry] };
    if (me.shieldDef && me.shield > 60) return { ...IDLE, block: true };
    return { ...IDLE, pressed: ['dodge'] };
  }
  destroy(): void {}
}

interface Side {
  matches: number; wins: number; dealt: number; auto: number; frames: number; outOfReach: number;
  near: number; dist: number; dodges: number; jumps: number; blocks: number;
  uses: Record<string, number>; landed: Record<string, number>;
}
const side = (): Side => ({ matches: 0, wins: 0, dealt: 0, auto: 0, frames: 0, outOfReach: 0, near: 0, dist: 0,
  dodges: 0, jumps: 0, blocks: 0, uses: {}, landed: {} });

function play(ka: [ClassId, SubId], kb: [ClassId, SubId], stats: [Side, Side], defend: boolean, offset = 0): void {
  for (let seed = offset + 1; seed <= offset + SEEDS; seed++) {
    for (const flip of [false, true]) {
      let s = seed * 7919 + (flip ? 1 : 0);
      const rng = () => (s = (s * 48271) % 2147483647) / 2147483647;
      const kits = flip ? [kb, ka] : [ka, kb];
      const m = new Match(aiLoadout(makeLoadout(...kits[0])), aiLoadout(makeLoadout(...kits[1])), seed);
      const bots: Controller[] = [0, 1].map(() => (defend ? new Defender(new AIController(rng)) : new AIController(rng)));
      const who = (i: number) => stats[flip ? 1 - i : i];
      const open: (null | { action: object; id: string; hit: boolean })[] = [null, null];
      const was = [{ dodge: 0, grounded: true, block: false }, { dodge: 0, grounded: true, block: false }];
      while (m.winner === null) {
        m.step([bots[0].read(m, 0), bots[1].read(m, 1)]);
        const gap = Math.abs(m.fighters[0].x - m.fighters[1].x);
        for (const i of [0, 1] as const) {
          const f = m.fighters[i], t = who(i);
          if (f.action && open[i]?.action !== f.action) {
            open[i] = { action: f.action, id: f.action.def.id, hit: false };
            t.uses[f.action.def.id] = (t.uses[f.action.def.id] ?? 0) + 1;
          }
          if (f.dodge > 0 && was[i].dodge === 0) t.dodges++;
          if (!f.grounded && was[i].grounded) t.jumps++;
          if (f.blocking && !was[i].block) t.blocks++;
          was[i] = { dodge: f.dodge, grounded: f.grounded, block: f.blocking };
          t.frames++;
          t.dist += gap;
          if (gap > f.def.autoRange) t.outOfReach++;
          if (gap < 130) t.near++;
        }
        for (const e of m.events.splice(0)) {
          if (e.type !== 'hit') continue;
          if (!e.src.skill) who(e.src.id).auto += e.amount;
          const use = open[e.src.id];
          if (use && e.src.skill === use.id && !use.hit) {
            use.hit = true;
            who(e.src.id).landed[use.id] = (who(e.src.id).landed[use.id] ?? 0) + 1;
          }
        }
      }
      for (const i of [0, 1] as const) {
        who(i).matches++;
        who(i).dealt += m.fighters[i].damageDealt;
        if (m.winner === i) who(i).wins++;
      }
    }
  }
}

const pct = (n: number, d: number) => Math.round((100 * n) / Math.max(1, d));

function league(defend: boolean, offset = 0, print = true): number[] {
  const total = KITS.map(side);
  const cross = KITS.map(() => KITS.map(() => '-'));
  for (let a = 0; a < KITS.length; a++) {
    for (let b = a + 1; b < KITS.length; b++) {
      if (KITS[a][0] === KITS[b][0]) continue;
      const stats: [Side, Side] = [side(), side()];
      play(KITS[a], KITS[b], stats, defend, offset);
      cross[a][b] = String(pct(stats[0].wins, stats[0].matches));
      cross[b][a] = String(pct(stats[1].wins, stats[1].matches));
      for (const [i, s] of [[a, stats[0]], [b, stats[1]]] as [number, Side][]) {
        const t = total[i];
        for (const k of ['matches', 'wins', 'dealt', 'auto', 'frames', 'outOfReach', 'near', 'dist', 'dodges', 'jumps', 'blocks'] as const) t[k] += s[k];
        for (const k of ['uses', 'landed'] as const) for (const [id, n] of Object.entries(s[k])) t[k][id] = (t[k][id] ?? 0) + n;
      }
    }
  }
  const wins = total.map((t) => pct(t.wins, t.matches));
  if (!print) return wins;
  const title = defend ? 'Game AI plus reactive defence' : 'Game AI as shipped';
  console.log(`\n## ${title}: win % of row against column (${SEEDS * 2} matches a pair)\n`);
  table(['Kit', ...KITS.map(name), 'All'], KITS.map((k, i) => [name(k), ...cross[i], pct(total[i].wins, total[i].matches)]));
  console.log(`\n## ${title}: behaviour, per match\n`);
  table(['Kit', 'Win %', 'Damage', 'From autos %', 'Mean gap', 'Under 130 %', 'Beyond auto reach %', 'Dodges', 'Jumps', 'Blocks'],
    KITS.map((k, i) => {
      const t = total[i];
      return [name(k), pct(t.wins, t.matches), Math.round(t.dealt / t.matches), pct(t.auto, t.dealt), Math.round(t.dist / t.frames),
        pct(t.near, t.frames), pct(t.outOfReach, t.frames), (t.dodges / t.matches).toFixed(1), (t.jumps / t.matches).toFixed(1), (t.blocks / t.matches).toFixed(1)];
    }));
  if (defend) return wins;
  console.log('\n## Game AI: skill uses per match and share that landed at least once\n');
  table(['Kit', 'Skills'], KITS.map((k, i) => {
    const t = total[i];
    return [name(k), Object.entries(t.uses).filter(([id]) => SKILLS[id]).sort((x, y) => y[1] - x[1]).map(([id, n]) =>
      `${id} ${(n / t.matches).toFixed(1)}${SKILLS[id].damage > 0 ? ` (${pct(t.landed[id] ?? 0, n)}%)` : ''}`).join(', ')];
  }));
  return wins;
}

/** Why does a kit win? Changes one number in memory, replays its matches, then restores it. */
function whatIf(kit: [ClassId, SubId], changes: [string, () => () => void][]): void {
  console.log(`\n## What drives ${name(kit)}: win % against every other class, one change at a time\n`);
  table(['Change (in memory only)', 'Win %'], changes.map(([label, apply]) => {
    const undo = apply();
    let wins = 0, matches = 0;
    const me = KITS.findIndex((k) => name(k) === name(kit));
    KITS.forEach((other, i) => {
      if (other[0] === kit[0]) return;
      const stats: [Side, Side] = [side(), side()];
      // Seated as in the full league, so the unchanged row matches its "All" figure.
      const first = me < i;
      play(first ? kit : other, first ? other : kit, stats, false);
      wins += stats[first ? 0 : 1].wins;
      matches += stats[first ? 0 : 1].matches;
    });
    undo();
    return [label, pct(wins, matches)];
  }));
}

function set<T, K extends keyof T>(obj: T, key: K, value: T[K]): () => () => void {
  return () => {
    const old = obj[key];
    obj[key] = value;
    return () => { obj[key] = old; };
  };
}

autoTable();
skillTable();
whatIf(['halberd', 'arrows'], [
  ['none', () => () => {}],
  ['normal attack reach 150 -> 110', set(CLASSES.halberd, 'autoRange', 110)],
  ['normal attack damage 28 -> 0', set(CLASSES.halberd, 'autoDamage', 0)],
  ['Sweeping Crescent reach 175 -> 125', set(SKILLS.crescent, 'range', 125)],
  ['Dragon Lance reach 240 -> 140', set(SKILLS.lance, 'range', 140)],
  ['no auto-guard', set(CLASSES.halberd, 'autoGuard', null)],
]);
for (const kit of [['sword', 'daggers'], ['halberd', 'daggers'], ['katana', 'daggers']] as [ClassId, SubId][]) {
  whatIf(kit, [
    ['none', () => () => {}],
    ['dagger normal-attack multiplier 0.3 -> 1', set(SUBS.daggers, 'autoDamageMultiplier', 1)],
    ['AI cannot switch Knife Combat on with the sub key', set(SUBS.daggers, 'knifeCombat', false)],
  ]);
}
const base = league(false);
league(true);

console.log('\n## How much the game-AI win % moves with a different set of seeds\n');
const others = [league(false, SEEDS, false), league(false, 2 * SEEDS, false)];
table(['Kit', `Seeds 1-${SEEDS}`, `${SEEDS + 1}-${2 * SEEDS}`, `${2 * SEEDS + 1}-${3 * SEEDS}`],
  KITS.map((k, i) => [name(k), base[i], others[0][i], others[1][i]]));
