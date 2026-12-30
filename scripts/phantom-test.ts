/** Phantom Slash timing rules (#100). Run: npm run test:phantom */
import { Match } from '../src/core/Match';
import { WALL_R } from '../src/config';
import { makeLoadout } from '../src/core/loadout';
import { SKILLS } from '../src/data/skills';

declare const process: { exitCode?: number };
const none = () => ({ left: false, right: false, block: false, pressed: [] as any[] });
let failed = 0;
const check = (name: string, ok: boolean, info: unknown = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`, ok ? '' : info);
  if (!ok) { failed++; process.exitCode = 1; }
};
const def = SKILLS.phantom_slash;
function cast(x = 500) {
  const m = new Match(makeLoadout('sword', 'dualsword'), makeLoadout('twohand', 'none'), 1, { competitive: true });
  const [a, b] = m.fighters as any[];
  a.autoOn = b.autoOn = false; a.loadout.combos = []; a.x = x; b.x = x + 120; b.hp = 99999;
  (m as any).startSkill(a, { skill: 'phantom_slash', tag: 'none' }, 0);
  /** Steps until the action ends; `keys(frame)` supplies input for each step. */
  const run = (keys: (frame: number) => object = () => ({}), limit = 200) => {
    let last = 0; const safe = new Set<number>(); let slid = false; const x0 = a.x;
    for (let i = 0; i < limit && a.action; i++) {
      last = a.action.frame;
      m.step([{ ...none(), ...keys(last) }, none()]);
      if (a.action?.invulnerable !== undefined || a.invulnerable) if (a.invulnerable) safe.add(a.action.frame);
      slid ||= !!a.action?.sliding;
    }
    return { end: last + 1, safe: [...safe], slid, moved: a.x - x0 };
  };
  return { m, a, b, run };
}

{ const r = cast().run();
  check('no input: full duration', r.end === def.startup + def.active + def.recovery && !r.slid, r.end);
  check('invulnerable from frame 4 to 39 only', Math.min(...r.safe) === 4 && Math.max(...r.safe) === 39, [Math.min(...r.safe), Math.max(...r.safe)]); }
for (const [key, sign] of [['right', 1], ['left', -1]] as const) {
  const r = cast().run((f) => (f >= 42 && f < 46 ? { [key]: true } : {}));
  check(`${key}: slides that way`, r.slid && r.moved * sign > 60, r.moved);
}
for (const key of ['jump', 'down'] as const) {
  const r = cast().run((f) => (f === 44 ? { pressed: key === 'jump' ? ['jump'] : [] } : {}));
  check(`${key}: does not cancel`, !r.slid && r.end === 74, r.end);
}
{ const r = cast().run((f) => (f >= 20 && f < 24 ? { right: true } : {}));
  check('press released before the window does nothing', !r.slid); }
{ const r = cast().run((f) => (f >= 20 ? { right: true } : {}));
  check('press held into the window slides', r.slid); }
{ const { a, run } = cast(); a.held = 1; const r = run(() => ({ right: true }));
  check('a key held from before the cast does not slide', !r.slid); }
{ const r = cast().run((f) => (f >= 60 ? { left: true } : {}));
  check('too late to slide', !r.slid && r.end === 74, r.end); }
{ const { a, run } = cast(); let inSlide = false;
  const r = run((f) => { inSlide ||= !!a.action?.sliding; return f >= 40 && f < 44 ? { left: true } : inSlide ? { right: true, pressed: ['skill', 'jump', 'dodge'] } : {}; });
  check('slide ignores skills, jump, dodge and steering', r.moved < -60 && a.y === 540, [r.moved, a.y]); }
{ const c = cast(); let other = '';
  c.run((f) => { const id = c.a.action?.def.id; if (id && id !== 'phantom_slash') other = id; return f % 3 === 0 ? { pressed: ['skill', 'jump'] } : {}; });
  check('other skills and jump are refused during the animation', other === '' && c.a.y === 540, other); }
{ const { m, a, run } = cast(); run(); a.mp = 999;
  (m as any).useSkill(a, 'phantom_slash');
  check('repeat is refused while recharging', !a.action && a.mp === 999);
  for (let i = 0; i < 240; i++) m.step([none(), none()]);
  a.mp = 999; (m as any).useSkill(a, 'phantom_slash');
  check('usable again after 4s', a.action?.def.id === 'phantom_slash'); }
for (const [name, at, want] of [['startup tell', 2, true], ['during the cuts', 20, false], ['recovery', 50, true]] as const) {
  const { m, a, b } = cast();
  while (a.action.frame < at) m.step([none(), none()]);
  const hp = a.hp;
  (m as any).resolve(b, a, { damage: 50, posture: 0, stun: 20, knockback: 0, pierce: true, breaksBlock: false, armorBreak: 0, lifesteal: 0, src: { id: 1, cls: 'twohand', skill: null, smite: false } });
  check(`${name}: ${want ? 'can be hit' : 'is protected'}`, (a.hp < hp) === want, [hp, a.hp]);
}
{ const { a, run } = cast(970); const r = run((f) => (f >= 40 ? { right: true } : {}));
  check('slide stops at the wall', r.slid && a.x === WALL_R, a.x); }
{ const m = new Match({ ...makeLoadout('sword', 'dualsword'), combos: [{ id: 1, enabled: true, slots: [{ skill: 'phantom_slash', tag: 'none' }, { skill: 'twin_blades', tag: 'none' }] }] }, makeLoadout('twohand', 'none'), 1, { competitive: false, dummy: { infiniteHealth: true } });
  const a = m.fighters[0] as any; a.autoOn = false; a.mp = 999; (m as any).useSkill(a, 'phantom_slash');
  const seen = new Set<string>(); let slid = false;
  for (let i = 0; i < 160; i++) { const press = a.action?.def.id === 'phantom_slash' && a.action.frame >= 40 && !slid;
    m.step([{ ...none(), left: press }, none()]); slid ||= !!a.action?.sliding; if (a.action) seen.add(a.action.def.id); }
  check('combo continues after a slide', slid && seen.has('twin_blades'), [...seen]); }
console.log(`failed ${failed}`);
