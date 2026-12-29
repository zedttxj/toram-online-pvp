/** Which hits pause, and that pausing never touches the match: `npm run test:hitstop`. */
import { hotbar, makeLoadout } from '../src/core/loadout';
import { Match } from '../src/core/Match';
import type { GameEvent, InputFrame } from '../src/core/types';
import { HITSTOP } from '../src/data/hitstop';
import { HitStop } from '../src/render/impact';

let failed = 0;
const ok = (pass: boolean, what: string, got: unknown = '') => {
  console.log(pass ? 'PASS' : 'FAIL', what, got);
  if (!pass) failed++;
};
const idle = (pressed: string[] = []) => ({ left: false, right: false, block: false, pressed }) as InputFrame;

function play(mine: string[], opts: { buff?: boolean; stacks?: boolean; foe?: string; foeAt?: number; mineAt?: number; gap?: number } = {}) {
  const loadout = { ...makeLoadout('katana', 'daggers'), combos: [] };
  const other = { ...makeLoadout('twohand', 'none'), combos: [] };
  const m = new Match(loadout, other, 1);
  const [k, t] = m.fighters;
  k.x = 420;
  t.x = 420 + (opts.gap ?? 80);
  k.autoOn = t.autoOn = false;
  if (opts.buff) k.ransei = { frames: 600, stacks: 3 };
  if (opts.stacks) k.stacks = 5;
  const events: GameEvent[] = [];
  let stalled = 0;
  for (let i = 0; i < 200; i++) {
    const at = i - (opts.mineAt ?? 0);
    const press = mine[at === 0 ? 0 : at === 3 ? 1 : -1];
    const before = m.timeLeft;
    m.step([
      idle(press ? [`slot${hotbar(loadout).indexOf(press)}`] : []),
      idle(opts.foe && i === (opts.foeAt ?? 0) ? [opts.foe] : []),
    ]);
    if (m.timeLeft === before) stalled++;
    events.push(...m.events.splice(0));
  }
  return {
    pauses: events.flatMap((e) => (e.type === 'hitstop' ? [e.frames] : [])),
    hits: events.filter((e) => e.type === 'hit' && e.src.id === 0).length,
    parried: events.some((e) => e.type === 'deflect'),
    stalled,
  };
}

const divine = play(['shadowless', 'garyou'], { stacks: true });
ok(JSON.stringify(divine.pauses) === `[${HITSTOP.divineSlash}]`, 'Divine Slash pauses once, on its hit', divine.pauses);
const plain = play(['kasumisetsu']);
ok(plain.hits === 4 && plain.pauses.length === 0, 'Kasumisetsu without the buff never pauses', `${plain.hits} hits`);
const buffed = play(['kasumisetsu'], { buff: true });
ok(buffed.hits === 5 && JSON.stringify(buffed.pauses) === `[${HITSTOP.kasumisetsuFinisher}]`, 'with the buff, only the last of five pauses', buffed.pauses);
// The foe swings first, so the hit arrives inside the parry window before Zantei's own cut.
const parry = play(['zantei'], { foe: 'auto', mineAt: 6 });
ok(parry.parried && JSON.stringify(parry.pauses) === `[${HITSTOP.zanteiCounter}]`, 'a parry whose counter lands pauses once', parry.pauses);
const slash = play(['zantei']);
ok(!slash.parried && slash.hits === 4 && slash.pauses.length === 0, 'Zantei without a parry never pauses', `${slash.hits} hits`);
const away = play(['zantei'], { gap: 600 });
ok(away.pauses.length === 0, 'activating Zantei alone never pauses');
const basics = play(['tenryu']);
ok(basics.hits > 0 && basics.pauses.length === 0, 'other skills never pause');
ok([divine, plain, buffed, parry, slash, basics].every((r) => r.stalled === 0), 'the match never stops');

// The picture holds, then catches up.
const clock = new HitStop();
clock.trigger(8);
const held = Array.from({ length: 40 }, () => clock.step(1));
ok(!held[0] && held.filter(Boolean).length === 8 && clock.lag === 0, 'contact is drawn, held 8 frames, then caught up');

console.log('failed', failed);
process.exitCode = failed ? 1 : 0;
