/**
 * Two-Hand Sword motion, used only by that class. Both hands stay on the grip, the
 * hips drop into every heavy blow, and each skill has its own path. Hit frames come
 * from the skill data, and contact keys are placed on them.
 * Basic attacks use the shared OVERHEAD and WIDE swings in styles.ts.
 * Blade angle: 0 forward, -1.57 up, 1.57 down, 3.14 back.
 */
import { CLASS_LOOKS } from '../core/appearance';
import { type AnimState, depth, type Target } from './animation';
import { type Pose, solve } from './skeleton';

type Keys = Partial<Pose>;
type Attack = NonNullable<AnimState['attack']>;

/** Low guard, after the footage: hands by the hip, the long blade angled down. */
export const READY: Keys = {
  lean: 0.14, thighF: 0.52, kneeF: 0.5, thighB: -0.48, kneeB: 0.3, shoulder: 0.25, elbow: 0.75, blade: 0.36,
};

/** Arms only, so the shared run keeps its planted feet. Carried back over the shoulder. */
export const carry = (sin: number): Keys => ({ shoulder: 0.75 + 0.05 * sin, elbow: 1.55, shoulderB: 0.2, elbowB: 0.9, blade: -2.45 });

const WIDE: Keys = { sway: 5, twist: 0.7, thighF: 0.75, kneeF: 0.75, thighB: -0.65, kneeB: 0.3 };
const DEEP: Keys = { sway: 7, twist: 0.8, thighF: 1.15, kneeF: 1.5, thighB: -0.85, kneeB: 0.55 };
const COIL: Keys = { sway: -6, twist: -0.8, thighF: 0.6, kneeF: 1.0, thighB: -0.4, kneeB: 0.8 };

export const DODGE: Keys = { ...DEEP, sway: 6, lean: 0.7, head: -0.3, shoulder: 0.25, elbow: 0.7, blade: 3.0 };
export const BLOCK: Keys = { ...COIL, sway: -2, twist: 0, shoulder: 0.95, elbow: 1.0, blade: -1.5, lean: -0.06 };
export const RISE: Keys = { thighF: 1.2, kneeF: 1.8, thighB: 0.1, kneeB: 1.2, lean: 0.12, shoulder: 1.2, elbow: 1.2, blade: -2.2 };
export const FALL: Keys = { thighF: 0.55, kneeF: 0.6, thighB: -0.25, kneeB: 0.5, lean: 0.05, shoulder: 0.9, elbow: 1.2, blade: -1.8 };

/** A key pose, when it is reached, how it eases in, and whether the blade is cutting on the way. */
type Beat = [frame: number, pose: Keys, ease?: 'snap' | 'hold', cut?: boolean];

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const easeOut = (t: number) => 1 - (1 - clamp(t)) ** 3;
const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));

function play(beats: Beat[], frame: number, ready: Pose): Target {
  let from: Beat = [0, {}];
  for (const beat of beats) {
    const [at, keys, ease, cut] = beat;
    if (frame <= at) {
      const t = (frame - from[0]) / Math.max(1, at - from[0]);
      const k = ease === 'snap' ? easeOut(t) : smooth(t);
      const a: Pose = { ...ready, ...from[1] };
      const b: Pose = { ...ready, ...keys };
      const pose = { ...a };
      for (const key of Object.keys(pose) as (keyof Pose)[]) pose[key] = a[key] + (b[key] - a[key]) * k;
      if (cut) Object.assign(pose, depth(a, b, k, pose));
      return { pose, snap: cut ? 0.9 : 0.55, cutting: !!cut };
    }
    from = beat;
  }
  return { pose: { ...ready, ...from[1] }, snap: 0.55, cutting: false };
}

/** Earth Cleaver: lift past the shoulder, then drop the whole weight through the target. */
function cleaver({ startup: s, active, recovery }: Attack): Beat[] {
  const apex: Keys = { ...COIL, shoulder: 2.55, elbow: 0.75, blade: -2.75, lean: -0.3, head: -0.15, dx: -5 };
  const low: Keys = { ...DEEP, shoulder: 1.05, elbow: 0.3, blade: 0.42, lean: 0.55, dx: 10 };
  return [
    [s * 0.55, { ...COIL, shoulder: 1.7, elbow: 1.2, blade: -2.2, lean: -0.05 }],
    [s - 4, apex],
    [s + 1, low, 'snap', true],
    [s + active + recovery * 0.45, { ...low, blade: 0.48, lean: 0.58 }, 'hold'],
    [s + active + recovery, {}],
  ];
}

/**
 * Hammer Slam, after clip 2 at 6.13s and 8.33s: a wide sweeping arc, a short upright
 * hop with the feet together, the blow, then a wide stance with the blade upright.
 */
function hammer({ startup: s, active, recovery }: Attack): Beat[] {
  const together: Keys = { sway: 0, twist: 0, thighF: 0.12, kneeF: 0.3, thighB: -0.08, kneeB: 0.3 };
  const down: Keys = { ...DEEP, shoulder: 1.1, elbow: 0.6, blade: 0.55, lean: 0.4, head: 0.2, dx: 6 };
  const upright: Keys = { ...WIDE, sway: 0, twist: 0.2, shoulder: 0.6, elbow: 1.1, blade: -1.45, lean: 0.06 };
  return [
    [s * 0.22, { ...COIL, shoulder: 2.6, elbow: 0.8, blade: -2.7, lean: -0.15 }],
    [s * 0.56, { ...WIDE, shoulder: 0.8, elbow: 0.3, blade: 0.8, lean: 0.3, dx: 6 }, 'snap', true],
    [s - 3, { ...together, shoulder: 2.3, elbow: 0.7, blade: -1.9, lean: -0.08 }],
    [s + 1, down, 'snap', true],
    [s + active + 4, down, 'hold'],
    [s + active + recovery * 0.45, upright],
    [s + active + recovery * 0.75, upright, 'hold'],
    [s + active + recovery, {}],
  ];
}

/** The hop's height, on its own clock so the arc is round. */
function hammerAir(a: Attack, pose: Pose): void {
  const u = (a.frame - a.startup * 0.56) / (a.startup * 0.44);
  if (u > 0 && u < 1) pose.lift = 26 * 4 * u * (1 - u);
}

/**
 * Lunar Slash, after clip 1 at 0.53-1.17s and clip 2 at 7.2-7.9s: spring up with a
 * rising cut, somersault high in the air, land with a downward cut into a deep wide
 * crouch, then stand with the blade held out level.
 */
function lunar({ startup: s, active, recovery }: Attack): Beat[] {
  const tuck: Keys = { thighF: 1.5, kneeF: 2.1, thighB: 0.6, kneeB: 1.8, lean: 0.25 };
  const crouch: Keys = { ...DEEP, kneeF: 1.9, thighF: 1.35, shoulder: 1.05, elbow: 0.3, blade: 0.42, lean: 0.55, head: -0.1, dx: 12 };
  const level: Keys = { ...WIDE, sway: 0, twist: -0.3, shoulder: 1.2, elbow: 0.4, blade: -0.02, lean: 0.08, dx: 8 };
  return [
    [s * 0.18, { ...COIL, shoulder: 0.2, elbow: 0.6, blade: 1.2, lean: 0.35 }],
    [s * 0.45, { ...tuck, twist: 0.8, shoulder: 2.4, elbow: 0.5, blade: -1.5, lean: -0.15 }, 'snap', true],
    [s * 0.82, { ...tuck, shoulder: 2.2, elbow: 0.9, blade: -2.5 }, undefined, true],
    [s + 1, crouch, 'snap', true],
    [s + active + 6, crouch, 'hold'],
    [s + active + recovery * 0.55, level],
    [s + active + recovery * 0.75, level, 'hold'],
    [s + active + recovery, {}],
  ];
}

/** The leap and the somersault run on their own clocks, apart from the limb beats. */
function lunarAir(a: Attack, pose: Pose): void {
  const { frame, startup: s } = a;
  const u = (frame - s * 0.18) / (s * 0.82);
  if (u > 0 && u < 1) pose.lift = 85 * 4 * u * (1 - u);
  // One forward turn, finished before the landing and kept until the skill ends.
  pose.flip = Math.PI * 2 * smooth((frame - s * 0.36) / (s * 0.52));
}

/**
 * Sonic Blade, after clip 2 at 0.0-0.67s: lean into a run, plant with the sword
 * raised, vanish across the gap, arrive with the blade thrust out low.
 */
function sonic({ startup: s, active, recovery }: Attack): Beat[] {
  const thrust: Keys = { ...DEEP, shoulder: 1.4, elbow: 0.2, blade: 0.12, lean: 0.55, dx: 16 };
  return [
    [s * 0.3, { ...WIDE, shoulder: 0.7, elbow: 1.5, blade: -2.45, lean: 0.55, head: -0.2 }],
    [s * 0.6, { ...COIL, twist: -0.3, shoulder: 1.15, elbow: 1.0, blade: -1.35, lean: 0.02 }],
    [s * 0.75, { ...COIL, twist: -0.6, shoulder: 1.0, elbow: 1.2, blade: -1.25, lean: -0.05 }, 'hold'],
    [s, thrust, 'snap', true],
    [s + active + recovery * 0.55, { ...thrust, blade: 0.28 }, 'hold'],
    [s + active + recovery, {}],
  ];
}

/** Storm Blaze: gather at the hip, then throw the edge out along a straight line. */
function storm({ startup: s, active, recovery }: Attack): Beat[] {
  const gather: Keys = { ...COIL, kneeF: 1.2, twist: -1, shoulder: 0.1, elbow: 0.7, blade: 2.95, lean: 0.3, dx: -7 };
  const release: Keys = { ...WIDE, twist: 1, thighF: 1.0, shoulder: 1.35, elbow: 0.25, blade: -0.15, lean: 0.42, dx: 14 };
  return [
    [s * 0.45, gather],
    [s - 4, { ...gather, lean: 0.38, kneeF: 1.3 }, 'hold'],
    [s + 1, release, 'snap', true],
    [s + active + recovery * 0.5, { ...release, blade: -0.7 }, 'hold'],
    [s + active + recovery, {}],
  ];
}

/** Gladiate: plant the flat of the blade in front and settle behind it. */
function gladiate({ startup: s, active, recovery }: Attack): Beat[] {
  const brace: Keys = { ...WIDE, sway: 0, twist: 0, kneeF: 1.0, kneeB: 0.65, shoulder: 0.85, elbow: 0.85, blade: -1.57, lean: 0.02, dx: -3 };
  return [[s, brace], [s + active + recovery * 0.5, brace, 'hold'], [s + active + recovery, {}]];
}

/** Meteor Breaker: crouch, leap, land on the blade, then drive it in for the shockwave. */
function meteor({ startup: s, active, recovery, at }: Attack): Beat[] {
  const second = s + (at?.[1] ?? active / 2);
  const tuck: Keys = { thighF: 1.3, kneeF: 2.0, thighB: 0.1, kneeB: 1.5, shoulder: 2.5, elbow: 0.7, blade: -2.8, lean: -0.25, lift: 58, dx: 4 };
  const land: Keys = { ...DEEP, shoulder: 1.05, elbow: 0.3, blade: 0.42, lean: 0.52, dx: 16 };
  const drive: Keys = { ...land, shoulder: 0.9, elbow: 0.5, blade: 0.72, lean: 0.62 };
  return [
    [s * 0.3, { ...DEEP, sway: -5, twist: -0.8, shoulder: 0.6, elbow: 1.0, blade: 2.9, lean: 0.3 }],
    [s * 0.75, tuck],
    [s - 4, { ...tuck, blade: -3.0, lift: 44 }],
    [s + 1, land, 'snap', true],
    [second - 3, { ...land, shoulder: 1.35, blade: 0.05, lean: 0.34 }],
    [second + 1, drive, 'snap', true],
    [s + active + recovery * 0.45, drive, 'hold'],
    [s + active + recovery, {}],
  ];
}

/** Support casts: a grounded settle. A buff must not look like a swing. */
function settle({ startup: s, active, recovery }: Attack): Beat[] {
  const set: Keys = { ...COIL, sway: -2, twist: 0, shoulder: 0.9, elbow: 1.1, blade: -1.75, lean: -0.05 };
  return [[s, set], [s + active + recovery * 0.4, set, 'hold'], [s + active + recovery, {}]];
}

const TRACKS: Record<string, (a: Attack) => Beat[]> = {
  cleaver, hammer_slam: hammer, lunar_slash: lunar, sonic_blade: sonic, storm_blaze: storm, gladiate,
  meteor_breaker: meteor, haste: settle, focus: settle, shadow_step: settle,
};

const AIRBORNE: Record<string, (a: Attack, pose: Pose) => void> = { hammer_slam: hammerAir, lunar_slash: lunarAir };

/** Null for anything without its own track, which keeps the shared animation. */
export function attack(a: Attack, ready: Pose): Target | null {
  const track = TRACKS[a.id];
  if (!track) return null;
  const target = play(track(a), a.frame, ready);
  AIRBORNE[a.id]?.(a, target.pose);
  return target;
}

const GRIP = 11;
/** Hand to tip. */
const LENGTH = 107;
/** How far the tip may sink below the ground line, so impacts still bite. */
const BITE = 10;

/** Lays the blade along the floor instead of letting a low swing pass through it. */
export function groundBlade(pose: Pose): Pose {
  const { hand } = solve(pose, CLASS_LOOKS.twohand, GRIP, true);
  const lowest = (BITE + pose.lift - hand.y) / LENGTH;
  if (lowest >= 1 || Math.sin(pose.blade) <= lowest) return pose;
  const flat = Math.asin(Math.max(-1, lowest));
  // Stay on the side the blade is already on: in front of the hand, or behind it.
  return { ...pose, blade: Math.cos(pose.blade) >= 0 ? flat : Math.PI - flat };
}

/**
 * Upper body over the choreography, which already leads with the hips. Heavy and slow:
 * hips take the weight shift, the chest opens wide on the wind-up and folds over the cut,
 * and the head holds the target.
 */
export function torso(p: Pose): Pose {
  const wind = Math.max(0, -p.twist), drive = Math.max(0, p.twist);
  // Arms high with the blade up: the ribs open further.
  const overhead = clamp((p.shoulder - 1.8) / 0.8);
  const chest = p.chest - 0.5 * wind + 0.45 * drive - 0.32 * overhead;
  return { ...p, chest, pelvis: clamp((p.sway + 6) / 12) * 1.4 - 0.7, head: p.head - chest * 0.45 };
}
