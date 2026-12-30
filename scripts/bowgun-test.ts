/** Bowgun checks: every skill does its job, traps work, removed skills stay removed. */
import { Match } from '../src/core/Match';
import { hotbar, makeLoadout, skillPool } from '../src/core/loadout';
import { SKILLS } from '../src/data/skills';
import type { SubId } from '../src/core/types';

let failed = 0;
const check = (name: string, ok: boolean, got?: unknown) => {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ` (got ${JSON.stringify(got)})`}`);
};
const idle = { left: false, right: false, block: false, pressed: [] as never[] };

/** Casts each skill on a still target and reports what happened. */
function cast(sub: SubId, id: string, distance = 250) {
  const loadout = { ...makeLoadout('bowgun', sub), combos: [] };
  const match = new Match({ ...loadout, hotbars: { [`bowgun+${sub}`]: [id] } }, makeLoadout('twohand', 'none'), 1);
  const [me, foe] = match.fighters;
  me.x = 200; foe.x = 200 + distance; me.autoCooldown = 999999;
  const hp = foe.hp, mp = me.mp;
  match.step([{ ...idle, pressed: ['slot0'] as never[] }, idle]);
  const spent = mp - me.mp;
  let trapped = false;
  for (let t = 0; t < 150; t++) { match.step([idle, idle]); trapped ||= match.echoes.some((e) => e.skill === id); }
  return { damage: hp - foe.hp, spent, trapped, me };
}

for (const sub of ['arrows', 'daggers', 'shield'] as const) {
  const pool = skillPool('bowgun', sub);
  check(`${sub}: no Godspeed Wield or Focus`, !pool.includes('godspeed_wield') && !pool.includes('focus'), pool);
  for (const id of pool.filter((i) => /bg_|hunt_|cross|parabola|vanquisher|kairiki|shield_/.test(i))) {
    const r = cast(sub, id);
    check(`${sub}: ${id} casts and spends MP`, r.spent > 0, r.spent);
    if (SKILLS[id].damage > 0) check(`${sub}: ${id} deals damage`, r.damage > 0, r.damage);
  }
  check(`${sub}: Multiple Hunt is on the default bar`, hotbar(makeLoadout('bowgun', sub)).some((i) => i.startsWith('hunt_')));
}
for (const distance of [150, 300, 440]) {
  const r = cast('arrows', 'parabola_cannon', distance);
  check(`Parabola Cannon at ${distance}: shot hits, then the trap bursts`, r.trapped && r.damage === 150, { damage: r.damage, trapped: r.trapped });
}
{
  const l = makeLoadout('bowgun', 'arrows');
  const make = (ids: string[]) => {
    const m = new Match({ ...l, combos: [], hotbars: { 'bowgun+arrows': ids } }, makeLoadout('twohand', 'none'), 1);
    const [me, foe] = m.fighters; me.x = 200; foe.x = 400; me.autoCooldown = 999999;
    const run = (slot: number | null, frames: number) => {
      for (let t = 0; t < frames; t++) m.step([{ ...idle, pressed: (t === 0 && slot !== null ? [`slot${slot}`] : []) as never[] }, idle]);
    };
    return { m, me, foe, run };
  };
  for (const id of ['cross_fire', 'bg_piercing']) {
    const dealt = [0, 320].map((wait) => {
      const { me, foe, run } = make([id]); const hp = foe.hp;
      run(0, 40);
      check(`${id}: first press charges and does not fire`, !!me.charging && foe.hp === hp, hp - foe.hp);
      me.autoCooldown = 999999; run(null, wait); run(0, 120);
      return hp - foe.hp;
    });
    check(`${id}: a full charge hits harder`, dealt[1] > dealt[0] && dealt[0] > 0, dealt);
  }
  const q = make(['quick_loader']); q.run(0, 40);
  check('Quick Loader starts Cross Fire with one charge', q.me.charging?.id === 'cross_fire' && q.me.charging.frames >= 30, q.me.charging);
  const [plain, hot] = [0, 6].map((heat) => {
    const { me, foe, run } = make(['vanquisher']); me.twin = true; me.heat = heat; me.autoCooldown = 999999;
    const hp = foe.hp; run(0, 150);
    return { damage: hp - foe.hp, heat: me.heat };
  });
  check('Vanquisher spends 5 Overheat for more damage', hot.damage > plain.damage && hot.heat === 1, [plain, hot]);
  const t = make(['twin_storm']); t.me.autoCooldown = 0; t.run(0, 400);
  check('Twin Storm: normal attacks build Overheat', t.me.twin && t.me.heat > 0, t.me.heat);
}
if (failed) throw new Error(`${failed} failed`);
console.log('failed 0');
