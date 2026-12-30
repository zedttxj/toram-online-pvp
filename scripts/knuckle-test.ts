/** Headless checks of the Knuckles class (#96). Run with `npm run test:knuckle`. */
import { makeLoadout } from '../src/core/loadout';
import { Match } from '../src/core/Match';
import type { Action, GameEvent, InputFrame } from '../src/core/types';
import { SKILLS } from '../src/data/skills';

let failed = 0;
const check = (name: string, ok: boolean, got: unknown = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ` (got ${JSON.stringify(got)})`}`);
};
const idle = (): InputFrame => ({ left: false, right: false, block: false, pressed: [] });
const BAR = ['slide', 'rush', 'triple_kick', 'shell_break', 'sonic_wave', 'floating_kick', 'geyser_kick', 'energy_control', 'goliath_punch'];

/** `combos: false` makes every button cast only its own skill. */
function setup(x: number, foeX: number, combos = false) {
  const loadout = makeLoadout('knuckle', 'none');
  loadout.hotbars = { 'knuckle:none': BAR };
  if (!combos) loadout.combos = [];
  const match = new Match(loadout, makeLoadout('sword', 'none'), 1, { competitive: false });
  const [a, b] = match.fighters;
  (match as any).random = () => 0.99;
  a.autoOn = b.autoOn = false;
  a.x = x;
  b.x = foeX;
  const events: (GameEvent & { at: number })[] = [];
  let frame = 0;
  const run = (frames: number, p?: Action, foe: Partial<InputFrame> = {}) => {
    for (let i = 0; i < frames; i++) {
      match.step([{ ...idle(), pressed: i === 0 && p ? [p] : [] }, { ...idle(), ...foe, pressed: i === 0 ? (foe.pressed ?? []) : [] }]);
      for (const e of match.events.splice(0)) events.push({ ...e, at: frame });
      frame++;
    }
  };
  const slot = (id: string) => `slot${BAR.indexOf(id)}` as Action;
  return { match, a, b, run, slot, events };
}

// Slide closes distance, stops in front of the target and never passes through.
for (const gap of [150, 250, 350]) {
  const { a, b, run, slot } = setup(300, 300 + gap);
  run(1, slot('slide'));
  const xs: number[] = [];
  for (let i = 0; i < 40; i++) { run(1); xs.push(a.x); }
  const left = b.x - a.x;
  check(`slide from ${gap} stops in front, at striking distance`, left > 40 && left < 95, left);
  const steps = xs.slice(1).map((v, i) => v - xs[i]);
  const peak = Math.max(...steps);
  check(`slide from ${gap} accelerates rather than jumping`, steps.filter((s) => s > 1).length >= 8 && peak < gap * 0.25, { peak, steps: steps.filter((s) => s > 1).length });
}

// Every attack lands all of its hits from its normal range.
for (const [id, gap] of [['rush', 70], ['triple_kick', 80], ['shell_break', 70], ['sonic_wave', 250], ['floating_kick', 120], ['geyser_kick', 75], ['goliath_punch', 90]] as const) {
  const { b, run, slot, events } = setup(300, 300 + gap);
  const before = b.hp;
  run(1, slot(id));
  run(160);
  const def = SKILLS[id];
  const hits = events.filter((e) => e.type === 'hit').length;
  check(`${id} lands ${def.hits} hit(s)`, b.hp < before && hits >= def.hits, { hits, lost: before - b.hp });
}

// The default chain seen in the footage connects from long range.
{
  const { b, run, events, match } = setup(300, 620, true);
  const before = b.hp;
  run(1, 'slot0');
  const casts: string[] = [];
  for (let i = 0; i < 420; i++) {
    run(1);
    const id = match.fighters[0].action?.def.id;
    if (id && casts.at(-1) !== id) casts.push(id);
  }
  check('combo 1 runs slide, rush, geyser kick, goliath punch', casts.join() === 'slide,rush,geyser_kick,goliath_punch', casts);
  console.log(`     combo damage ${Math.round(before - b.hp)}, hit events ${events.filter((e) => e.type === 'hit').length}`);
}

// Energy Control answers a hit with the counter.
{
  const { a, b, run, slot, match } = setup(300, 370);
  const before = a.hp;
  const foeBefore = b.hp;
  run(1, slot('energy_control'));
  run(1, undefined, { pressed: ['slot0'] });
  let countered = false;
  for (let i = 0; i < 120; i++) { run(1); if (match.fighters[0].action?.def.id === 'energy_counter') countered = true; }
  check('energy control counters a melee hit and takes no damage', countered && a.hp === before && b.hp < foeBefore, { countered, lost: before - a.hp, dealt: foeBefore - b.hp });
}

console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
