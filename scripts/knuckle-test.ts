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
const BAR = ['slide', 'rush', 'triple_kick', 'shell_break', 'sonic_wave', 'floating_kick', 'geyser_kick', 'energy_control', 'goliath_punch', 'chariot'];

/** `combos: false` makes every button cast only its own skill. */
function setup(x: number, foeX: number, combos = false, bar = BAR) {
  const loadout = makeLoadout('knuckle', 'none');
  loadout.hotbars = { [`${loadout.cls}+${loadout.sub}`]: bar };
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
  const slot = (id: string) => `slot${bar.indexOf(id)}` as Action;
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

const ASURA_BAR = ['asura_aura', 'rush', 'triple_kick', 'shell_break', 'slide', 'chariot'];
const auto = (s: ReturnType<typeof setup>) => { s.a.autoOn = true; };

// Strings that hold: a walking foe can no longer stroll out of Rush.
{
  const s = setup(300, 370);
  s.run(1, s.slot('rush'));
  // It starts walking once the first hit's flinch lets it.
  s.run(9);
  for (let i = 0; i < 60; i++) s.run(1, undefined, { right: true });
  const hits = s.events.filter((e) => e.type === 'hit').length;
  check('a foe walking away takes at least five of Rush\'s six hits', hits >= 5, hits);
}

// Pursuit Step: forward after a hit dashes back into reach, but not without one.
{
  const s = setup(300, 380);
  s.run(1, s.slot('shell_break'));
  s.run(48);
  s.b.x = s.a.x + 260;
  const from = s.a.x, mp = s.a.mp;
  const step = () => { s.match.step([{ ...idle(), right: true }, idle()]); };
  // The window has closed by now.
  step();
  check('no pursuit outside the window', s.a.action === null, s.a.action?.def.id);
  s.run(1);
  s.a.pursuit = 10;
  step();
  for (let i = 0; i < 20; i++) s.run(1);
  check('pursuit dashes about 180 px and costs MP', s.a.x - from > 150 && s.a.x - from < 200 && s.a.mp < mp, { moved: s.a.x - from, mp: mp - s.a.mp });
  const t = setup(300, 380);
  t.run(1, t.slot('shell_break'));
  t.run(14);
  check('a landed skill opens the window', t.a.pursuit > 0, t.a.pursuit);
}

// Abstract Step: dodge after the first hit and the ghost finishes the string.
{
  const s = setup(300, 370);
  s.run(1, s.slot('rush'));
  s.run(9);
  const before = s.b.hp, evasion = s.a.evasion;
  s.run(1, 'dodge');
  check('dodge mid-Rush leaves a ghost and spends a charge', !!s.a.ghost && s.a.dodge > 0 && s.a.evasion === evasion - 1, { ghost: !!s.a.ghost, evasion: s.a.evasion });
  s.run(60);
  const lost = before - s.b.hp;
  check('the ghost finishes at reduced damage and then leaves', lost > 0 && lost <= 5 * 22 * 0.6 + 1 && !s.a.ghost, lost);
  const q = setup(300, 370);
  q.run(1, q.slot('rush'));
  q.run(9);
  check('the step is offered once a hit lands', q.a.canAbstract);
  q.run(1, 'dodge');
  q.run(1, q.slot('shell_break'));
  check('a skill can be cast at once after stepping out', q.a.action?.def.id === 'shell_break' && q.a.dodge === 0 && !q.a.invulnerable, { action: q.a.action?.def.id, dodge: q.a.dodge });
  q.run(200);
  check('the step is back within 3 s', !q.a.cooldowns.abstract_step, q.a.cooldowns.abstract_step);
  const d = setup(300, 370);
  d.run(1, 'dodge');
  d.run(1, d.slot('shell_break'));
  check('an ordinary dodge still has to finish', d.a.action === null && d.a.dodge > 0, d.a.action?.def.id);
  const t = setup(300, 600);
  t.run(1, t.slot('rush'));
  t.run(12);
  t.run(1, 'dodge');
  check('a whiffed string cannot be abandoned', !t.a.ghost && t.a.action?.def.id === 'rush', t.a.action?.def.id);
}

// Chariot: charge, release, break, Fear.
{
  const tap = setup(300, 700);
  tap.run(1, tap.slot('chariot'));
  tap.run(10);
  tap.run(1, tap.slot('chariot'));
  let released = -1;
  for (let i = 0; i < 80; i++) { tap.run(1); if (released < 0 && tap.a.action?.def.id === 'chariot_release') released = i; }
  check('an early second press releases at the minimum charge', released >= 25 && released < 40, released);
  check('a tap reaches 400 px for its base damage', Math.abs((tap.b.def.hp - tap.b.hp) - 70) <= 1, tap.b.def.hp - tap.b.hp);
  check('a tap brings no Fear', tap.b.fear.immune === 0);
  const full = setup(300, 860);
  full.run(1, full.slot('chariot'));
  full.run(130);
  check('a full charge reaches 560 px, hits for 130 and brings Fear', Math.abs((full.b.def.hp - full.b.hp) - 130) <= 1 && full.b.fear.immune > 0, { lost: full.b.def.hp - full.b.hp, fear: full.b.fear });
  full.run(1, undefined, { pressed: ['slot0'] });
  check('the feared foe\'s next attack starts late', (full.b.action?.delay ?? 0) > 0, full.b.action?.delay);
  const hit = setup(300, 370);
  const mp = hit.a.mp;
  hit.run(1, hit.slot('chariot'));
  hit.run(5);
  hit.b.autoOn = true;
  hit.run(20);
  check('any clean hit breaks the charge and the MP is gone', hit.a.action?.def.channel === undefined && hit.a.mp < mp - 15, { action: hit.a.action?.def.id, mp: hit.a.mp });
}

// Asura: toggle, phantom arm, strain, and the barrage once it is off.
{
  const s = setup(300, 370, false, ASURA_BAR);
  s.run(1, s.slot('asura_aura'));
  s.run(10);
  check('Asura turns on and is briefly invulnerable', !!s.a.asura && s.a.invulnerable, { asura: s.a.asura });
  s.run(30);
  const mp = s.a.mp;
  auto(s);
  const before = s.b.hp;
  s.run(20);
  const dealt = before - s.b.hp;
  check('autos gain a phantom arm hit and restore no MP', Math.abs(dealt - (Math.round(24 * 1.1) + Math.round(24 * 0.35))) <= 1 && s.a.mp - mp < 3, { dealt, mp: s.a.mp - mp });
  s.a.autoOn = false;
  s.run(60);
  s.run(1, s.slot('asura_aura'));
  s.run(30);
  check('using it again ends it into the barrage state, on cooldown', !s.a.asura && !!s.a.release && s.a.cooldowns.asura_aura > 1100, { release: s.a.release, cd: s.a.cooldowns.asura_aura });
  s.b.x = s.a.x + 70;
  const hits = s.events.length, hp = s.b.hp;
  s.a.autoOn = true;
  s.run(40);
  const n = s.events.slice(hits).filter((e) => e.type === 'hit').length;
  check('a released auto attack sends a barrage of fists', n === 9 && hp - s.b.hp === 24 + 8 * 4, { n, lost: hp - s.b.hp });
  check('fists never take control away', s.b.posture < 10, s.b.posture);
  s.run(400);
  check('the barrage state runs out', !s.a.release, s.a.release);
  const t = setup(300, 370, false, ASURA_BAR);
  t.run(1, t.slot('asura_aura'));
  t.run(30);
  const hp0 = t.a.hp;
  for (let i = 0; i < 6 && t.a.asura; i++) { t.a.mp = 110; t.run(1, t.slot('shell_break')); t.run(45); }
  check('strain costs HP and ends the stance', !t.a.asura && t.a.hp < hp0 && t.a.release?.strain === 6, { asura: t.a.asura, lost: hp0 - t.a.hp, release: t.a.release });
}

console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
