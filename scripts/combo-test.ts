/**
 * Combo rule checks. Run:
 *   npx esbuild scripts/combo-test.ts --bundle --platform=node --outfile=/tmp/combo.js && node /tmp/combo.js
 */
import { comboStep, cpCost, MAX_CP, newRun, withinBudget } from '../src/core/combo';
import { aiCombos, aiLoadout, canEquip, hotbar, makeLoadout, sanitize, setComboSlots, skillPool } from '../src/core/loadout';
import { Match } from '../src/core/Match';
import type { ClassId, Combo, InputFrame, SubId, TagId } from '../src/core/types';
import { AIController } from '../src/input/AIController';
import { SKILLS } from '../src/data/skills';

let failed = 0;
const ok = (pass: boolean, what: string) => {
  console.log(pass ? 'PASS' : 'FAIL', what);
  if (!pass) failed++;
};
const chain = (...entries: string[]): Combo => entries.map((e) => {
  const [skill, tag] = e.split(':');
  return { skill, tag: (tag ?? 'none') as TagId };
});
/** Runs tags over skills that each cost `base`. */
function run(tags: TagId[], base = 30) {
  let state = newRun();
  return tags.map((tag, i) => {
    const step = comboStep(state, tag, i, tags.length, base);
    state = step.run;
    return [step.cost, Math.round(step.damage * 100)];
  });
}
const is = (got: unknown, want: unknown, what: string) => ok(JSON.stringify(got) === JSON.stringify(want), `${what} ${JSON.stringify(got)}`);

// Budget
const long = Array.from({ length: 30 }, () => 'tenryu');
ok(cpCost(chain('tenryu', 'tenryu:save', 'tenryu')) === 4, 'skill 1 CP, tag 1 CP');
ok(withinBudget(chain(...long)).length === MAX_CP, '20 untagged skills fill the budget');
ok(cpCost(withinBudget(chain('tenryu', ...long.map((s) => `${s}:smite`)))) <= MAX_CP, 'tagged chain stays within 20');
const kat = makeLoadout('katana', 'daggers');
const edited = setComboSlots(kat, 1, chain(...long));
ok(edited === kat, 'an over-budget edit is refused');
ok(sanitize({ ...kat, combos: [{ id: 1, enabled: true, slots: chain(...long) }] }).combos[0].slots.length === 20, 'saved combos are trimmed to 20');
ok(setComboSlots(kat, 1, chain(...long.slice(0, 20))).combos[0].slots.length === 20, 'a 20-skill combo is allowed');

// Tag maths: [MP, damage %]
is(run(['none', 'consecutive', 'consecutive', 'consecutive']), [[30, 100], [20, 90], [10, 80], [0, 70]], 'consecutive');
is(run(['none', 'save', 'none', 'none', 'none', 'none', 'none']).map((s) => s[1]), [100, 20, 40, 60, 80, 100, 100], 'save damage recovers');
is(run(['none', 'save', 'none', 'none']).map((s) => s[0]), [30, 0, 0, 30], 'save MP pays for the next skill');
is(run(['none', 'save', 'consecutive']).map((s) => s[0]), [30, 0, 20], 'unused reserve lands on the last skill');
is(run(['none', 'save'])[1][0], 30, 'save on the last skill is not free');
is(run(['none', 'save', 'save', 'none']).map((s) => s[1]), [100, 20, 0, 0], 'two saves add up');
is(run(['none', 'smite', 'none', 'smite', 'none']).map((s) => s[1]), [100, 150, 50, 100, 100], 'smite works once; next halved');
is(run(['none', 'save', 'smite']).map((s) => s[1]), [100, 20, 60], 'smite on top of save');
is(run(['none', 'smite']), [[30, 100], [30, 150]], 'smite has no MP surcharge');

// In a match
const idle = (pressed: string[] = []) => ({ left: false, right: false, block: false, pressed }) as InputFrame;
function fight(entries: string[], opts: { mp?: number; hp?: number; immune?: boolean; frames?: number } = {}) {
  const a = makeLoadout('katana', 'daggers');
  a.combos = [{ id: 1, enabled: true, slots: chain(...entries) }];
  const b = makeLoadout('twohand', 'none');
  b.combos = [];
  const m = new Match(a, b, 3);
  const [k, t] = m.fighters;
  k.x = 420;
  t.x = 500;
  m.fighters[1].dummy = { infiniteHealth: true };
  if (opts.mp !== undefined) k.mp = opts.mp;
  if (opts.hp !== undefined) k.hp = opts.hp;
  if (opts.immune) t.immune = { flinch: 9999, tumble: 9999, stun: 9999 };
  const used: string[] = [];
  const tags: string[] = [];
  let last: object | null = null;
  let frames = 0;
  for (let i = 0; i < (opts.frames ?? 900); i++) {
    m.step([idle(i === 0 ? [`slot${hotbar(a).indexOf(entries[0].split(':')[0])}`] : []), idle()]);
    if (k.action && k.action !== last) used.push(k.action.def.id);
    if (k.action) frames++;
    last = k.action;
    for (const e of m.events.splice(0)) if (e.type === 'tag') tags.push(e.text);
    if (!k.action && !k.queue.length && i > 1) break;
  }
  return { m, k, t, used, tags, frames };
}
is(fight(['tenryu', 'zantei', 'kasumisetsu', 'triple_thrust', 'tenryu']).used.length, 5, 'a five-skill chain runs in order');
ok(fight(['tenryu', 'tenryu']).frames > fight(['tenryu', 'tenryu:swift']).frames, 'swift shortens the skill');
ok(fight(['triple_thrust', 'triple_thrust']).frames === fight(['triple_thrust', 'triple_thrust:swift']).frames, 'swift does nothing to a blink');
is(fight(['tenryu', 'kasumisetsu', 'tenryu'], { mp: 24 }).used, ['tenryu'], 'no MP ends the combo');
const ten = fight(['tenryu', 'kasumisetsu:tenacity'], { mp: 24 });
ok(ten.used.length === 2 && ten.k.hp < ten.k.def.hp, `tenacity pays HP (${ten.k.def.hp - ten.k.hp})`);
is(fight(['tenryu', 'kasumisetsu:tenacity'], { mp: 24, hp: 50 }).used, ['tenryu'], 'tenacity needs the HP');
is(fight(['tenryu', 'zantei:mindseye', 'tenryu'], { immune: true }).used, ['tenryu'], "mind's eye ends on an immune foe");
is(fight(['tenryu', 'zantei:mindseye']).used.length, 1, "mind's eye respects the flinch this combo caused");
let graced = false;
for (let i = 0; i < 1 && !graced; i++) {
  graced = fight(['tenryu', 'tenryu', 'tenryu', 'tenryu', 'tenryu', 'tenryu', 'tenryu', 'tenryu', 'tenryu', 'tenryu:invincible'], { mp: 999 }).tags.includes('INVINCIBLE');
}
ok(graced, 'invincible is certain from the 10th place');
ok(fight(['tenryu', 'tenryu:bloodsucker'], { hp: 500 }).k.hp >= 500, 'bloodsucker never costs HP the first time');
{
  const f = fight(['tenryu', 'kasumisetsu', 'tenryu'], { frames: 25 });
  f.k.interrupt();
  ok(f.k.queue.length === 0 && !f.k.action, 'an interrupted combo does not continue');
}

// AI: every class and legal sub-weapon
const classes: ClassId[] = ['katana', 'sword', 'twohand', 'halberd', 'mage', 'marksman'];
const subs: SubId[] = ['none', 'knuckles', 'arrows', 'dualsword', 'daggers'];
for (const cls of classes) {
  for (const sub of subs.filter((s) => canEquip(cls, s))) {
    const list = aiCombos(cls, sub);
    const legal = list.length >= 1 && list.length <= 6 && list.every((c) => cpCost(c.slots) <= MAX_CP
      && SKILLS[c.slots[0].skill].comboOpener === 'allowed' && c.slots.every((s) => skillPool(cls, sub).includes(s.skill)));
    let chained = 0;
    for (let seed = 1; seed <= 6; seed++) {
      let n = seed * 31;
      const rng = () => (n = (n * 48271) % 2147483647) / 2147483647;
      const m = new Match(aiLoadout(makeLoadout(cls, sub)), aiLoadout(makeLoadout('sword', 'knuckles')), seed);
      const ai = [new AIController(rng), new AIController(rng)];
      while (m.winner === null) {
        m.step([ai[0].read(m, 0), ai[1].read(m, 1)]);
        if ((m.fighters[0].action?.chain?.step ?? 0) > 0) chained++;
        m.events.length = 0;
      }
    }
    ok(legal && chained > 0, `${cls}/${sub}: ${list.length} legal AI combos, follow-ups ran`);
  }
}
console.log('failed', failed);
