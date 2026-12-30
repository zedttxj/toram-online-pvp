// Aerial Cut activation: which ways of pressing forward unleash it.
import { Match } from '../src/core/Match';
import * as L from '../src/core/loadout';

const idle = () => ({ left: false, right: false, block: false, pressed: [] as any[] });
function spin(opts: { holdBefore?: boolean; tapAt?: number; mp?: number; back?: boolean }) {
  const l = L.makeLoadout('sword', 'dualsword'); l.combos = [];
  const d = L.makeLoadout('twohand', 'none'); d.combos = [];
  const m = new Match(l, d, 1, { competitive: false, dummy: { infiniteHealth: true } });
  const [a, b] = m.fighters; a.x = 300; b.x = 700; a.autoOn = b.autoOn = false;
  const dir = () => ({ right: !opts.back, left: !!opts.back });
  if (opts.holdBefore) m.step([{ ...idle(), ...dir() }, idle()]);
  m.step([{ ...idle(), ...(opts.holdBefore ? dir() : {}), pressed: ['slot' + L.hotbar(l).indexOf('spinning_slash')] as any }, idle()]);
  if (opts.mp !== undefined) a.mp = opts.mp;
  const seen: string[] = [];
  for (let i = 1; i < 120; i++) {
    const hold = opts.holdBefore || (opts.tapAt !== undefined && i >= opts.tapAt && i < opts.tapAt + 4);
    m.step([{ ...idle(), ...(hold ? dir() : {}) }, idle()]);
    const id = a.action?.def.id; if (id && seen[seen.length - 1] !== id) seen.push(id);
  }
  return seen.includes('aerial_cut');
}
const cases: [string, Parameters<typeof spin>[0], boolean][] = [
  ['fresh forward press during the spin', { tapAt: 12 }, true],
  ['forward already held when the spin starts', { holdBefore: true }, false],
  ['back press', { tapAt: 12, back: true }, false],
  ['press after the spin has finished hitting', { tapAt: 50 }, false],
  ['fresh press with no MP left', { tapAt: 12, mp: 0 }, false],
];
let failed = 0;
for (const [what, opts, expected] of cases) {
  const got = spin(opts); if (got !== expected) failed++;
  console.log(got === expected ? 'PASS' : 'FAIL', `${what}: ${got ? 'Aerial Cut' : 'no Aerial Cut'}`);
}
if (failed) throw new Error(failed + ' checks failed');
