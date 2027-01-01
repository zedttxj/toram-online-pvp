/** Landing and knockdown pose checks: `npm run test:landing`. */
import { Match } from '../src/core/Match';
import { makeLoadout } from '../src/core/loadout';
import { compression, touchdown } from '../src/render/landing';
import { type Reaction, reactionFrame, ReactionTracker, TIMING } from '../src/render/reactions';
import type { Pose } from '../src/render/skeleton';

let failed = 0;
const ok = (pass: boolean, what: string, got: unknown = '') => {
  console.log(pass ? 'PASS' : 'FAIL', what, got);
  if (!pass) failed++;
};

// Landing
const [light, heavy] = [touchdown('katana', 16), touchdown('twohand', 16)];
ok(heavy.strength > light.strength && heavy.duration > light.duration, 'a Two-Hand Sword lands deeper and longer than a Katana',
  `${light.duration}f vs ${heavy.duration}f`);
ok(compression(0) === 0 && compression(1) === 0 && compression(0.22) > 0.99 && compression(0.75) < 0, 'compresses fast, rebounds, settles');

// Knockdown, played over combat's 75 frames
const ready = new Proxy({} as Record<string, number>, { get: (o, k: string) => o[k] ?? 0 }) as unknown as Pose;
function tumble(dir: 1 | -1, power: number) {
  return Array.from({ length: 76 }, (_, i) => {
    const r: Reaction = { kind: 'tumble', elapsed: i, remaining: 75 - i, dir, power };
    return reactionFrame(r, 'katana', ready);
  });
}
const back = tumble(1, 0.8);
const front = tumble(-1, 0.8);
ok(back[30].tilt === 1 && front[30].tilt === -1, 'falls on its back, or on its face when hit from behind');
ok(back[75].tilt === 0 && front[75].tilt === 0, 'upright exactly when control returns');
const jump = (frames: typeof back) => Math.max(...frames.slice(1).map((f, i) => Math.abs(f.tilt - frames[i].tilt)));
ok(jump(back) < 0.15 && jump(front) < 0.15, 'the body never snaps between angles', jump(back).toFixed(3));
const peak = (p: number) => Math.max(...tumble(1, p).slice(0, TIMING.fall).map((f) => f.hop));
ok(peak(1) > peak(0.2) && peak(0) === 0, 'a harder hit lifts the body further', `${peak(0.2).toFixed(1)} vs ${peak(1).toFixed(1)}`);

// Which way, from the knockback
const read = (push: number) => {
  const t = new ReactionTracker();
  t.hit();
  return t.update({ stun: 20, busy: false, push }, 1)!;
};
ok(read(-8).dir === 1 && read(8).dir === -1 && read(-12).power === 1 && read(-2).power < 0.3, 'direction and force come from knockback');

// Visual only: a landing never delays an input
const m = new Match({ ...makeLoadout('twohand', 'none'), combos: [] }, { ...makeLoadout('katana', 'daggers'), combos: [] }, 1);
const [f] = m.fighters;
f.autoOn = m.fighters[1].autoOn = false;
const press = (pressed: ('jump')[]) => m.step([{ left: false, right: false, block: false, pressed }, { left: false, right: false, block: false, pressed: [] }]);
press(['jump']);
while (!f.grounded) press([]);
press(['jump']);
ok(!f.grounded, 'can jump again on the frame after landing');

console.log('failed', failed);
process.exitCode = failed ? 1 : 0;
