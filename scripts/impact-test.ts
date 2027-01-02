/** Which hits feel heavy, what they sound like and how long the target reacts. Drawing and sound only. */
import { cuesFor } from '../src/audio/combat';
import { makeLoadout } from '../src/core/loadout';
import { Match } from '../src/core/Match';
import { hitWeight, Weight } from '../src/data/weight';
import type { ClassId, GameEvent, InputFrame } from '../src/core/types';
import { ReactionTracker, TIMING } from '../src/render/reactions';

let failed = 0;
const check = (name: string, ok: boolean) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`); if (!ok) failed++; };
const src = (cls: ClassId, skill: string | null = null, smite = false) => ({ cls, id: 0 as const, skill, smite });
const hit = (cls: ClassId, skill: string | null, more = false): GameEvent =>
  ({ type: 'hit', amount: 1, x: 0, y: 0, heavy: false, src: src(cls, skill), target: 1, dir: 1, more });

check('a plain auto is light', hitWeight(src('katana')) === Weight.Light);
check('a heavy skill is heavy whatever it deals', hitWeight(src('twohand', 'hammer_slam')) === Weight.Heavy);
check('middle blows stay light', hitWeight(src('twohand', 'meteor_breaker'), true) === Weight.Light);
check('Smite is at least heavy', hitWeight(src('sword', null, true)) === Weight.Heavy);
check('a finisher layers body and tail', cuesFor(hit('knuckle', 'goliath_punch')).join() === 'hitFist,body,tail');
check('Marksman arrows are left to the bow', cuesFor(hit('marksman', null)).length === 0);
check('a Bowgun finisher is heard', cuesFor(hit('bowgun', 'vanquisher')).join() === 'arrowHit,body,tail');
check("a decoy's arrow is light", hitWeight(src('marksman', 'bow_arrow')) === Weight.Light);

// Every shot of a multi-shot cast but the last is marked as having more to come.
{
  const lo = { ...makeLoadout('mage', 'none'), combos: [] };
  const m = new Match({ ...lo, hotbars: { [`${lo.cls}+${lo.sub}`]: ['magic_lances'] } }, { ...makeLoadout('twohand', 'none'), combos: [] }, 7);
  const [a, b] = m.fighters;
  a.x = 420; b.x = 620; a.autoOn = b.autoOn = false; a.mp = 3000; b.hp = 1e9;
  const marks: boolean[] = [];
  const idle = (pressed: string[] = []) => ({ left: false, right: false, block: false, pressed }) as InputFrame;
  for (let i = 0; i < 300; i++) {
    m.step([idle(i === 0 ? ['slot0'] : []), idle()]);
    for (const e of m.events.splice(0)) if (e.type === 'hit') marks.push(!!e.more);
  }
  check(`only the last lance lands at full weight (${marks.join()})`, marks.length > 1 && marks.indexOf(false) === marks.length - 1);
}

/** Frames a flinch stays up when the target does nothing. */
function flinch(weight: Weight): number {
  const t = new ReactionTracker();
  t.hit(weight);
  let n = 0;
  while (t.update({ stun: 0, busy: false }, 1) && n < 200) n++;
  return n;
}
check('a light jolt is short', flinch(Weight.Light) === 22);
check('a heavy one lasts the full flinch', flinch(Weight.Heavy) === TIMING.flinch);

const t = new ReactionTracker();
t.hit(Weight.Heavy);
t.update({ stun: 0, busy: false }, 1);
t.hit(Weight.Light);
check('a tap does not cut a fresh heavy flinch short', t.update({ stun: 0, busy: false }, 1)?.weight === Weight.Heavy);

if (failed) throw new Error(`${failed} failed`);
