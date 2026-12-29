/**
 * How long each Two-Hand Sword action takes, with and without Swift (issue #86). Run:
 *   npx esbuild scripts/ths-frames.ts --bundle --platform=node --outfile=/tmp/frames.js && node /tmp/frames.js
 */
import { hotbar, makeLoadout } from '../src/core/loadout';
import { Match } from '../src/core/Match';
import type { InputFrame, TagId } from '../src/core/types';
import { SKILLS } from '../src/data/skills';

const idle: InputFrame = { left: false, right: false, block: false, pressed: [] };
const IDS = ['cleaver', 'hammer_slam', 'lunar_slash', 'sonic_blade', 'storm_blaze', 'meteor_breaker'];

/** Runs a two-skill combo on a dummy and times the second skill in real ticks. */
function time(id: string, tag: TagId) {
  const opener = id === 'storm_blaze' ? 'cleaver' : 'storm_blaze';
  const base = makeLoadout('twohand', 'none');
  const combos = [{ ...base.combos[0], enabled: true, role: undefined, slots: [{ skill: opener, tag: 'none' as const }, { skill: id, tag }] }];
  const bar = [opener, id];
  const loadout = { ...base, combos, hotbars: { 'twohand:none': bar } };
  const m = new Match(loadout, makeLoadout('sword', 'knuckles'), 1);
  const [f, foe] = m.fighters;
  f.autoOn = foe.autoOn = false;
  f.x = 400;
  foe.x = 480;
  let total = 0;
  let invulnerable = 0;
  let firstHit = 0;
  let hits = 0;
  let damage = 0;
  const press = `slot${hotbar(loadout).indexOf(opener)}` as const;
  for (let tick = 0; tick < 600; tick++) {
    foe.x = f.x + 80 * f.facing;
    foe.posture = 0;
    for (const k of ['flinch', 'stun', 'tumble'] as const) foe.immune[k] = 999;
    const frozen = m.hitstop > 0;
    m.step([{ ...idle, pressed: tick === 0 ? [press] : [] }, idle]);
    const inSecond = f.action?.def.id === id;
    if (inSecond && !frozen) {
      total++;
      if (f.invulnerable) invulnerable++;
    }
    for (const e of m.events.splice(0)) {
      if (e.type === 'hit' && e.src.skill === id) {
        hits++;
        damage += e.amount;
        firstHit ||= total;
      }
    }
  }
  return { total, firstHit, hits, damage: Math.round(damage), invulnerable };
}

console.log('| Skill | Ticks | With Swift | First hit | With Swift | Hits | Damage | I-frames | With Swift |');
console.log(`|${'---|'.repeat(9)}`);
for (const id of IDS) {
  const a = time(id, 'none');
  const b = time(id, 'swift');
  console.log(`| ${SKILLS[id].name} | ${a.total} | ${b.total} | ${a.firstHit} | ${b.firstHit} | ${a.hits} / ${b.hits} | ${a.damage} / ${b.damage} | ${a.invulnerable} | ${b.invulnerable} |`);
}
