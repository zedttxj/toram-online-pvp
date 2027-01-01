/** The aura's three movements: gather, release, recover. */
import type { Fighter } from '../src/core/Fighter';
import { AuraClock } from '../src/render/aura/auraPhase';

let failed = 0;
const check = (name: string, ok: boolean) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`);
  if (!ok) failed++;
};

const fighter = () => ({ hp: 100, action: null, charging: null, charge: null, aura: { frames: 0 }, asura: null, moonFrames: 0 }) as unknown as Fighter;
const use = (id: string, startup = 20) => ({ def: { id, startup, active: 6 }, frame: 0 }) as unknown as NonNullable<Fighter['action']>;

/** Plays a whole skill and records each step. */
function play(clock: AuraClock, f: Fighter, action: NonNullable<Fighter['action']>, frames: number) {
  f.action = action;
  return Array.from({ length: frames }, () => {
    const b = { ...clock.step(f, 1 / 60) };
    action.frame++;
    return b;
  });
}

{
  const clock = new AuraClock(), f = fighter();
  const beats = play(clock, f, use('snipe'), 40);
  const bursts = beats.filter((b) => b.burst).length;
  const at = beats.findIndex((b) => b.burst);
  check('a skill bursts exactly once, as its windup ends', bursts === 1 && at === 20);
  check('the windup is pure resonance', beats.slice(0, 20).every((b) => b.phase === 'gather' && b.clash === 0));
  check('energy tightens through the windup', beats[19].gather > beats[5].gather && beats[19].gather > 0.85);
  check('the release is dissonant', beats[20].phase === 'release' && beats[20].clash === 1);
  f.action = null;
  const after = Array.from({ length: 120 }, () => ({ ...clock.step(f, 1 / 60) }));
  check('it recovers, then rests', after.some((b) => b.phase === 'recover') && after.at(-1)!.phase === 'rest');
  check('the clash is gone well before rest', after.find((b) => b.phase === 'rest')!.clash === 0);
  check('dissonance covers a small part of the whole', [...beats, ...after].filter((b) => b.clash > 0.5).length < 40);
}
{
  const clock = new AuraClock(), f = fighter();
  const beats = play(clock, f, use('snipe'), 10);
  f.action = null;
  const after = Array.from({ length: 30 }, () => ({ ...clock.step(f, 1 / 60) }));
  check('an interrupted windup settles without a burst', ![...beats, ...after].some((b) => b.burst || b.clash > 0) && after[0].phase === 'recover');
}
{
  const clock = new AuraClock(), f = fighter();
  const beats = play(clock, f, use('not_a_listed_skill'), 40);
  check('normal attacks leave the aura at rest', beats.every((b) => b.phase === 'rest'));
}
{
  const clock = new AuraClock(), f = fighter();
  f.charging = { id: 'bow_cross_fire', frames: 0 };
  let last = clock.step(f, 1 / 60);
  for (let i = 0; i < 90; i++) {
    f.charging.frames++;
    last = clock.step(f, 1 / 60);
  }
  check('a held charge stays in resonance', last.phase === 'gather' && last.clash === 0);
  f.charging = null;
  check('letting go with a release skill bursts', play(clock, f, use('bow_cross_fire_release', 6), 12).some((b) => b.burst));
}
{
  const clock = new AuraClock(), f = fighter();
  play(clock, f, use('snipe'), 30);
  f.hp = 0;
  const b = clock.step(f, 1 / 60);
  check('a knocked out fighter has no aura', b.level === 0 && b.clash === 0);
}
if (failed) throw new Error(`${failed} failed`);
