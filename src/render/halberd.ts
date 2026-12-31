/**
 * Halberd motion for the skills in docs/skills/halberd/. Cosmetic only: hit frames come from
 * the skill data, and contact poses are placed on them. Other Halberd moves stay shared.
 * Spear angle: 0 forward, -1.57 up, 1.57 down.
 */
import type { AnimState, Target } from './animation';
import type { Pose } from './skeleton';

type Keys = Partial<Pose>;
type Attack = NonNullable<AnimState['attack']>;
/** When a pose is reached, and whether the point is striking on the way there. */
type Beat = [frame: number, pose: Keys, cut?: boolean];

const clamp = (t: number) => Math.min(1, Math.max(0, t));

function play(beats: Beat[], frame: number, ready: Pose): Target {
  let from: Beat = [0, {}];
  for (const beat of beats) {
    const [at, keys, cut] = beat;
    if (frame <= at) {
      const t = clamp((frame - from[0]) / Math.max(1, at - from[0]));
      // Strikes leave fast and settle; everything else eases both ways.
      const k = cut ? 1 - (1 - t) ** 3 : t * t * (3 - 2 * t);
      const a: Pose = { ...ready, ...from[1] };
      const b: Pose = { ...ready, ...keys };
      const pose = { ...a };
      for (const key of Object.keys(pose) as (keyof Pose)[]) pose[key] = a[key] + (b[key] - a[key]) * k;
      return { pose, snap: cut ? 0.9 : 0.55, cutting: !!cut };
    }
    from = beat;
  }
  return { pose: { ...ready, ...from[1] }, snap: 0.55, cutting: false };
}

const LOW: Keys = { thighF: 1.1, kneeF: 1.45, thighB: -0.85, kneeB: 0.6 };
const WIDE: Keys = { thighF: 0.8, kneeF: 0.85, thighB: -0.7, kneeB: 0.3 };
/** Spear drawn right back along the hip, point still on the foe. */
const COIL: Keys = { ...LOW, shoulder: -0.3, elbow: 1.75, blade: -0.06, lean: 0.34, head: -0.12, dx: -10, twist: -0.8, sway: -5 };
const REACH: Keys = { ...WIDE, shoulder: 1.5, elbow: 0.08, blade: 0.02, lean: 0.44, dx: 17, twist: 0.9, sway: 8 };

/** Charge stance, a low rush, the thrust, then a rising sweep for the forward burst. */
const draconic = ({ startup: s, active, recovery }: Attack): Beat[] => [
  [s - 1, COIL],
  [s + 6, { ...COIL, lean: 0.62, dx: 0 }],
  [s + 10, REACH, true],
  [s + 16, { ...LOW, shoulder: 0.5, elbow: 0.8, blade: 0.75, lean: 0.4, twist: -0.5 }],
  [s + 24, { ...WIDE, shoulder: 1.9, elbow: 0.3, blade: -1.05, lean: 0.12, dx: 10, twist: 0.9 }, true],
  [s + active + recovery * 0.5, { ...WIDE, shoulder: 1.7, elbow: 0.4, blade: -0.9, lean: 0.1 }],
  [s + active + recovery, {}],
];

/** Coil, leap, two downward strikes, then a hop back to where it began. */
const dragonTooth = ({ startup: s, active, recovery }: Attack): Beat[] => {
  const air: Keys = { thighF: 1.4, kneeF: 2.1, thighB: 0.2, kneeB: 1.6 };
  const stab: Keys = { ...air, shoulder: 1.2, elbow: 0.25, blade: 0.75, lean: 0.4, lift: 46, dx: 8 };
  return [
    [s * 0.75, { ...LOW, shoulder: 0.4, elbow: 1.5, blade: -0.7, lean: 0.45 }],
    [s + 7, { ...air, shoulder: 2.7, elbow: 0.7, blade: 0.35, lean: -0.2, lift: 100 }],
    [s + 13, stab, true],
    [s + 16, { ...stab, shoulder: 2.5, elbow: 1.0, blade: 0.9, lean: -0.1, lift: 56 }],
    [s + 19, { ...LOW, shoulder: 0.85, elbow: 0.2, blade: 1.05, lean: 0.62, lift: 4, dx: 14 }, true],
    [s + 24, { ...LOW, shoulder: 0.85, elbow: 0.2, blade: 1.05, lean: 0.62, dx: 14 }],
    [s + 31, { ...air, shoulder: 1.4, elbow: 0.9, blade: 0.3, lean: -0.3, lift: 62 }],
    [s + 38, { ...LOW, shoulder: 0.5, elbow: 1.2, blade: -0.4, lean: 0.2 }],
    [s + active + recovery, {}],
  ];
};

/** Three thrusts at chest, waist and throat height, each pulled fully back first. */
function strikeStab({ startup: s, active, recovery, at = [0, 5, 10] }: Attack): Beat[] {
  const beats: Beat[] = [[s - 4, COIL]];
  at.forEach((hit, i) => {
    const height = [-0.04, 0.16, -0.22][i % 3];
    beats.push([s + hit, { ...REACH, blade: height, dx: 13 + i * 3 }, true]);
    if (i < at.length - 1) beats.push([s + hit + 2, { ...COIL, blade: height * 0.5, dx: -2, shoulder: 0.1 }]);
  });
  beats.push([s + active + recovery * 0.4, REACH], [s + active + recovery, {}]);
  return beats;
}

/** A tall two-handed thrust that stays in the wound and twists. */
const chronos = ({ startup: s, active, recovery }: Attack): Beat[] => [
  [s * 0.7, { ...WIDE, shoulder: 2.1, elbow: 1.3, blade: 0.3, lean: -0.12, dx: -8, twist: -0.9 }],
  [s + 1, { ...REACH, blade: 0.2 }, true],
  [s + active + 6, { ...REACH, blade: -0.14, twist: 0.4 }],
  [s + active + recovery, {}],
];

/** Spear raised, then five thrusts thrown from alternating heights. */
function dimension({ startup: s, active, recovery, at = [0, 8, 16, 24, 32] }: Attack): Beat[] {
  const raised: Keys = { ...WIDE, shoulder: 2.75, elbow: 0.55, blade: -1.55, lean: -0.14, head: -0.2 };
  const beats: Beat[] = [[s * 0.45, raised], [s - 5, { ...raised, lean: -0.22 }]];
  at.forEach((hit, i) => {
    const high = i % 2 === 0;
    beats.push([s + hit, { ...REACH, shoulder: high ? 1.95 : 1.05, blade: high ? 0.5 : -0.35, lean: high ? 0.3 : 0.5 }, true]);
    beats.push([s + hit + 3, { ...COIL, blade: high ? -0.3 : 0.3, dx: 0 }]);
  });
  beats.push([s + active + recovery * 0.5, raised], [s + active + recovery, {}]);
  return beats;
}

/** Spear goes to the back; a low dart in and a short dagger stab. */
const assassin = ({ startup: s, active, recovery }: Attack): Beat[] => [
  [4, { ...LOW, draw: 1, shoulder: 0.2, elbow: 1.7, shoulderB: -0.5, elbowB: 1.6, lean: 0.55, head: -0.2 }],
  [s - 2, { ...LOW, draw: 1, shoulder: -0.5, elbow: 2.0, shoulderB: 0.9, elbowB: 1.2, lean: 0.62, dx: -4 }],
  [s + 1, { ...WIDE, draw: 1, shoulder: 1.55, elbow: 0.1, shoulderB: -0.8, elbowB: 1.1, lean: 0.42, dx: 14, twist: 0.9 }, true],
  [s + active + recovery * 0.45, { ...WIDE, draw: 1, shoulder: 1.35, elbow: 0.3, shoulderB: -0.5, elbowB: 1.0, lean: 0.3, dx: 8 }],
  [s + active + recovery, {}],
];

const backstep = ({ startup: s, active, recovery }: Attack): Beat[] => [
  [3, { draw: 1, thighF: 0.2, kneeF: 0.9, thighB: -0.3, kneeB: 0.9, shoulder: 0.9, elbow: 1.4, shoulderB: 0.5, elbowB: 1.5, lean: -0.25, lift: 16 }],
  [9, { draw: 1, thighF: 1.0, kneeF: 1.5, thighB: -0.1, kneeB: 1.3, shoulder: 0.7, elbow: 1.6, shoulderB: 0.4, elbowB: 1.6, lean: -0.1, lift: 20 }],
  [14, { ...LOW, draw: 1, shoulder: 0.3, elbow: 1.7, shoulderB: 0.6, elbowB: 1.5, lean: 0.3 }],
  [s + active + recovery, {}],
];

const TRACKS: Record<string, (a: Attack) => Beat[]> = {
  draconic_charge: draconic, dragon_tooth: dragonTooth, strike_stab: strikeStab, chronos_drive: chronos,
  infinite_dimension: dimension, assassin_stab: assassin, backstep,
};

export function attack(a: Attack, ready: Pose): Target | null {
  const track = TRACKS[a.id];
  return track ? play(track(a), a.frame, ready) : null;
}
