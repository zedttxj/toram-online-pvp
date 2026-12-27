/**
 * Combo rule checks. Run:
 *   npx esbuild scripts/combo-test.ts --bundle --platform=node --outfile=/tmp/combo.js && node /tmp/combo.js
 */
import { comboStep, cpCost, hasRepeatedSkill, MAX_CP, newRun, withinBudget } from '../src/core/combo';
import { aiCombos, aiLoadout, canEquip, hotbar, makeLoadout, MAX_COMBOS, addCombo, setComboEnabled, sanitize, setComboSlots, skillPool, usableSlots } from '../src/core/loadout';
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

// Budget. Katana with Daggers has enough different skills to fill it.
const kat = makeLoadout('katana', 'daggers');
const all = skillPool('katana', 'daggers');
const tagged = (n: number, tag: string) => chain('tenryu', ...all.filter((id) => id !== 'tenryu').slice(0, n - 1).map((id) => `${id}:${tag}`));
ok(cpCost(chain('tenryu', 'zantei:save', 'garyou')) === 4, 'skill 1 CP, tag 1 CP');
const over = tagged(12, 'smite');
ok(cpCost(over) === 23 && cpCost(withinBudget(over)) <= MAX_CP, 'a tagged chain is cut to 20 CP');
ok(setComboSlots(kat, 1, over) === kat, 'an over-budget edit is refused');
const fits = tagged(10, 'smite');
ok(cpCost(fits) === 19 && setComboSlots(kat, 1, fits).combos[0].slots.length === 10, 'ten skills with nine tags fit');
ok(sanitize({ ...kat, combos: [{ id: 1, enabled: true, slots: over }] }).combos[0].slots.length === 10, 'saved combos are trimmed to 20 CP');

// One use per skill in a combo
const twice = chain('tenryu', 'zantei', 'tenryu');
const retagged = chain('tenryu', 'zantei:smite', 'zantei:consecutive');
for (const [slots, what] of [[twice, 'repeating the opener'], [retagged, 'repeating with another tag']] as const) {
  ok(hasRepeatedSkill(slots) && setComboSlots(kat, 1, slots) === kat, `editing refused: ${what}`);
  const saved = { ...kat, combos: [{ id: 1, enabled: true, slots }] };
  is(sanitize(saved).combos[0].slots.map((e) => `${e.skill}:${e.tag}`), slots.slice(0, 2).map((e) => `${e.skill}:${e.tag}`), `saved data keeps the first use (${what})`);
  is(usableSlots(saved, saved.combos[0]).map((e) => e.skill), ['tenryu', 'zantei'], `combat skips the repeat (${what})`);
}
ok(setComboSlots(setComboSlots(kat, 1, chain('tenryu', 'zantei')), 2, chain('zantei', 'tenryu')).combos[1].slots.length === 2,
  'another preset may reuse the same skills');

// Six preset slots
let six = kat;
while (six.combos.length < MAX_COMBOS) six = addCombo(six);
six.combos.map((c) => c.id).forEach((id, i) => {
  six = setComboSlots(six, id, chain(['zantei', 'shadowless', 'triple_thrust', 'tenryu', 'kasumisetsu', 'garyou'][i]));
  six = setComboEnabled(six, id, true);
});
ok(six.combos.length === 6 && six.combos.every((c) => c.enabled), 'six presets can be configured and enabled');
ok(addCombo(six) === six, 'there is no seventh');
for (const cls of ['katana', 'sword', 'twohand', 'halberd', 'mage', 'marksman'] as ClassId[]) {
  for (const sub of (['none', 'knuckles', 'arrows', 'dualsword', 'daggers'] as SubId[]).filter((x) => canEquip(cls, x))) {
    const bad = [...makeLoadout(cls, sub).combos, ...aiCombos(cls, sub)].filter((c) => hasRepeatedSkill(c.slots) || cpCost(c.slots) > MAX_CP);
    if (bad.length) ok(false, `${cls}/${sub}: a default or AI preset breaks the rules`);
  }
}
ok(makeLoadout('twohand', 'none').combos[0].slots.length === 3, 'Two-Hand default keeps three different skills');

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
  // MP is clamped to the class maximum, so a long chain needs a higher one.
  if (opts.mp !== undefined && opts.mp > k.def.mp) Object.assign(k, { def: { ...k.def, mp: opts.mp } });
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
const five = ['tenryu', 'zantei', 'kasumisetsu', 'triple_thrust', 'shadowless'];
is(fight(five, { mp: 999 }).used, five, 'a five-skill chain runs in order');
is(fight(['tenryu', 'zantei', 'tenryu:smite']).used, ['tenryu', 'zantei'], 'a match never runs the repeat');
ok(fight(['tenryu', 'kasumisetsu']).frames > fight(['tenryu', 'kasumisetsu:swift']).frames, 'swift shortens the skill');
ok(fight(['tenryu', 'triple_thrust']).frames === fight(['tenryu', 'triple_thrust:swift']).frames, 'swift does nothing to a blink');
is(fight(['tenryu', 'kasumisetsu', 'zantei'], { mp: 24 }).used, ['tenryu'], 'no MP ends the combo');
const ten = fight(['tenryu', 'kasumisetsu:tenacity'], { mp: 24 });
ok(ten.used.length === 2 && ten.k.hp < ten.k.def.hp, `tenacity pays HP (${ten.k.def.hp - ten.k.hp})`);
is(fight(['tenryu', 'kasumisetsu:tenacity'], { mp: 24, hp: 50 }).used, ['tenryu'], 'tenacity needs the HP');
is(fight(['tenryu', 'zantei:mindseye', 'garyou'], { immune: true }).used, ['tenryu'], "mind's eye ends on an immune foe");
is(fight(['tenryu', 'zantei:mindseye']).used.length, 1, "mind's eye respects the flinch this combo caused");
// The tenth different skill, tagged.
const nine = all.filter((id) => SKILLS[id].damage > 0 && !SKILLS[id].spendsAll && id !== 'tenryu').slice(0, 8);
const graced = fight(['tenryu', ...nine, 'haste:invincible'], { mp: 999, hp: 9999, frames: 1500 }).tags.includes('INVINCIBLE');
ok(graced, 'invincible is certain from the 10th place');
ok(fight(['tenryu', 'kasumisetsu:bloodsucker'], { hp: 500 }).k.hp >= 500, 'bloodsucker never costs HP the first time');
{
  const f = fight(['tenryu', 'kasumisetsu', 'zantei'], { frames: 25 });
  f.k.interrupt();
  ok(f.k.queue.length === 0 && !f.k.action, 'an interrupted combo does not continue');
}

// AI: every class and legal sub-weapon
const plans = (cls: ClassId, sub: SubId) => JSON.stringify(aiCombos(cls, sub).map((c) => c.slots));
for (const cls of ['sword', 'halberd', 'mage'] as ClassId[]) {
  const kits = (['knuckles', 'arrows', 'dualsword', 'daggers'] as SubId[]).filter((x) => canEquip(cls, x));
  ok(new Set(kits.map((x) => plans(cls, x))).size === kits.length, `${cls}: each sub-weapon has its own AI strategy`);
}
for (const [cls, sub] of [['marksman', 'arrows'], ['sword', 'arrows'], ['mage', 'arrows']] as [ClassId, SubId][]) {
  ok(aiCombos(cls, sub).some((c) => c.slots.some((e) => e.skill === 'arrow_shot' || e.skill === 'poison_reception')),
    `${cls}/${sub}: AI uses the sub-weapon's skill`);
}
const classes: ClassId[] = ['katana', 'sword', 'twohand', 'halberd', 'mage', 'marksman'];
const subs: SubId[] = ['none', 'knuckles', 'arrows', 'dualsword', 'daggers'];
for (const cls of classes) {
  for (const sub of subs.filter((s) => canEquip(cls, s))) {
    const list = aiCombos(cls, sub);
    const legal = list.length >= 2 && list.length <= 6 && list.every((c) => c.slots.length >= 2 && cpCost(c.slots) <= MAX_CP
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
process.exitCode = failed ? 1 : 0;
