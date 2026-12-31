/** Bowgun QA probe (#84). Observes behaviour; it changes no game code. */
import { Match } from '../../../src/core/Match';
import { makeLoadout, skillPool, hotbar } from '../../../src/core/loadout';
import { SKILLS } from '../../../src/data/skills';

const none = () => ({ left: false, right: false, block: false, pressed: [] as any[] });
const log = (k: string, v: unknown) => console.log(k.padEnd(46), JSON.stringify(v));
function setup(sub: 'daggers' | 'arrows' | 'shield' = 'arrows', gap = 200, combos: any[] = []) {
  const m = new Match({ ...makeLoadout('bowgun', sub), combos }, makeLoadout('twohand', 'none'), 1, { competitive: true } as any);
  const [a, b] = m.fighters as any[];
  a.autoOn = b.autoOn = false; a.x = 300; b.x = 300 + gap; b.hp = 99999; b.guard = 0;
  const run = (n: number, p1: (i: number) => object = () => ({})) => { for (let i = 0; i < n; i++) m.step([{ ...none(), ...p1(i) }, none()]); };
  const cast = (id: string) => { a.queue = []; return (m as any).startSkill(a, { skill: id, tag: 'none' }, 0) as boolean; };
  const press = (id: string) => (m as any).useSkill(a, id);
  const foeHits = (damage = 30, stun = 20) => (m as any).resolve(b, a, { damage, posture: 0, stun, knockback: 0, pierce: true, breaksBlock: false, armorBreak: 0, lifesteal: 0, src: { id: 1, cls: 'twohand', skill: null, smite: false } });
  return { m, a, b, run, cast, press, foeHits };
}
const dealt = (b: any) => 99999 - b.hp;

for (const sub of ['daggers', 'arrows', 'shield'] as const) {
  const l = makeLoadout('bowgun', sub);
  log(`[matrix] ${sub} pool`, skillPool('bowgun', sub).filter((s) => /hunt|shield|cross|twin|vanq|para|pierc|loader|kairiki/.test(s)));
  log(`[matrix] ${sub} default hotbar`, hotbar(l));
}
// Damage, MP and movement of every attack at several distances.
for (const [sub, id] of [['daggers', 'hunt_dagger'], ['arrows', 'hunt_arrow'], ['shield', 'hunt_shield'], ['shield', 'shield_cannon'], ['arrows', 'vanquisher'], ['arrows', 'parabola_cannon']] as const) {
  const rows = [40, 120, 300, 440, 600].map((gap) => { const s = setup(sub, gap); const mp = s.a.mp; s.cast(id); s.run(240); return [gap, dealt(s.b), mp - s.a.mp, Math.round(s.a.x - 300)]; });
  log(`[range] ${id} [gap,dmg,mp,moved]`, rows);
}
// Charged skills: every level.
for (const [id, levels] of [['cross_fire', 5], ['bg_piercing', 3]] as const) {
  const rows = [];
  for (let level = 0; level <= levels; level++) {
    const s = setup(); s.cast(id); const at = level ? SKILLS[id].charged!.levels[level - 1] : 0;
    s.run(SKILLS[id].startup + at + 12); const mp = s.a.mp; s.press(id); s.run(200);
    rows.push([level, s.a.released, dealt(s.b), Math.round(mp - s.a.mp)]);
  }
  log(`[charge] ${id} [held,released,dmg,mp]`, rows);
}
// Invulnerable action frames per cast.
for (const id of ['cross_fire', 'cross_fire_release', 'bg_piercing_release', 'vanquisher', 'hunt_dagger']) {
  const s = setup(); s.a.queue = []; (s.m as any).startSkill(s.a, { skill: id, tag: 'none' }, 0);
  const safe = new Set<number>(); for (let i = 0; i < 200; i++) { s.run(1); if (s.a.invulnerable) safe.add(s.a.action.frame); }
  log(`[iframes] ${id}`, safe.size ? [Math.min(...safe), Math.max(...safe)] : 'none');
}
// Charge handling.
{ const s = setup(); s.cast('cross_fire'); s.run(100); const before = s.a.charging; const f = before?.frames; s.cast('bg_piercing'); s.run(30);
  log('[charge] Cross Fire charged, then Piercing', { before: ['cross_fire', f], after: s.a.charging?.id, framesNow: s.a.charging?.frames }); }
{ const s = setup(); s.cast('bg_piercing'); s.run(100); s.cast('quick_loader'); s.run(30); log('[charge] Piercing charged, then Quick Loader', s.a.charging); }
{ const s = setup(); s.cast('cross_fire'); s.run(30); s.foeHits(); log('[charge] Cross Fire hit before level 1', s.a.charging); }
{ const s = setup(); s.cast('cross_fire'); s.run(100); s.foeHits(); log('[charge] Cross Fire hit after level 2', s.a.charging); }
{ const s = setup(); s.cast('cross_fire'); s.run(20); s.run(1, () => ({ pressed: ['jump'] })); s.run(40, () => ({ right: true })); log('[charge] kept through jump and walking', s.a.charging?.frames > 40); }
{ const s = setup(); s.cast('cross_fire_release'); s.run(3); s.foeHits(); s.run(200); log('[interrupt] release hit in startup: dmg, mp', [dealt(s.b), s.a.mp]); }
{ const s = setup(); s.run(1, () => ({ pressed: ['slot1'] })); s.run(3); s.run(1, () => ({ pressed: ['slot1'] })); s.run(200); log('[repeat] tap twice 4 frames apart: charging, dmg', [s.a.charging?.id ?? null, dealt(s.b)]); }
{ const s = setup(); s.run(1, () => ({ pressed: ['slot1'] })); s.run(17); s.run(1, () => ({ pressed: ['slot1'] })); s.run(200); log('[repeat] tap again near end of cast: charging, dmg', [s.a.charging?.id ?? null, dealt(s.b)]); }
// Twin Storm and Overheat.
{ const s = setup('arrows', 700); s.cast('twin_storm'); s.run(40); s.a.autoOn = true; s.run(300); log('[heat] autos at a foe out of range: heat', s.a.heat); }
{ const s = setup('arrows', 150); s.cast('twin_storm'); s.run(40); s.a.autoOn = true; s.run(900); log('[heat] autos in range: heat (max 10)', s.a.heat);
  s.a.autoOn = false; s.run(60); const h = s.a.heat; s.foeHits(10, 45); s.run(1); log('[heat] long stun: twin, heat before/after', [s.a.twin, h, s.a.heat]); }
{ const s = setup(); s.cast('twin_storm'); s.run(40); s.a.heat = 8; s.a.mp = 10; const ok = s.cast('twin_storm'); log('[heat] switch off with 10 MP: accepted', ok); }
for (const [heat, buff] of [[0, false], [5, false], [0, true], [5, true], [10, false]] as const) {
  const s = setup(); s.a.twin = heat > 0; s.a.heat = heat; if (buff) { s.cast('kairiki_ranshin'); s.run(40); } s.a.mp = 110; s.cast('vanquisher'); s.run(200);
  log(`[vanq] heat ${heat} buff ${buff}: dmg,heat,buffLeft,mp`, [Math.round(dealt(s.b)), s.a.heat, s.a.aura.frames > 0, Math.round(s.a.mp)]);
}
{ const s = setup(); s.a.twin = true; s.a.heat = 5; s.cast('vanquisher'); s.run(20); s.foeHits(); s.run(100); log('[interrupt] Vanquisher broken in windup: heat,mp', [s.a.heat, Math.round(s.a.mp)]); }
// Resources.
for (const id of ['cross_fire', 'vanquisher', 'hunt_arrow', 'parabola_cannon']) { const s = setup(); s.a.mp = 5; const ok = s.cast(id); log(`[mp] ${id} with 5 MP: accepted, mp`, [ok, s.a.mp]); }
{ const s = setup(); s.cast('cross_fire'); s.run(60); s.a.mp = 0; s.press('cross_fire'); log('[mp] release with 0 MP', s.a.action?.def.id ?? null); }
// Combos.
{ const combo = (ids: string[]) => [{ id: 1, enabled: true, slots: ids.map((skill) => ({ skill, tag: 'none' })) }];
  for (const ids of [['cross_fire', 'hunt_arrow'], ['hunt_arrow', 'cross_fire'], ['twin_storm', 'vanquisher'], ['vanquisher', 'twin_storm']]) {
    const s = setup('arrows', 200, combo(ids)); const seen: string[] = []; const watch = (n: number) => { for (let i = 0; i < n; i++) { s.run(1); const d = s.a.action?.def; const k = d ? d.id : ''; if (k && seen.at(-1) !== k) seen.push(k); } };
    s.a.mp = 110; s.press(ids[0]); watch(200); const first = [...seen]; seen.length = 0; s.a.mp = 110; s.press(ids[0]); watch(200);
    log(`[combo] ${ids.join('>')} press 1 / press 2`, [first, seen]);
  } }
// Target moves and turns: the shot is aimed when fired.
for (const id of ['hunt_arrow', 'vanquisher', 'parabola_cannon']) { const s = setup('arrows', 200); s.cast(id); s.run(10); s.b.x = 100; s.run(240); log(`[turn] ${id}: foe crosses behind, dmg`, dealt(s.b)); }
{ const s = setup('daggers', 200); s.b.x = 930; s.a.x = 800; s.cast('hunt_dagger'); s.run(200); log('[edge] Wolf Sniper at the wall: x, foe x, dmg', [Math.round(s.a.x), Math.round(s.b.x), dealt(s.b)]); }
{ const s = setup('arrows', 200); s.run(1, () => ({ pressed: ['jump'] })); s.run(14); s.cast('hunt_arrow'); s.run(200); log('[air] hunt_arrow cast mid-jump, dmg', dealt(s.b)); }

// Confirmations.
for (const [id, held] of [['cross_fire', 0], ['cross_fire', 10], ['cross_fire', 40], ['cross_fire', 100], ['bg_piercing', 20]] as const) {
  const s = setup(); s.cast(id); s.run(SKILLS[id].startup + SKILLS[id].active + SKILLS[id].recovery + 1 + held); const at = s.a.charging.frames; const level = SKILLS[id].charged!.levels.filter((v) => at >= v).length;
  s.press(id); s.run(40); log(`[windup] ${id} pressed at ${at}f (level ${level}) -> released`, s.a.released);
}
{ const s = setup(); s.cast('cross_fire'); s.run(100); s.press('cross_fire'); s.run(5); s.foeHits(); s.run(100); log('[interrupt] charged release broken in wind-up', { dmg: dealt(s.b), charging: s.a.charging }); }
{ const s = setup('arrows', 150, [{ id: 1, enabled: true, slots: [{ skill: 'twin_storm', tag: 'none' }, { skill: 'vanquisher', tag: 'none' }] }]);
  s.press('twin_storm'); s.run(200); s.a.autoOn = true; s.run(900); s.a.autoOn = false; s.run(60); const before = { twin: s.a.twin, heat: s.a.heat }; s.a.mp = 110; const hp = dealt(s.b); s.press('twin_storm'); s.run(250);
  log('[combo] Twin Storm>Vanquisher, second press', { before, after: { twin: s.a.twin, heat: s.a.heat }, vanquisherDmg: Math.round(dealt(s.b) - hp) }); }
for (const sub of ['shield', 'arrows'] as const) { const s = setup(sub); const id = sub === 'shield' ? 'hunt_shield' : 'hunt_arrow'; s.cast(id); s.run(8); const hp = s.a.hp; s.foeHits(100); log(`[armor] ${id}: damage taken of 100, still casting`, [Math.round(hp - s.a.hp), !!s.a.action]); }
// Movement, cancel and block.
for (const [sub, id] of [['arrows', 'hunt_arrow'], ['arrows', 'vanquisher'], ['daggers', 'hunt_dagger'], ['shield', 'shield_cannon']] as const) {
  const s = setup(sub, 600); s.cast(id); s.run(6); const x = s.a.x; s.run(8, () => ({ right: true, pressed: ['jump', 'dodge'] }));
  log(`[move] ${id}: walk/jump/dodge during wind-up`, { moved: Math.round(s.a.x - x), airborne: s.a.y < 540, casting: s.a.action?.def.id ?? null });
}
{ const s = setup('shield'); s.run(20, () => ({ block: true })); const hp = s.a.hp; s.m.step([{ ...none(), block: true }, none()]); s.foeHits(100); log('[block] shield guard: damage taken of 100', Math.round(hp - s.a.hp)); }
{ const s = setup('arrows', 600); s.cast('hunt_arrow'); s.run(10); s.foeHits(); s.run(100); log('[interrupt] Multiple Hunt broken in wind-up: dmg, mp', [dealt(s.b), Math.round(s.a.mp)]); }
// Shared skills under each sub-weapon: [dmg, mp left] at 200 range.
for (const id of ['bg_piercing', 'cross_fire', 'twin_storm', 'vanquisher', 'parabola_cannon', 'quick_loader', 'kairiki_ranshin']) {
  const row: Record<string, unknown> = {};
  for (const sub of ['daggers', 'arrows', 'shield'] as const) {
    const s = setup(sub); s.cast(id); s.run(100); if (s.a.charging) s.press(s.a.charging.id); s.run(200);
    row[sub] = [Math.round(dealt(s.b)), Math.round(s.a.mp)];
  }
  log(`[matrix] ${id}`, row);
}
