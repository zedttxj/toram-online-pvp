/** Headless checks of the #52 Mage rules. Run with `npm run test:mage`. */
import { makeLoadout } from '../src/core/loadout';
import { Match, TUMBLE_FRAMES } from '../src/core/Match';
import type { Action, GameEvent, InputFrame } from '../src/core/types';
import { SKILLS } from '../src/data/skills';

let failed = 0;
const check = (name: string, ok: boolean, got: unknown = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ` (got ${JSON.stringify(got)})`}`);
};

const idle = (): InputFrame => ({ left: false, right: false, block: false, pressed: [] });
const BAR = ['magic_arrows', 'magic_lances', 'magic_impact', 'magic_storm', 'enchanted_barrier', 'maximizer'];
const LANCES: Action = 'slot1', IMPACT: Action = 'slot2', STORM: Action = 'slot3', BARRIER: Action = 'slot4', MAXIMIZER: Action = 'slot5';

function setup(mageX: number, foeX: number) {
  const mage = makeLoadout('mage', 'none');
  mage.hotbars = { 'mage:none': BAR };
  const match = new Match(mage, makeLoadout('sword', 'none'), 1, { competitive: false });
  const [a, b] = match.fighters;
  // No lucky auto-guard: these checks are about the Mage's rules.
  (match as any).random = () => 0.99;
  a.autoOn = b.autoOn = false;
  a.x = mageX;
  b.x = foeX;
  const events: (GameEvent & { at: number })[] = [];
  let frame = 0;
  /** `p` presses a skill on the first frame; `foe` is what the opponent holds throughout. */
  const run = (frames: number, p?: Action, foe: Partial<InputFrame> = {}) => {
    for (let i = 0; i < frames; i++) {
      match.step([{ ...idle(), pressed: i === 0 && p ? [p] : [] }, { ...idle(), ...foe, pressed: i === 0 ? (foe.pressed ?? []) : [] }]);
      for (const e of match.events.splice(0)) events.push({ ...e, at: frame });
      frame++;
    }
  };
  /** A hit on the Mage: from a position for ranged, undefined for melee. */
  const hitMage = (damage: number, from?: number) => (match as any).resolve(b, a, {
    damage, posture: 0, stun: 0, knockback: 0, pierce: true, armorBreak: 0, lifesteal: 0, src: { id: 1, cls: 'sword', skill: null, smite: false },
  }, from);
  return { match, a, b, events, run, hitMage, count: (t: GameEvent['type']) => events.filter((e) => e.type === t).length };
}

// Magic: Impact
{
  const t = setup(500, 580);
  t.run(SKILLS.magic_impact.startup + 2, IMPACT);
  check('Impact knocks down', t.count('knockdown') === 1 && t.b.stun >= TUMBLE_FRAMES - 2, t.b.stun);
  check('Impact uses the shared tumble immunity', t.b.immune.tumble > 0 && t.b.immune.flinch === 0, t.b.immune);
  t.run(120);
  const hp = t.b.hp;
  t.b.x = t.a.x + 80;
  t.run(30, IMPACT);
  check('Impact on a tumble-immune foe only damages', t.count('knockdown') === 1 && t.b.stun === 0 && t.b.hp < hp, t.b.stun);
}

// Magic: Lances
{
  const t = setup(300, 800);
  t.run(150, LANCES);
  const casts = t.events.filter((e) => e.type === 'cast').map((e) => e.at);
  check('Lances: three shots, the first after the 30 frame cast', casts.length === 3 && casts[0] >= SKILLS.magic_lances.startup, casts);
  check('Lances: 14 frames apart', casts.length === 3 && casts[1] - casts[0] === 14 && casts[2] - casts[1] === 14, casts);
  check('Lances: each resolves its own hit', t.count('hit') === 3, t.count('hit'));
}

// Magic: Storm
{
  const t = setup(400, 600);
  t.run(SKILLS.magic_storm.startup + 30, STORM);
  check('Storm outlives its cast', !!t.a.storm && !t.a.action, t.a.action?.def.id);
  t.b.x = t.a.storm!.x + 70;
  const before = t.b.x;
  t.run(40);
  check('Storm pulls toward its centre', t.b.x < before && t.b.x >= t.a.storm!.x, t.b.x - before);
  check('Storm ticks never interrupt', t.b.stun === 0 && t.b.immune.flinch === 0, t.b.stun);
  t.run(300);
  check('Storm ends after its duration', t.a.storm === null);
  check('Storm ticks 9 times on a foe who stays', t.count('hit') === 9, t.count('hit'));
}
{
  const t = setup(400, 600);
  t.run(SKILLS.magic_storm.startup + 3, STORM);
  t.run(90, undefined, { right: true });
  check('Storm can be walked out of', t.count('hit') <= 2 && Math.abs(t.b.x - t.a.storm!.x) > 90, [t.count('hit'), t.b.x]);
}
{
  const t = setup(400, 600);
  t.run(SKILLS.magic_storm.startup + 3, STORM);
  t.run(8, undefined, { pressed: ['dodge'] });
  t.a.storm!.age = 29;
  const [x, hp] = [t.a.storm!.x, t.b.hp];
  check('foe is dodging', t.b.invulnerable);
  t.b.x = x + 60;
  t.run(1);
  check('A dodged tick neither damages nor pulls', t.b.hp === hp, hp - t.b.hp);
}
{
  const t = setup(400, 600);
  t.run(80, STORM);
  const first = t.a.storm;
  t.a.mp = 100;
  t.run(30, STORM);
  check('A new storm replaces the old one', !!t.a.storm && t.a.storm !== first && t.a.storm.age < 30, t.a.storm?.age);
}

// Enchanted Barrier
{
  const full = SKILLS.enchanted_barrier.barrier!.hp;
  const t = setup(300, 900);
  t.run(60, BARRIER);
  t.run(1500);
  check('Barrier has no time limit', !!t.a.barrier);
  t.a.x = 600;
  t.run(2);
  check('Leaving keeps the barrier where it was', t.a.barrier?.x === 300, t.a.barrier?.x);
  let hp = t.a.hp;
  t.hitMage(100, 900);
  check('No protection outside it', hp - t.a.hp === 100 && t.a.barrier!.hp === full, hp - t.a.hp);

  t.a.x = 300;
  hp = t.a.hp;
  t.hitMage(100, 900);
  check('Ranged: 70 to the barrier, 30 to the Mage', t.a.barrier!.hp === full - 70 && hp - t.a.hp === 30, [t.a.barrier!.hp, hp - t.a.hp]);
  hp = t.a.hp;
  t.hitMage(100);
  check('Melee: 40 to the barrier, 60 to the Mage', t.a.barrier!.hp === full - 110 && hp - t.a.hp === 60, [t.a.barrier!.hp, hp - t.a.hp]);

  t.a.x = 500;
  t.a.mp = 100;
  t.run(60, BARRIER);
  check('Recast moves it and keeps its HP', t.a.barrier?.x === 500 && t.a.barrier.hp === full - 110, t.a.barrier);

  t.a.x = 800;
  t.a.mp = 10;
  t.run(80, MAXIMIZER);
  check('No repair from MP recovered outside', t.a.barrier!.hp === full - 110, t.a.barrier!.hp);
  t.a.x = 500;
  t.run(30);
  check('Passive regeneration does not repair', t.a.barrier!.hp === full - 110, t.a.barrier!.hp);
  t.a.mp = t.a.def.mp;
  const worn = t.a.barrier!.hp;
  (t.match as any).restoreMp(t.a, 60);
  check('No repair when no MP was actually gained', t.a.barrier!.hp === worn, t.a.barrier!.hp - worn);
  t.a.barrier!.hp = 100;
  t.a.mp = 10;
  (t.match as any).restoreMp(t.a, 20);
  check('Repair is 3 HP per MP gained', t.a.barrier!.hp === 160, t.a.barrier!.hp);

  t.hitMage(1000, 900);
  check('It breaks at 0 HP and the rest of the hit lands', t.a.barrier === null);
  t.a.mp = 100;
  t.run(60, BARRIER);
  check('Casting after a break makes a full one', t.a.barrier?.hp === full, t.a.barrier?.hp);
}

if (failed) throw new Error(`${failed} failed`);
console.log('all passed');
