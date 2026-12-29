/** Soul Hunter and Eternal Nightmare rules. Run: npm run test:soul */
import { Match } from '../src/core/Match';
import { makeLoadout } from '../src/core/loadout';
import { SOULS } from '../src/data/souls';
import { SKILLS } from '../src/data/skills';

declare const process: { exitCode?: number };
const idle = () => ({ left: false, right: false, block: false, pressed: [] as any[] });
let fails = 0;
const check = (name: string, ok: boolean, info: unknown = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`, ok ? '' : info);
  if (!ok) { fails++; process.exitCode = 1; }
};
function setup(cls: 'twohand' | 'halberd' | 'katana', gap = 80) {
  const m = new Match(makeLoadout(cls, cls === 'katana' ? 'daggers' : 'none'), makeLoadout('mage', 'arrows'), 1, { competitive: true });
  const [a, b] = m.fighters;
  a.autoOn = b.autoOn = false;
  a.x = 500; b.x = 500 + gap;
  return { m, a: a as any, b: b as any };
}
const run = (m: Match, n: number) => { for (let i = 0; i < n; i++) m.step([idle(), idle()]); };
const use = (m: Match, f: any, id: string) => { f.queue = []; (m as any).startSkill(f, { skill: id, tag: 'none' }, 0); };

for (const [cls, hunter] of [['twohand', 'soul_hunter_ths'], ['halberd', 'soul_hunter_hb']] as const) {
  const def = SKILLS[hunter];
  { const { m, a } = setup(cls, 600); use(m, a, 'eternal_nightmare'); run(m, 12 + SOULS.nightmare.frames + 5);
    check(`${cls}: full Nightmare gives 10 souls`, a.souls === 10, a.souls);
    check(`${cls}: it costs 12% HP`, Math.abs((a.def.hp - a.hp) / a.def.hp - 0.12) < 0.001, a.def.hp - a.hp);
    check(`${cls}: it expires with a cooldown`, a.nightmare.frames === 0 && a.nightmare.cooldown > 0);
    a.mp = 90; use(m, a, 'eternal_nightmare'); check(`${cls}: recast refused while recharging`, a.action === null && a.mp === 90); }
  { const { m, a } = setup(cls, 600); use(m, a, 'eternal_nightmare'); run(m, 200); const mp = a.mp; use(m, a, 'eternal_nightmare'); run(m, 30);
    const hp = a.hp, souls = a.souls; run(m, 200);
    check(`${cls}: cancel is free and stops the drain`, a.mp >= mp && a.hp === hp && a.souls === souls && souls === 3, { souls, hp }); }
  { const { m, a } = setup(cls, 600); a.hp = a.def.hp * 0.17; use(m, a, 'eternal_nightmare'); run(m, 400);
    check(`${cls}: drain stops at the floor`, Math.abs(a.hp - a.def.hp * 0.15) < 0.001 && a.nightmare.frames === 0 && a.souls === 2, { hp: a.hp, souls: a.souls }); }
  { const { m, a } = setup(cls, 600); use(m, a, 'eternal_nightmare'); run(m, 140); a.hp = a.def.hp; run(m, 60);
    check(`${cls}: healing neither adds nor removes souls`, a.souls === 3, a.souls); }
  { const { m, a } = setup(cls); a.hp -= 1000; run(m, 5); check(`${cls}: HP lost to the foe gives no souls`, a.souls === 0); }
  { const { m, a } = setup(cls); (m as any).payHp(a, a.def.hp * 0.1); check(`${cls}: one big payment is capped at 3`, a.souls === 3 && a.soulHp === 0, a.souls); }
  const hit = (souls: number) => { const { m, a, b } = setup(cls); b.hp = 99999; a.souls = souls; use(m, a, hunter); run(m, def.startup + def.active + def.recovery + 2); return { dealt: 99999 - b.hp, a }; };
  const low = hit(0), high = hit(10);
  check(`${cls}: damage scales and souls are spent`, high.dealt > low.dealt && high.a.souls === 0, [low.dealt, high.dealt]);
  console.log(`     ${cls} damage 0 souls ${low.dealt}, 10 souls ${high.dealt}`);
  { const { m, a } = setup(cls, 600); a.souls = 7; use(m, a, hunter); run(m, 5); a.interrupt(); run(m, 60);
    check(`${cls}: broken windup keeps souls`, a.souls === 7, a.souls); }
  for (const [souls, want] of [[4, false], [5, true]] as const) {
    const { m, a } = setup(cls); a.souls = souls; use(m, a, hunter); const open = new Set<number>();
    for (let i = 0; i < 80; i++) { run(m, 1); if (a.invulnerable) open.add(a.action.frame); }
    const frames = open.size; // action frames, so hitstop is not counted
    check(`${cls}: ${souls} souls ${want ? 'gives a short' : 'gives no'} evasion`, want ? frames > 0 && frames <= 12 : frames === 0, frames);
  }
  { const { m, a, b } = setup(cls, def.range + 120); b.hp = 9999; a.souls = 10; use(m, a, hunter); run(m, 80); check(`${cls}: misses outside the ring`, b.hp === 9999, b.hp); }
  { const { m, a, b } = setup(cls, -90); b.hp = 9999; use(m, a, hunter); run(m, 80); check(`${cls}: hits behind`, b.hp < 9999); }
  { const { m, a } = setup(cls, 600); a.hp = 1; use(m, a, 'eternal_nightmare'); check(`${cls}: refused at low HP`, a.action === null && a.hp === 1); }
}
for (const [cls, hunter] of [['twohand', 'soul_hunter_ths'], ['halberd', 'soul_hunter_hb']] as const) {
  // A hit during the evasion window misses; the same hit early in the windup lands.
  const def = SKILLS[hunter];
  const strike = (at: number) => { const { m, a, b } = setup(cls); a.souls = 10; use(m, a, hunter); run(m, at); const hp = a.hp;
    (m as any).resolve(b, a, { damage: 50, posture: 0, stun: 20, knockback: 0, pierce: true, breaksBlock: false, armorBreak: 0, lifesteal: 0, src: { id: 1, cls: 'mage', skill: null, smite: false } });
    return hp - a.hp; };
  check(`${cls}: windup is punishable`, strike(4) > 0);
  check(`${cls}: the turn evades`, strike(def.startup - 2) === 0);
}
{ const { m, a } = setup('katana'); (m as any).payHp(a, 500); check('other classes gain no souls', a.souls === 0); }
console.log(fails ? `${fails} failed` : 'all soul checks passed');
