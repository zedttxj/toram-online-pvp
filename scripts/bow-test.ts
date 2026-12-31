/**
 * Bow (issue #82) rule checks. Run: npm run test:bow
 */
import { aiCombos, hotbar, makeLoadout, skillPool } from '../src/core/loadout';
import { chargeLevel, Match } from '../src/core/Match';
import type { InputFrame } from '../src/core/types';
import { SKILLS } from '../src/data/skills';
import { FLOOR_Y } from '../src/config';

let failed = 0;
const LEVELS = SKILLS.bow_cross_fire.charged!.levels;
const ok = (pass: boolean, what: string) => {
  console.log(pass ? 'PASS' : 'FAIL', what);
  if (!pass) failed++;
};
const idle = (pressed: string[] = [], held: Partial<InputFrame> = {}) => ({ left: false, right: false, block: false, pressed, ...held }) as InputFrame;

/** Bow on the left against a dummy Two-Hand Sword `gap` pixels away. No combos, no auto. */
function setup(gap = 250, dummy = true) {
  const a = makeLoadout('marksman', 'arrows');
  a.combos = [];
  const b = makeLoadout('twohand', 'none');
  b.combos = [];
  const m = new Match(a, b, 5, dummy ? { competitive: false, dummy: { infiniteHealth: true } } : { competitive: true });
  const [bow, foe] = m.fighters;
  bow.x = 300;
  foe.x = 300 + gap;
  bow.autoOn = foe.autoOn = false;
  const bar = hotbar(a);
  const slot = (id: string) => `slot${bar.indexOf(id)}`;
  let damage: number[] = [];
  const run = (frames: number, mine = idle(), theirs = idle(), each?: (i: number) => void) => {
    for (let i = 0; i < frames; i++) {
      each?.(i);
      m.step([i === 0 ? mine : { ...mine, pressed: [] }, i === 0 ? theirs : { ...theirs, pressed: [] }]);
      for (const e of m.events.splice(0)) if (e.type === 'hit' && e.target === 1) damage.push(e.amount);
    }
  };
  const use = (id: string, frames = 120, held: Partial<InputFrame> = {}) => run(frames, idle([slot(id)], held));
  const take = () => { const d = damage; damage = []; return d; };
  return { m, bow, foe, run, use, take, slot };
}

{
  const pool = skillPool('marksman', 'arrows');
  ok(['pierce_shot', 'retrograde_shot', 'bow_cross_fire', 'volley', 'snipe', 'satellite_arrow', 'decoy_shot', 'vertical_air']
    .every((id) => pool.includes(id) && hotbar(makeLoadout('marksman', 'arrows')).includes(id)), 'all eight Bow skills are on the default hotbar');
  ok(SKILLS.volley.name === 'Arrow Rain', 'the old volley id is Arrow Rain, so saved combos load');
}
{
  const t = setup(280);
  t.bow.mp = 0;
  t.run(60, idle(['auto']));
  const d = t.take();
  ok(d.length === 1 && d[0] === 16, `normal arrow hits once at 280 px ${d}`);
  ok(t.bow.mp >= 10, `and restores MP (${t.bow.mp.toFixed(1)})`);
  const far = setup(600);
  far.run(90, idle(['auto']));
  ok(far.take().length === 0, 'it fades before 600 px');
}
{
  const t = setup(200);
  const x = t.bow.x;
  t.use('retrograde_shot', 60);
  ok(x - t.bow.x > 90 && x - t.bow.x < 140, `Retrograde slides back ${Math.round(x - t.bow.x)} px`);
  ok(t.foe.marked > 0 && t.take()[0] === 50, 'and marks the foe without boosting itself');
  t.use('pierce_shot', 60);
  ok(t.take()[0] === Math.round(83 * 1.1), 'a marked foe takes +10% from the next arrow');
  const hold = setup(200);
  const hx = hold.bow.x;
  hold.use('retrograde_shot', 30, { right: true });
  ok(Math.abs(hold.bow.x - hx) < 1, 'holding forward keeps the Bow in place');
}
{
  const t = setup(400);
  const mp = t.bow.mp;
  t.use('bow_cross_fire', 40);
  ok(!!t.bow.charging && chargeLevel(t.bow) === 0 && mp - t.bow.mp <= 20 && mp - t.bow.mp > 15, 'first cast charges and costs 20 MP');
  const before = t.bow.mp;
  t.use('bow_cross_fire', 10);
  ok(!t.bow.action && !!t.bow.charging && t.bow.mp >= before, 'at level 0 a second press does nothing');
  t.run(LEVELS[0]);
  ok(chargeLevel(t.bow) === 1, 'level 1');
  t.run(LEVELS[2]);
  ok(chargeLevel(t.bow) === 3, 'level 3 is the maximum');
  const full = t.bow.mp;
  t.use('bow_cross_fire', 80);
  ok(t.take()[0] === 220 && !t.bow.charging && t.bow.mp >= full, 'release deals 220, spends the charge, costs nothing');
}
{
  const t = setup(80, false);
  t.use('bow_cross_fire', 30);
  t.foe.autoOn = false;
  t.run(30, idle(), idle(['auto']));
  ok(t.bow.charging === null, 'a hit at level 0 removes the charge');
  const u = setup(80, false);
  u.use('bow_cross_fire', 30);
  u.run(LEVELS[1]);
  u.run(30, idle(), idle(['auto']));
  ok(u.bow.charging?.stopped === true && chargeLevel(u.bow) === 2, 'a hit later freezes the level');
  u.run(400);
  ok(chargeLevel(u.bow) === 2, 'and it stays frozen');
}
{
  const t = setup(250);
  t.use('volley', 200);
  ok(t.take().length === 5, 'Arrow Rain lands five hits on a foe who stays');
  const u = setup(250);
  u.use('volley', 30);
  u.foe.x += 200;
  u.run(120);
  ok(u.take().length === 0, 'and none on one who leaves');
}
{
  const t = setup(250);
  t.use('satellite_arrow', 200);
  ok(t.take().length === 3, 'Satellite Arrow strikes three times');
  const u = setup(250);
  const press = idle([u.slot('satellite_arrow')]);
  // Walks back and forth all the way through.
  for (let i = 0; i < 200; i++) {
    const right = Math.floor(i / 45) % 2 === 0;
    u.run(1, i === 0 ? press : idle(), idle([], { right, left: !right }));
  }
  ok(u.take().length < 3, 'a moving foe can avoid strikes');
}
{
  const t = setup(400);
  t.use('snipe', 100);
  ok(t.take()[0] === 100 && t.foe.armorBroken > 0, 'Snipe hits from 400 px and breaks armor');
  const u = setup(80, false);
  const mp = u.bow.mp;
  u.use('snipe', 10);
  u.bow.immune.flinch = 999;
  u.run(30, idle(), idle(['auto']));
  ok(!u.bow.action && u.bow.mp < mp, 'any hit cancels the aim, even one that cannot flinch; MP stays spent');
}
{
  const t = setup(400);
  t.use('decoy_shot', 60);
  ok(t.m.decoys.length === 1, 'the decoy is placed');
  t.use('decoy_shot', 60);
  ok(t.m.decoys.length === 1, 'only one at a time');
  t.take();
  t.run(130);
  ok(t.take().some((d) => d === 8), 'it shoots');
  t.use('bow_cross_fire', 30);
  t.run(LEVELS[0]);
  t.take();
  t.use('bow_cross_fire', 80);
  const d = t.take();
  ok(d.includes(100) && d.includes(40), `it adds a line to Cross Fire ${d}`);
  t.run(500);
  ok(t.m.decoys.length === 0, 'it expires');
  const u = setup(500, false);
  u.use('decoy_shot', 60);
  u.foe.x = u.m.decoys[0].x + 60;
  u.foe.facing = -1;
  u.run(40, idle(), idle(['auto']));
  ok(u.m.decoys.length === 0, 'a melee swing breaks it');
}
{
  for (const [gap, hits] of [[100, 1], [220, 2], [420, 3]]) {
    const t = setup(gap);
    const x = t.bow.x;
    let top = FLOOR_Y;
    let safe = 0;
    t.run(120, idle([t.slot('vertical_air')]), idle(), () => {
      top = Math.min(top, t.bow.y);
      if (t.bow.invulnerable) safe++;
    });
    const d = t.take();
    ok(d.length === hits, `Vertical Air from ${gap} px lands ${hits} (${d.length})`);
    ok(FLOOR_Y - top > 80 && t.bow.x < x && safe >= 17 && safe <= 19 && t.bow.grounded, `leaps ${Math.round(FLOOR_Y - top)} px, ${safe}f safe`);
  }
}
{
  // Line shots can be jumped.
  for (const id of ['pierce_shot', 'snipe', 'bow_cross_fire']) {
    const t = setup(420);
    if (id === 'bow_cross_fire') { t.use('bow_cross_fire', 30); t.run(LEVELS[0]); t.take(); }
    const shot = id === 'bow_cross_fire' ? SKILLS.bow_cross_fire_release : SKILLS[id];
    const lead = Math.round(shot.startup + 350 / shot.projectile!.speed) - 16;
    let jumped = false;
    for (let i = 0; i < 120; i++) {
      t.run(1, i === 0 ? idle([t.slot(id)]) : idle(), !jumped && i >= lead ? (jumped = true, idle(['jump'])) : idle());
    }
    ok(t.take().length === 0, `${id} can be jumped`);
  }
}
// Interactions with other systems.
{
  // Katana parries an arrow and sends it back.
  const a = makeLoadout('marksman', 'arrows'); a.combos = [];
  const b = makeLoadout('katana', 'daggers'); b.combos = [];
  const m = new Match(a, b, 5);
  const [bow, kat] = m.fighters;
  bow.x = 300; kat.x = 480; bow.autoOn = kat.autoOn = false;
  const zantei = `slot${hotbar(b).indexOf('zantei')}`;
  m.step([idle(['auto']), idle()]);
  for (let i = 0; i < 90; i++) m.step([idle(), i === 8 ? idle([zantei]) : idle()]);
  ok(kat.deflects === 1 && bow.hp < bow.def.hp && kat.hp === kat.def.hp, 'a parried arrow flies back at the Bow');
}
{
  // A raised shield stops an arrow from the front but not rain from above.
  const t = setup(250, false);
  t.run(200, idle([t.slot('volley')]), idle([], { block: true }));
  ok(t.take().length === 5, 'Arrow Rain lands on a blocking foe');
}
{
  // Bow against Bow: each decoy and mark belongs to its owner.
  const a = makeLoadout('marksman', 'arrows'); a.combos = [];
  const m = new Match(a, a, 5);
  const [x, y] = m.fighters;
  x.autoOn = y.autoOn = false;
  const decoy = `slot${hotbar(a).indexOf('decoy_shot')}`;
  for (let i = 0; i < 60; i++) m.step([i ? idle() : idle([decoy]), i ? idle() : idle([decoy])]);
  ok(m.decoys.length === 2, 'both Bows can hold one decoy each');
  for (let i = 0; i < 200; i++) m.step([i % 50 ? idle() : idle(['auto']), idle()]);
  ok(!m.decoys.some((d) => d.owner === 1), 'arrows break the enemy decoy');
  const rain = `slot${hotbar(a).indexOf('volley')}`;
  for (let i = 0; i < 60; i++) m.step([idle(), i ? idle() : idle([decoy])]);
  const [theirs] = m.decoys.filter((d) => d.owner === 1);
  y.x = theirs.x;
  for (let i = 0; i < 120; i++) m.step([i ? idle() : idle([rain]), idle()]);
  ok(!m.decoys.some((d) => d.owner === 1), 'Arrow Rain breaks an enemy decoy');
  x.hp = 0;
  m.step([idle(), idle()]);
  ok(m.winner === 1, 'and the match still ends normally');
}
ok(aiCombos('marksman', 'arrows').length >= 4, 'the AI has Bow presets');
console.log('failed', failed);
process.exitCode = failed ? 1 : 0;
