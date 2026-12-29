/** Guard gauge and Evasion charge checks: `npm run test:defense`. */
import { aiLoadout, changeKit, makeLoadout, sanitize } from '../src/core/loadout';
import { Match } from '../src/core/Match';
import type { ClassId, Equipment, InputFrame, Loadout, SubId } from '../src/core/types';
import { DEFENSE } from '../src/data/defense';
import { EQUIPMENT } from '../src/data/equipment';

let failed = 0;
const ok = (pass: boolean, what: string, got: unknown = '') => {
  console.log(pass ? 'PASS' : 'FAIL', what, got);
  if (!pass) failed++;
};
const idle = (extra: Partial<InputFrame> = {}): InputFrame => ({ left: false, right: false, block: false, pressed: [], ...extra });

function setup(cls: ClassId, sub: SubId, equipment?: Equipment[]) {
  const a: Loadout = { ...makeLoadout(cls, sub), combos: [], equipment };
  const b = { ...makeLoadout('sword', 'knuckles'), combos: [] };
  const m = new Match(a, b, 1);
  const [f, foe] = m.fighters;
  f.x = 420;
  foe.x = 500;
  // Only the hits a check asks for.
  f.autoOn = foe.autoOn = false;
  const tags: string[] = [];
  const step = (frames: number, input: Partial<InputFrame> = {}) => {
    for (let i = 0; i < frames; i++) {
      m.step([idle(i ? { ...input, pressed: [] } : input), idle()]);
      for (const e of m.events.splice(0)) if (e.type === 'tag') tags.push(e.text);
    }
  };
  /** A frontal hit of `damage`, through the real resolution. */
  const hit = (damage: number, armorBreak = 0) => (m as unknown as { resolve: Function }).resolve(foe, f, {
    damage, posture: 0, stun: 14, knockback: 0, pierce: false, armorBreak, lifesteal: 0,
    src: { id: 1, cls: 'sword', skill: null, smite: false },
  });
  const drain = () => {
    for (const e of m.events.splice(0)) if (e.type === 'tag') tags.push(e.text);
  };
  return { m, f, foe, step, hit, tags, drain };
}

// Charges by kit
const charges = (cls: ClassId, sub: SubId, gear?: Equipment[]) => setup(cls, sub, gear).f.evasion;
ok(charges('katana', 'daggers') === 3, 'daggers add a charge');
ok(charges('sword', 'knuckles') === 3 && charges('sword', 'arrows') === 2 && charges('sword', 'dualsword') === 2, 'knuckles add one; arrows and dual sword none');
ok(charges('twohand', 'none') === 1 && charges('halberd', 'arrows') === 2, 'class base charges');

// Dodging
{
  const { f, step, tags } = setup('sword', 'arrows');
  for (let i = 0; i < 2; i++) {
    step(1, { pressed: ['dodge'] });
    step(DEFENSE.dodge.cooldownFrames + 1);
  }
  ok(f.evasion === 0, 'each dodge spends a charge', f.evasion);
  step(1, { pressed: ['dodge'] });
  ok(f.dodge === 0 && tags.includes('NO EVASION'), 'no charge, no dodge');
  step(DEFENSE.dodge.rechargeFrames);
  ok(f.evasion === 1, 'one charge refills at a time', f.evasion);
  step(DEFENSE.dodge.rechargeFrames + 5);
  ok(f.evasion === 2, 'up to the maximum', f.evasion);
}
const refill = (sub: SubId) => {
  const { f, step } = setup('sword', sub);
  f.evasion = 0;
  let frames = 0;
  while (f.evasion < 1) {
    step(1);
    frames++;
  }
  return frames;
};
ok(refill('daggers') === 120 && refill('arrows') === 150 && refill('dualsword') === 200, 'daggers refill faster, dual sword slower',
  [refill('daggers'), refill('arrows'), refill('dualsword')].join('/'));

// Guard
{
  const { f, step, hit, tags, drain } = setup('twohand', 'none');
  // Block engages on the first frame and hit-stop freezes three, hence the margins.
  const near = (value: number, want: number, slack = 0.2) => Math.abs(value - want) <= slack;
  step(60, { block: true });
  ok(f.blocking && near(f.guard, 94), 'holding costs 6 a second', f.guard.toFixed(1));
  const hp = f.hp;
  hit(96); // 3% of 3200
  ok(hp - f.hp === 10 && near(f.guard, 82), 'a 3% hit costs 12 and is cut by 90%', `${f.guard} ${hp - f.hp}`);
  hit(96, 60);
  ok(near(f.guard, 58), 'an armor-breaking hit costs double', f.guard);
  step(DEFENSE.guard.delayFrames);
  ok(near(f.guard, 58), 'no refill during the delay', f.guard.toFixed(1));
  step(60);
  ok(near(f.guard, 70, 1), 'then 12 a second', f.guard.toFixed(1));
  f.armorBroken = 0;
  f.guard = 5;
  step(1, { block: true });
  hit(96);
  drain();
  ok(f.guardLocked && !f.blocking && f.stun === DEFENSE.guard.breakStun && tags.includes('GUARD BREAK'), 'a hit that empties the gauge breaks it and stuns');
  f.stun = 0;
  step(DEFENSE.guard.delayFrames + 240, { block: true });
  ok(f.guardLocked && !f.blocking, 'locked below half, even with B held', f.guard.toFixed(1));
  step(20, { block: true });
  ok(!f.guardLocked && f.blocking, 'usable again from half');
}
{
  const { f, step } = setup('twohand', 'none');
  f.guard = 1;
  step(30, { block: true });
  ok(f.guardLocked && f.stun === 0 && f.immune.stun === 0, 'holding it dry locks it without a stun or free stun immunity');
}
{
  const { f, step } = setup('katana', 'daggers');
  step(10, { block: true });
  ok(!f.blocking && f.defense.guard === null, 'classes without Block still cannot');
}

// Equipment: each copy carries its own stats
{
  const armor = structuredClone(EQUIPMENT.lightArmor);
  ok(charges('sword', 'arrows', [armor]) === 3, 'light armor adds a charge');
  armor.defense.evasionCharges = -1;
  ok(charges('sword', 'arrows', [armor]) === 1 && EQUIPMENT.lightArmor.defense.evasionCharges === 1, 'an edited copy differs; the template does not');
  armor.defense.evasionCharges = 99;
  ok(charges('sword', 'arrows', [armor]) === DEFENSE.dodge.maxCharges, 'totals are capped');
  const heavy = setup('twohand', 'none', [EQUIPMENT.heavyArmor]).f.defense;
  ok(Math.abs(heavy.guardCost - 0.9) < 1e-9 && Math.abs(heavy.guard!.rechargePerSecond - 13.2) < 1e-9, 'heavy armor makes Guard cheaper and quicker to refill');
  const granted = setup('mage', 'arrows', [{
    id: 'buckler', name: 'Test', motionSpeedMultiplier: 1,
    defense: { grantsGuard: { reduction: 0.5, rechargePerSecond: 8, mpRefund: 0, moveMultiplier: 0 }, guardReduction: 0.1 },
  }]);
  granted.step(1, { block: true });
  ok(granted.f.blocking && Math.abs(granted.f.defense.guard!.reduction - 0.6) < 1e-9, 'equipment can grant Block, with adjustable reduction');
  const worn = { ...makeLoadout('sword', 'arrows'), equipment: [armor] };
  ok([sanitize(worn), aiLoadout(worn), changeKit(worn, { cls: 'katana' })].every((l) => l.equipment?.[0] === armor), 'equipment survives loadout changes');
}

console.log('failed', failed);
process.exitCode = failed ? 1 : 0;
