/**
 * AI matchup report. Run:
 *   npx esbuild scripts/matchup.ts --bundle --platform=node --outfile=/tmp/matchup.js && node /tmp/matchup.js
 */
import { canEquip, hotbar, makeLoadout } from '../src/core/loadout';
import { Match } from '../src/core/Match';
import type { ClassId, InputFrame, SubId } from '../src/core/types';
import { AIController } from '../src/input/AIController';
import type { Controller } from '../src/input/Controller';

/** Frames before the reactive bot notices an attack: about a quarter of a second. */
const REACTION = 15;

/** The game AI, except that it answers a wind-up it has had time to see. Test use only. */
class Reactive implements Controller {
  private seen = 0;
  constructor(private readonly ai: AIController) {}
  read(m: Match, self: 0 | 1): InputFrame {
    const me = m.fighters[self];
    const foe = m.fighters[1 - self];
    const base = this.ai.read(m, self);
    const winding = (!!foe.action && foe.action.def.damage > 0 && foe.action.frame < foe.action.def.startup)
      || ((foe as { autoWait?: number }).autoWait ?? 0) > 0;
    const near = Math.abs(foe.x - me.x) < 200;
    this.seen = winding && near ? this.seen + 1 : 0;
    if (this.seen !== REACTION || me.action || me.stun > 0) return base;
    // Parry if it can be paid for, otherwise dodge.
    const parry = hotbar(me.loadout).indexOf('zantei');
    return { left: false, right: false, block: false, pressed: [parry >= 0 && me.mp >= 18 ? `slot${parry}` : 'dodge'] };
  }
  destroy(): void {}
}

const SUB_FOR: Record<ClassId, SubId> = {
  knuckle: 'arrows',
  katana: 'daggers', sword: 'knuckles', twohand: 'none', halberd: 'daggers', mage: 'knuckles', marksman: 'arrows',
};

function series(a: ClassId, b: ClassId, seeds: number, reactive = false) {
  const side = () => ({ wins: 0, dealt: 0, uses: 0, landed: 0, evades: 0, parries: 0, outOfRange: 0 });
  const stats = [side(), side()];
  let frames = 0;
  let matches = 0;
  for (let seed = 1; seed <= seeds; seed++) {
    // Each seed is played from both sides.
    for (const flip of [false, true]) {
      let s = seed * 7919 + (flip ? 1 : 0);
      const rng = () => (s = (s * 48271) % 2147483647) / 2147483647;
      const kit = flip ? [b, a] : [a, b];
      const m = new Match(makeLoadout(kit[0], SUB_FOR[kit[0]]), makeLoadout(kit[1], SUB_FOR[kit[1]]), seed);
      const bots: Controller[] = [new AIController(rng), new AIController(rng)];
      if (reactive) bots[flip ? 1 : 0] = new Reactive(bots[flip ? 1 : 0] as AIController);
      const who = (i: number) => stats[flip ? 1 - i : i];
      const open: (null | { action: object; hit: boolean })[] = [null, null];
      while (m.winner === null) {
        m.step([bots[0].read(m, 0), bots[1].read(m, 1)]);
        for (const i of [0, 1] as const) {
          const act = m.fighters[i].action;
          if (act && act.def.damage > 0 && open[i]?.action !== act) {
            open[i] = { action: act, hit: false };
            who(i).uses++;
          }
          const range = m.fighters[i].def.autoRange;
          if (Math.abs(m.fighters[0].x - m.fighters[1].x) > range) who(i).outOfRange++;
        }
        for (const e of m.events.splice(0)) {
          if (e.type === 'hit') {
            const use = open[e.src.id];
            if (e.src.skill && use && !use.hit) {
              use.hit = true;
              who(e.src.id).landed++;
            }
          }
          if (e.type === 'deflect') who(e.src.id).parries++;
          if (e.type === 'tag' && e.text === 'EVADE') who(Math.abs(e.x - m.fighters[0].x) < 1 ? 0 : 1).evades++;
        }
      }
      matches++;
      frames += 99 * 60 - m.timeLeft;
      if (m.winner !== 'draw') who(m.winner).wins++;
      for (const i of [0, 1] as const) who(i).dealt += m.fighters[i].damageDealt;
    }
  }
  return { matches, frames, stats };
}

const pct = (n: number, d: number) => `${((100 * n) / Math.max(1, d)).toFixed(1)}%`;

for (const reactive of [false, true]) {
  const { matches, frames, stats: [k, t] } = series('katana', 'twohand', 200, reactive);
  console.log(`\n## Katana vs Two-Hand Sword, ${reactive ? 'reactive Katana' : 'game AI'} (${matches} matches)`);
  console.log(`Average length: ${(frames / matches / 60).toFixed(1)} s`);
  for (const [name, s] of [['Katana', k], ['Two-Hand', t]] as const) {
    console.log(`${name}: wins ${pct(s.wins, matches)}, damage ${Math.round(s.dealt / matches)}, skill hit rate ${pct(s.landed, s.uses)}, `
      + `missed ${((s.uses - s.landed) / matches).toFixed(1)}/match, dodges ${(s.evades / matches).toFixed(2)}, parries ${(s.parries / matches).toFixed(2)}, `
      + `out of own range ${pct(s.outOfRange, frames)}`);
  }
}

const classes: ClassId[] = ['katana', 'sword', 'twohand', 'halberd', 'mage', 'marksman'];
console.log('\n## Row win rate, game AI, 80 matches per pair');
console.log(`| | ${classes.join(' | ')} |`);
console.log(`|${'---|'.repeat(classes.length + 1)}`);
for (const a of classes) {
  const row = classes.map((b) => {
    if (a === b || !canEquip(a, SUB_FOR[a])) return '-';
    const r = series(a, b, 40);
    return pct(r.stats[0].wins, r.matches);
  });
  console.log(`| ${a} | ${row.join(' | ')} |`);
}
