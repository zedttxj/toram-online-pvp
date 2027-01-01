/**
 * Soul Hunter and Eternal Nightmare body motion: a one-handed lasso swing overhead, one
 * full body spin that follows it, then the release. The off arm never touches the weapon.
 */
import type { AnimState, Target } from './animation';
import type { Pose } from './skeleton';

type Attack = NonNullable<AnimState['attack']>;
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
const blend = (a: Pose, b: Partial<Pose>, k: number): Pose => {
  const out = { ...a };
  for (const key of Object.keys(b) as (keyof Pose)[]) out[key] = a[key] + (b[key]! - a[key]) * k;
  return out;
};

/** The body spin takes the last frames before release. */
export const SPIN_FRAMES = 12;

/** Two-Hand swings from a low, wide base; Halberd stands taller and reaches further. */
const STYLE = {
  soul_hunter_ths: {
    base: { lean: 0.16, thighF: 0.85, kneeF: 1.05, thighB: -0.65, kneeB: 0.6 },
    spin: { lean: 0.2, thighF: 0.95, kneeF: 1.0, thighB: -0.75, kneeB: 0.45, shoulder: 1.55, elbow: 0.15 },
    finish: { lean: 0.45, sway: 7, twist: 0.7, thighF: 1.1, kneeF: 1.4, thighB: -0.85, kneeB: 0.55, shoulder: 0.9, elbow: 0.35 },
  },
  soul_hunter_hb: {
    base: { chest: -0.35, pelvis: -0.8, plant: 1, lean: 0.02, thighF: 0.5, kneeF: 0.6, thighB: -0.5, kneeB: 0.45 },
    spin: { chest: -0.15, pelvis: 0.2, plant: 0, lean: 0.06, thighF: 0.6, kneeF: 0.6, thighB: -0.5, kneeB: 0.35, shoulder: 1.65, elbow: 0.1, lift: 5 },
    finish: { chest: 0.45, pelvis: 1, plant: 1, lean: 0.28, sway: 6, twist: 0.5, thighF: 0.9, kneeF: 0.9, thighB: -0.8, kneeB: 0.3, shoulder: 0.85, elbow: 0.25 },
  },
} as const;

const TAU = Math.PI * 2;

/** A horizontal circle seen from the side: a flattened, continuously increasing blade angle. */
const flatAngle = (phase: number) => {
  const c = Math.cos(phase);
  const n = Math.sin(phase);
  return phase + Math.atan2(-0.65 * n * c, c * c + 0.35 * n * n);
};

/** The arm overhead at one point of the lasso: -PI is behind, 0 is in front. */
const lasso = (phase: number): Partial<Pose> => ({
  shoulder: 2.7 - 0.45 * Math.cos(phase),
  elbow: 0.35 + 0.25 * Math.sin(phase),
  blade: flatAngle(phase),
  twist: 0.45 * Math.cos(phase),
  sway: 4 * Math.cos(phase),
  // The free arm is held out for balance, well clear of the weapon.
  shoulderB: 1.3,
  elbowB: 0.3,
});

export function soulAttack(a: Attack & { id: string }, ready: Pose): Target | null {
  if (a.id === 'eternal_nightmare') {
    // Hunched, weapon grounded, then thrown open as the effect takes hold.
    const open = smooth((a.frame - a.startup) / 4);
    const back = smooth((a.frame - a.startup - a.active - a.recovery * 0.4) / (a.recovery * 0.6));
    const hunch = blend(ready, { chest: 0.45, pelvis: -0.4, plant: 1, lean: 0.4, head: 0.35, kneeF: 1.0, kneeB: 0.8, shoulder: 0.6, elbow: 1.5, blade: 1.5 }, smooth(a.frame / a.startup));
    const flung = blend(hunch, { chest: -0.55, pelvis: 0.6, lean: -0.12, head: -0.35, shoulderB: -1.2, shoulder: 1.9, elbow: 0.4, blade: -1.9 }, open);
    return { pose: blend(flung, ready, back), snap: 0.6, cutting: false };
  }
  const style = STYLE[a.id as keyof typeof STYLE];
  if (!style) return null;
  const spinFrom = a.startup - SPIN_FRAMES;
  if (a.frame < spinFrom) {
    const u = clamp(a.frame / spinFrom);
    // Lift the weapon back, then one circle overhead, gathering speed.
    const rise = smooth(u / 0.25);
    const phase = -Math.PI + TAU * clamp((u - 0.2) / 0.8) ** 1.35;
    return { pose: blend(ready, { ...style.base, ...lasso(phase) }, rise), snap: 0.92, cutting: false };
  }
  const arm = { shoulderB: 1.3, elbowB: 0.15, blade: TAU };
  if (a.frame <= a.startup) {
    // One full turn of the body, carried by the hand coming down and out.
    const u = clamp((a.frame - spinFrom) / SPIN_FRAMES);
    const from = { ...ready, ...style.base, ...lasso(Math.PI) };
    const pose = blend(from, { ...style.spin, ...arm, twist: 0, sway: 0 }, smooth(u * 1.4));
    pose.turn = smooth(u);
    return { pose, snap: 0.92, cutting: false };
  }
  const out = { ...ready, ...style.spin, ...arm, turn: 1 };
  const held = { ...ready, ...style.finish, ...arm, turn: 1, blade: TAU + 0.5 };
  const after = a.frame - a.startup;
  if (after < a.active) return { pose: blend(out, held, smooth(after / a.active)), snap: 0.7, cutting: false };
  const r = clamp((after - a.active) / a.recovery);
  const guard = { ...ready, turn: 1, blade: TAU + ready.blade };
  return { pose: blend(held, guard, smooth((r - 0.2) / 0.8)), snap: 0.6, cutting: false };
}
