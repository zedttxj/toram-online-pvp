/**
 * AI-versus-AI combat report (issue #51). Run:
 *   npx esbuild scripts/balance.ts --bundle --platform=node --outfile=/tmp/balance.js && node /tmp/balance.js [matches per pair]
 */
import { aiLoadout, canEquip, makeLoadout } from '../src/core/loadout';
import { Match } from '../src/core/Match';
import type { ClassId, SubId } from '../src/core/types';
import { AIController } from '../src/input/AIController';
import { ROUND_FRAMES } from '../src/config';
import { CLASS_IDS, CLASSES } from '../src/data/classes';

const PER_PAIR = Number(process.argv[2] ?? 40);
/** Burst is the most damage one side takes inside this many frames. */
const WINDOW = 180;
const SUBS: SubId[] = ['none', 'knuckles', 'arrows', 'dualsword', 'daggers'];
const kits = CLASS_IDS.flatMap((c) => SUBS.filter((s) => canEquip(c, s)).map((s) => [c, s] as const));

const blank = () => ({
  matches: 0, wins: 0, dealt: 0, frames: 0, deaths: 0, deathFrames: 0, burst: [] as number[], hit: [] as number[],
  auto: 0, skill: 0, dot: 0, started: 0, finished: 0, broken: 0, healed: 0,
});
const stats = Object.fromEntries(CLASS_IDS.map((c) => [c, blank()])) as Record<ClassId, ReturnType<typeof blank>>;
const defense: Record<string, number> = {};
const bump = (key: string) => (defense[key] = (defense[key] ?? 0) + 1);
const wins: Record<string, number> = {};
const played: Record<string, number> = {};
let total = 0;
let totalFrames = 0;
let timeouts = 0;

/** One sub-weapon per class per match, rotating, so every kit is covered. */
const kitOf = (cls: ClassId, seed: number) => {
  const own = kits.filter((k) => k[0] === cls);
  return own[seed % own.length];
};

for (const a of CLASS_IDS) for (const b of CLASS_IDS) {
  if (a === b) continue;
  for (let seed = 1; seed <= PER_PAIR; seed++) {
    let n = seed * 7919;
    const rng = () => (n = (n * 48271) % 2147483647) / 2147483647;
    const m = new Match(aiLoadout(makeLoadout(...kitOf(a, seed))), aiLoadout(makeLoadout(...kitOf(b, seed))), seed);
    const ai = [new AIController(rng), new AIController(rng)];
    const taken: [number, number][][] = [[], []];
    const last = [0, 0];
    const chain: ({ run: object; length: number; step: number } | null)[] = [null, null];
    const worst = [0, 0];
    let frame = 0;
    while (m.winner === null) {
      const hp = m.fighters.map((f) => f.hp);
      m.step([ai[0].read(m, 0), ai[1].read(m, 1)]);
      frame++;
      for (const i of [0, 1] as const) {
        const f = m.fighters[i];
        const cls = f.def.id;
        if (f.hp > hp[i]) stats[cls].healed += f.hp - hp[i];
        const got = m.fighters[1 - i].damageDealt - last[1 - i];
        if (got > 0) taken[i].push([frame, got]);
        while (taken[i].length && taken[i][0][0] <= frame - WINDOW) taken[i].shift();
        worst[i] = Math.max(worst[i], taken[i].reduce((sum, t) => sum + t[1], 0) / f.def.hp);
        // A combo is finished once its last skill starts and ends; broken if cut short.
        const now = f.action?.chain;
        const open = chain[i];
        if (now && now.combo.length > 1) {
          if (!open || (now.step === 0 && open.step !== 0)) {
            if (open) stats[cls][open.step === open.length - 1 ? 'finished' : 'broken']++;
            stats[cls].started++;
          }
          chain[i] = { run: now.combo, length: now.combo.length, step: now.step };
        } else if (open && !f.action && !f.queue.length) {
          stats[cls][open.step === open.length - 1 ? 'finished' : 'broken']++;
          chain[i] = null;
        }
      }
      for (const i of [0, 1] as const) last[i] = m.fighters[i].damageDealt;
      for (const e of m.events.splice(0)) {
        if (e.type === 'hit') {
          const s = stats[m.fighters[e.src.id].def.id];
          s[e.src.skill ? 'skill' : 'auto'] += e.amount;
          s.hit.push(e.amount / m.fighters[e.target].def.hp);
          if (e.resisted) bump('interrupt resisted');
        } else if (e.type === 'deflect') bump('parry');
        else if (e.type === 'block') bump('block / barrier soak');
        else if (e.type === 'tag') {
          if (e.amount !== undefined) stats[m.fighters[Math.abs(e.x - m.fighters[0].x) < 1 ? 1 : 0].def.id].dot += e.amount;
          if (/EVADE|GUARD|GUARD BREAK|POSTURE BREAK|BARRIER BROKEN|NO MP|NO EVASION|RESISTED/.test(e.text)) bump(e.text.toLowerCase());
        }
      }
    }
    total++;
    totalFrames += frame;
    const out = m.fighters.every((f) => f.hp > 0);
    if (out && m.timeLeft <= 0) timeouts++;
    for (const i of [0, 1] as const) {
      const f = m.fighters[i];
      const s = stats[f.def.id];
      s.matches++;
      s.frames += frame;
      s.dealt += f.damageDealt;
      s.burst.push(worst[i]);
      if (m.winner === i) s.wins++;
      if (f.hp <= 0) {
        s.deaths++;
        s.deathFrames += frame;
      }
    }
    const pair = `${a} ${b}`;
    played[pair] = (played[pair] ?? 0) + 1;
    if (m.winner === 0) wins[pair] = (wins[pair] ?? 0) + 1;
  }
}

const sec = (frames: number) => (frames / 60).toFixed(1);
const pct = (n: number, d: number) => `${Math.round((100 * n) / Math.max(1, d))}%`;
const p95 = (list: number[]) => [...list].sort((x, y) => x - y)[Math.floor(list.length * 0.95)] ?? 0;
const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);

console.log(`${total} matches, timer ${ROUND_FRAMES / 60} s. Average length ${sec(totalFrames / total)} s, decided on time ${pct(timeouts, total)}.\n`);
console.log('| Class | HP | Win | Damage/min | Time to defeat | Burst 3 s (avg / 95th) | Biggest hit 95th | Auto / skill / DoT | Combos finished | cut short | Healed/match |');
console.log(`|${'---|'.repeat(11)}`);
for (const c of CLASS_IDS) {
  const s = stats[c];
  const all = s.auto + s.skill + s.dot;
  console.log(`| ${c} | ${CLASSES[c].hp} | ${pct(s.wins, s.matches)} | ${Math.round((s.dealt / s.frames) * 3600)} | ${sec(s.deathFrames / Math.max(1, s.deaths))} s | `
    + `${pct(mean(s.burst), 1)} / ${pct(p95(s.burst), 1)} | ${pct(p95(s.hit), 1)} | ${pct(s.auto, all)} / ${pct(s.skill, all)} / ${pct(s.dot, all)} | `
    + `${pct(s.finished, s.started)} of ${(s.started / s.matches).toFixed(1)} | ${pct(s.broken, s.started)} | ${Math.round(s.healed / s.matches)} |`);
}
console.log('\nDefence, per match: ' + Object.entries(defense).map(([k, v]) => `${k} ${(v / total).toFixed(2)}`).join(', '));
console.log('\n| Row win rate | ' + CLASS_IDS.join(' | ') + ' |');
console.log(`|${'---|'.repeat(CLASS_IDS.length + 1)}`);
for (const a of CLASS_IDS) {
  console.log(`| ${a} | ${CLASS_IDS.map((b) => (a === b ? '-' : pct(wins[`${a} ${b}`] ?? 0, played[`${a} ${b}`]))).join(' | ')} |`);
}
