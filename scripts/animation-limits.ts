// Evidence for docs/animation/architecture-research.md. Read-only: measures the real animator and skeleton.
import { Animator, readyPose } from '../src/render/animation';
import { solve, type Joints } from '../src/render/skeleton';
import { CLASS_LOOKS } from '../src/core/appearance';
import { skillPool } from '../src/core/loadout';
import { CLASS_FX, skillFx } from '../src/data/fx';
import { SKILLS } from '../src/data/skills';

export const KITS = [['katana', 'daggers'], ['sword', 'dualsword'], ['twohand', 'none'], ['halberd', 'none'], ['mage', 'daggers'], ['bowgun', 'none']] as const;
export function play(Anim: typeof Animator, cls: any, sub: string, id: string) {
  const d = SKILLS[id]; const hits = d.hits || 1;
  const at = d.hitAt ?? Array.from({ length: hits }, (_, i) => Math.round(i * d.active / hits));
  const anim = new Anim(cls); const out: { j: Joints; lift: number; dx: number; gap: number }[] = [];
  const state = (attack: any) => ({ cls, moved: 0, grounded: true, vy: 0, attack, autoSwing: 0, drawsSub: false, dual: sub === 'dualsword', blocking: false, dodging: false, reaction: null, dead: false }) as any;
  for (let i = 0; i < 20; i++) anim.update(state(null), 1);
  for (let frame = 0; frame < d.startup + d.active + d.recovery; frame++) {
    const s = state({ ...d, frame, at, style: skillFx(id).style ?? CLASS_FX[cls as 'mage'].auto });
    // Ask for the target first on a copy, so smoothing loss can be measured.
    const probe = Object.assign(Object.create(Object.getPrototypeOf(anim)), anim);
    const goal = solve((probe as any).target(s, 1).pose, CLASS_LOOKS[cls as 'mage'], null);
    const { pose } = anim.update(s, 1);
    const j = solve(pose, CLASS_LOOKS[cls as 'mage'], null);
    out.push({ j, lift: pose.lift, dx: pose.dx, gap: Math.hypot(j.hand.x - goal.hand.x, j.hand.y - goal.hand.y) });
  }
  return out;
}

if (process.argv[1]?.includes('animation-limits')) {
  const rest = readyPose('sword');
  const a = solve({ ...rest, twist: -1 }, CLASS_LOOKS.sword, null), b = solve({ ...rest, twist: 1 }, CLASS_LOOKS.sword, null);
  console.log('twist -1 to 1 moves: shoulder', Math.abs(b.shoulder.x - a.shoulder.x).toFixed(1), 'px, hips', Math.abs(b.hipF.x - a.hipF.x).toFixed(1), 'px, neck', Math.abs(b.neck.x - a.neck.x).toFixed(1), 'px');
  const c = solve(rest, CLASS_LOOKS.sword, null);
  console.log('torso', Math.hypot(c.neck.x - c.hip.x, c.neck.y - c.hip.y).toFixed(0), 'px, neck height', (-c.neck.y).toFixed(0), 'px');
  console.log('\nkit      skills  foot-slide px (median/worst skill)  frames with a foot >3px off the ground  hand smoothing gap px (median of skill maxima)');
  const mid = (v: number[]) => v.sort((x, y) => x - y)[v.length >> 1];
  for (const [cls, sub] of KITS) {
    const slides: [number, string][] = []; let air = 0, all = 0; const gaps: number[] = [];
    for (const id of skillPool(cls as any, sub as any)) {
      const f = play(Animator, cls, sub, id);
      let slide = 0;
      for (let i = 1; i < f.length; i++) {
        if (f[i].lift > 1 || f[i - 1].lift > 1) continue;
        // The foot that stays lowest is the one bearing weight.
        const key = f[i].j.ankle.y >= f[i].j.ankleB.y ? 'ankle' : 'ankleB';
        slide += Math.abs(f[i].j[key].x - f[i - 1].j[key].x);
      }
      for (const q of f) { if (q.lift > 1) continue; all++; if (Math.min(q.j.ankle.y, q.j.ankleB.y) < -7) air++; }
      slides.push([slide, id]); gaps.push(Math.max(...f.map((q) => q.gap)));
    }
    slides.sort((x, y) => x[0] - y[0]);
    console.log(cls.padEnd(8), String(slides.length).padEnd(7), `${slides[slides.length >> 1][0].toFixed(0)} / ${slides.at(-1)![0].toFixed(0)} (${slides.at(-1)![1]})`.padEnd(36), `${(100 * air / all).toFixed(0)}%`.padEnd(39), mid(gaps).toFixed(0));
  }
}
