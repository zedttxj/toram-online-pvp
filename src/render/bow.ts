/**
 * Bow skill animation. Every shot runs the same five phases: anticipation, load, drive,
 * follow-through and recovery, and inside each change of pose the body moves from the
 * ground up: legs and hips, torso, shoulders, arms, bow, head.
 * See docs/skills/bow-animation-and-vfx-research.md.
 * `pull` draws the string, and the off hand follows it.
 */
import type { AnimState, Target } from './animation';
import type { Pose } from './skeleton';

type Keys = Partial<Pose>;
type Attack = NonNullable<AnimState['attack']>;

/** Side on, bow arm straight out. */
const AIM: Keys = { twist: -0.6, thighF: 0.5, kneeF: 0.2, thighB: -0.5, kneeB: 0.1, shoulder: 1.57, elbow: 0, blade: 0, lean: -0.04, sway: 0 };
const NOCK: Keys = { ...AIM, shoulder: 1.15, elbow: 0.55, blade: 0.35, pull: 0.08, lean: 0.08 };
const FULL: Keys = { ...AIM, pull: 1, twist: -0.8, lean: -0.08 };
/** The string hand flies back past the ear. */
const LOOSE: Keys = { ...AIM, pull: 0, shoulderB: -1.75, elbowB: 2.9 };
const CROUCH: Keys = { thighF: 1.05, kneeF: 1.5, thighB: -0.45, kneeB: 1.1 };
/** After a power shot the string arm opens out behind instead of folding to the face. */
const FLUNG: Keys = { ...AIM, pull: 0, shoulderB: -1.7, elbowB: 0.35 };
/** The long lunge of a power shot: front leg reaching, back knee deep. */
const LUNGE: Keys = { thighF: 1.35, kneeF: 0.75, thighB: -0.15, kneeB: 1.85 };
/** Bow to the sky, weight on the back leg. */
const SKY: Keys = { shoulder: 2.55, elbow: 0.05, blade: -1.0, lean: -0.46, head: -0.45, thighF: 0.75, kneeF: 0.2, thighB: -0.35, kneeB: 0.55, sway: -5 };

/** How late each part starts within a change of pose, as a share of that change. */
const ORDER: Partial<Record<keyof Pose, number>> = {
  thighF: 0, kneeF: 0, thighB: 0, kneeB: 0, sway: 0, dx: 0, lift: 0,
  pelvis: 0.04, plant: 0,
  lean: 0.1, chest: 0.14, twist: 0.18,
  shoulder: 0.24, shoulderB: 0.24,
  elbow: 0.32, elbowB: 0.32, blade: 0.34, pull: 0.32,
  head: 0.42,
};
const LAST = 0.42;
/** The string and the hand on it move on the shot frame, whatever the body is doing. */
const STRING: (keyof Pose)[] = ['pull', 'shoulderB', 'elbowB'];

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const inOut = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
const out = (t: number) => 1 - (1 - clamp(t)) ** 3;

/** `a` to `b` at share `s` of the change, each part on its own delayed clock. */
function sequence(a: Pose, b: Pose, s: number, ease: (t: number) => number = inOut): Pose {
  const pose = { ...a };
  for (const key of Object.keys(pose) as (keyof Pose)[]) {
    pose[key] = a[key] + (b[key] - a[key]) * ease((s - (ORDER[key] ?? LAST / 2)) / (1 - LAST));
  }
  return pose;
}

interface Move {
  /** Stance and tension before the draw. */
  anticipate: Keys;
  /** Weight shifted, shoulders set, bow drawn. */
  load: Keys;
  /** The body committed into the shot. */
  drive: Keys;
  /** Where momentum carries it. */
  follow: Keys;
  /** Shares of the startup at which anticipation and load are complete. */
  at: [number, number];
  /** Frames before the shot that the hips start to drive, and after it that the drive lands. */
  lead: number;
  land: number;
  /** Frames after the shot: follow-through complete, then recovery starts. */
  carry: number;
  hold: number;
  /** How much a held draw breathes and trembles. */
  strain?: number;
}

const MOVES: Record<string, Move> = {
  // Coil over the back foot, then throw the whole body into a long lunge.
  pierce_shot: {
    anticipate: { ...NOCK, ...CROUCH, sway: -5, lean: 0.02, twist: -0.2, head: 0.1 },
    load: { ...FULL, thighF: 1.0, kneeF: 0.9, thighB: -0.5, kneeB: 0.9, sway: -6, twist: -1, lean: -0.14, dx: -3 },
    drive: { ...FLUNG, ...LUNGE, sway: 5, twist: 0.6, lean: 0.2, dx: 8, head: 0.12 },
    follow: { ...FLUNG, ...LUNGE, shoulderB: -2.05, shoulder: 1.36, blade: 0.3, sway: 6, twist: 0.8, lean: 0.26, dx: 9, head: 0.14 },
    at: [0.3, 0.75], lead: 4, land: 3, carry: 8, hold: 11,
  },
  // Weight goes forward first so the hop back has something to push against.
  retrograde_shot: {
    anticipate: { ...NOCK, thighF: 0.95, kneeF: 1.1, thighB: -0.5, kneeB: 0.5, sway: 6, lean: 0.3, head: 0.15 },
    load: { ...FULL, ...CROUCH, sway: 3, lean: 0.15 },
    drive: { ...FLUNG, lean: -0.32, twist: 0.3, thighF: 1.1, kneeF: 0.7, thighB: -0.1, kneeB: 1.5, lift: 16, dx: -6, sway: -5, head: 0.1 },
    follow: { ...NOCK, pull: 0, thighF: 0.95, kneeF: 0.75, thighB: -0.8, kneeB: 0.8, lean: 0.24, sway: -6, dx: -4, lift: 0 },
    at: [0.35, 0.75], lead: 3, land: 3, carry: 14, hold: 17,
  },
  // Sink, gather the bow in, then raise it to open the loading circle.
  bow_cross_fire: {
    anticipate: { thighF: 0.7, kneeF: 0.9, thighB: -0.4, kneeB: 0.7, shoulder: 0.7, elbow: 0.9, blade: 0.3, lean: 0.2, head: 0.2 },
    load: { ...CROUCH, shoulder: 0.9, elbow: 1.35, blade: -0.2, lean: 0.28, head: 0.18, twist: -0.5, pull: 0 },
    drive: { ...CROUCH, shoulder: 2.0, elbow: 0.15, blade: -0.6, lean: -0.12, head: -0.15, twist: 0.2, pull: 0 },
    follow: { thighF: 0.8, kneeF: 0.95, thighB: -0.4, kneeB: 0.8, shoulder: 1.6, elbow: 0.3, blade: -0.3, lean: -0.02, head: 0 },
    at: [0.3, 0.6], lead: 5, land: 3, carry: 8, hold: 9,
  },
  // Raise the bow overhead, draw it down into a wide stance, and ride a heavy recoil.
  bow_cross_fire_release: {
    anticipate: { ...NOCK, shoulder: 2.25, elbow: 0.45, blade: -0.75, thighF: 0.5, kneeF: 0.5, thighB: -0.5, kneeB: 0.5, lean: -0.05, head: 0.05 },
    load: { ...FULL, thighF: 0.95, kneeF: 0.95, thighB: -0.85, kneeB: 0.35, twist: -1, lean: -0.12, sway: -4 },
    drive: { ...FLUNG, shoulderB: -1.95, thighF: 1.15, kneeF: 0.75, thighB: -0.95, kneeB: 0.5, lean: -0.34, head: -0.16, dx: -13, twist: 0.7, sway: -7 },
    follow: { ...FLUNG, shoulderB: -2.25, elbowB: 0.2, shoulder: 1.38, blade: 0.65, thighF: 1.0, kneeF: 0.65, thighB: -0.95, kneeB: 0.75, lean: -0.18, dx: -16, twist: 0.85, sway: -5 },
    at: [0.36, 0.8], lead: 3, land: 3, carry: 11, hold: 19, strain: 0.7,
  },
  // Settle long and low, hold almost still, and barely move but for the string hand.
  snipe: {
    anticipate: { ...NOCK, thighF: 1.1, kneeF: 0.9, thighB: -0.4, kneeB: 1.3, sway: -2, lean: 0.14, head: 0.14 },
    load: { ...FULL, ...LUNGE, thighF: 1.5, kneeF: 1.0, kneeB: 2.2, lean: 0.06, head: 0.08, sway: -1 },
    drive: { ...FLUNG, ...LUNGE, thighF: 1.5, kneeF: 1.0, kneeB: 2.2, lean: -0.2, dx: -7, sway: -4, shoulderB: -1.5, elbowB: 0.9 },
    follow: { ...FLUNG, ...LUNGE, thighF: 1.45, kneeF: 0.95, kneeB: 2.15, lean: -0.1, dx: -8, shoulder: 1.45, blade: 0.35, sway: -3 },
    at: [0.22, 0.45], lead: 2, land: 2, carry: 9, hold: 20, strain: 1,
  },
  // Dip, arch back to the sky, then let the bow fall forward over flexing knees.
  volley: {
    anticipate: { ...NOCK, thighF: 0.8, kneeF: 1.0, thighB: -0.4, kneeB: 0.9, lean: 0.22, shoulder: 0.9, blade: 0.4, head: 0.15 },
    load: { ...FULL, ...SKY },
    drive: { ...FLUNG, ...SKY, shoulderB: -1.1, lean: -0.3, sway: 2, head: -0.35 },
    follow: { ...FLUNG, shoulder: 1.55, blade: 0.25, shoulderB: -1.45, lean: 0.06, head: -0.1, thighF: 0.75, kneeF: 0.6, thighB: -0.45, kneeB: 0.65, sway: 3 },
    at: [0.3, 0.8], lead: 4, land: 4, carry: 13, hold: 15,
  },
  // Lift the bow straight up and keep it there, pointing at the sky that answers.
  satellite_arrow: {
    anticipate: { ...NOCK, shoulder: 1.9, elbow: 0.5, blade: -0.5, thighF: 0.5, kneeF: 0.7, thighB: -0.3, kneeB: 0.65, lean: 0.12 },
    load: { ...FULL, ...SKY, shoulder: 3.0, blade: -1.45, head: -0.5 },
    drive: { ...FLUNG, ...SKY, shoulderB: -1.0, shoulder: 3.05, blade: -1.45, head: -0.58, thighF: 0.45, kneeF: 0.05, thighB: -0.25, kneeB: 0.15, sway: 1, lean: -0.3 },
    follow: { ...FLUNG, ...SKY, shoulderB: -1.55, elbowB: 0.2, shoulder: 3.0, blade: -1.4, head: -0.5, lean: -0.36 },
    at: [0.35, 0.82], lead: 3, land: 3, carry: 7, hold: 9,
  },
  // Wind back, plant an arrow low in front, then step back through it.
  decoy_shot: {
    anticipate: { ...NOCK, thighF: 0.4, kneeF: 0.7, thighB: -0.6, kneeB: 0.8, sway: -5, lean: -0.1, twist: -0.9, shoulder: 1.7, blade: -0.4 },
    load: { ...CROUCH, pull: 0.75, shoulder: 0.7, elbow: 0.2, blade: 0.9, lean: 0.45, head: 0.2, twist: -0.6, sway: 3 },
    drive: { ...AIM, shoulder: 0.42, blade: 1.2, lean: 0.3, sway: 1, dx: -3, twist: 0.3, head: 0.2, thighF: 1.0, kneeF: 1.2, thighB: -0.5, kneeB: 0.9, pull: 0 },
    follow: { ...AIM, shoulder: 0.8, blade: 0.6, lean: -0.14, sway: -5, dx: -9, shoulderB: -1.1, elbowB: 0.6, pull: 0, thighF: 0.75, kneeF: 0.25, thighB: -0.65, kneeB: 0.8 },
    at: [0.25, 0.55], lead: 3, land: 2, carry: 8, hold: 9, strain: 0.4,
  },
};

/**
 * Torso and hips for each shot, as [anticipate, load, drive, follow]. An archer opens
 * the chest (negative) to finish the draw and keeps it open through the release; the
 * pelvis only turns on shots thrown from the hips. `plant` is left off when a move
 * hops, leaps or kneels.
 */
const BODY: Record<string, { chest: number[]; pelvis: number[]; plant: number }> = {
  pierce_shot: { chest: [0.18, -0.4, 0.3, 0.38], pelvis: [-0.5, -0.9, 0.9, 1], plant: 1 },
  retrograde_shot: { chest: [0.25, -0.2, -0.3, 0.15], pelvis: [0.3, -0.5, 0.4, 0], plant: 0 },
  bow_cross_fire: { chest: [0.25, 0.3, -0.35, -0.2], pelvis: [0, -0.4, 0.2, 0], plant: 1 },
  bow_cross_fire_release: { chest: [-0.15, -0.45, -0.25, -0.35], pelvis: [-0.3, -0.9, 0.6, 0.8], plant: 1 },
  snipe: { chest: [0.15, -0.28, -0.36, -0.22], pelvis: [-0.2, -0.4, -0.3, -0.3], plant: 0 },
  volley: { chest: [0.28, -0.4, -0.3, 0.1], pelvis: [0, 0.6, 0.6, 0], plant: 1 },
  satellite_arrow: { chest: [0.1, -0.4, -0.35, -0.45], pelvis: [0, 0.5, 0.5, 0.3], plant: 1 },
  decoy_shot: { chest: [-0.3, 0.35, 0.3, -0.25], pelvis: [-0.8, -0.3, 0.5, -0.3], plant: 1 },
  auto: { chest: [0.15, -0.25, -0.18, -0.24], pelvis: [-0.15, -0.35, -0.2, -0.15], plant: 1 },
};

/** The five phases, for a shot that leaves on frame `shot` of an animation `end` frames long. */
function play(move: Move, frame: number, shot: number, end: number, ready: Pose, body = BODY.auto): Target {
  const at = (keys: Keys): Pose => ({ ...ready, ...keys });
  const [anticipate, load, drive, follow] = [move.anticipate, move.load, move.drive, move.follow].map((keys, i) =>
    at({ ...keys, chest: body.chest[i], pelvis: body.pelvis[i], plant: body.plant }));
  const [gathered, drawn] = [shot * move.at[0], shot * move.at[1]];
  const begin = Math.max(drawn, shot - move.lead);
  const target = (pose: Pose, snap = 0.72): Target => ({ pose, snap, cutting: false });

  if (frame < gathered) return target(sequence(ready, anticipate, frame / gathered));
  if (frame < drawn) return target(sequence(anticipate, load, (frame - gathered) / (drawn - gathered)));
  if (frame < shot) {
    // The drive starts in the hips while the string is still held.
    const pose = sequence(load, drive, (frame - begin) / (shot + move.land - begin), out);
    for (const key of STRING) pose[key] = load[key];
    // Aiming: the draw creeps tighter, the chest rises and the hands tremble.
    const held = clamp((frame - drawn) / Math.max(1, begin - drawn));
    const strain = (move.strain ?? 0.3) * held;
    pose.lean -= 0.035 * strain;
    pose.twist -= 0.12 * strain;
    pose.dx += Math.sin(frame * 1.7) * 0.4 * strain;
    return target(pose);
  }
  const since = frame - shot;
  if (since < move.carry) {
    const landing = sequence(load, drive, (frame - begin) / (shot + move.land - begin), out);
    for (const key of STRING) landing[key] = drive[key];
    return target(since < move.land ? landing : sequence(drive, follow, (since - move.land) / (move.carry - move.land), out),
      since < 2 ? 0.92 : 0.72);
  }
  if (since < move.hold) return target(follow, 0.4);
  // Recovery: the feet find the stance first and the eyes leave the target last.
  return target(sequence(follow, ready, (frame - shot - move.hold) / Math.max(1, end - shot - move.hold)), 0.5);
}

/** A tucked leap, firing downward one arrow after another. */
function verticalAir(a: Attack, ready: Pose): Target {
  const at = (keys: Keys): Pose => ({ ...ready, ...keys });
  const target = (pose: Pose, snap = 0.7): Target => ({ pose, snap, cutting: false });
  const dip = at({ chest: 0.35, thighF: 1.2, kneeF: 1.8, thighB: -0.3, kneeB: 1.6, lean: 0.38, head: 0.25, shoulder: 0.5, elbow: 0.7, blade: 0.5 });
  // One leg tucked, the other trailing, chest turned down at the target.
  const air = at({ chest: 0.3, pelvis: -0.4, shoulder: 0.95, elbow: 0, blade: 0.6, lean: 0.35, head: 0.3, twist: -0.6, thighF: 1.55, kneeF: 2.25, thighB: -0.45, kneeB: 0.35, flip: -0.25, pull: 1 });
  const reach = at({ chest: -0.2, shoulder: 0.8, elbow: 0.4, blade: 0.5, lean: 0.1, head: 0.2, thighF: 0.6, kneeF: 0.35, thighB: -0.2, kneeB: 0.5, shoulderB: -0.9, elbowB: 0.7 });
  const land = at({ chest: 0.35, thighF: 1.4, kneeF: 1.7, thighB: -0.2, kneeB: 2.0, lean: 0.42, head: 0.1, shoulder: 0.65, elbow: 0.6, blade: 0.55, sway: 3 });
  if (a.frame < 3) return target(sequence(ready, dip, (a.frame + 1) / 3), 0.85);
  if (a.frame < 8) return target(sequence(dip, air, (a.frame - 2) / 6, out), 0.8);
  if (a.frame < 23) {
    // Loose, let the recoil kick the chest and legs, then haul the string back.
    const beat = (a.frame - 8) % 5;
    const kick = beat < 2 ? 1 : (5 - beat) / 5;
    const pose = { ...air, chest: air.chest - 0.35 * kick, lean: air.lean - 0.16 * kick, twist: air.twist + 0.7 * kick, thighB: air.thighB - 0.25 * kick, kneeF: air.kneeF - 0.3 * kick, dx: -3 * kick, head: air.head - 0.06 * kick };
    if (beat < 2) Object.assign(pose, { pull: 0, shoulderB: -1.7, elbowB: 0.5 });
    else pose.pull = beat / 4;
    return target(pose, 0.82);
  }
  if (a.frame < 31) return target(sequence(air, reach, (a.frame - 23) / 8));
  if (a.frame < 39) return target(sequence(reach, land, (a.frame - 31) / 7, out));
  return target(sequence(land, ready, (a.frame - 39) / (a.startup + a.active + a.recovery - 39)), 0.5);
}

/** Null for sub-weapon and support skills, which keep the shared animation. */
export function attack(a: Attack, ready: Pose): Target | null {
  if (a.id === 'vertical_air') return verticalAir(a, ready);
  const move = MOVES[a.id];
  return move ? play(move, a.frame, a.startup, a.startup + a.active + a.recovery, ready, BODY[a.id]) : null;
}

/** The normal attack: the same five phases, small and quick. */
const AUTO: Move = {
  anticipate: { ...NOCK, thighF: 0.55, kneeF: 0.55, thighB: -0.45, kneeB: 0.45, sway: -2, lean: 0.14, twist: -0.3 },
  load: { ...FULL, sway: -3 },
  drive: { ...LOOSE, sway: 2, twist: -0.15, lean: 0.04, dx: -2 },
  follow: { ...LOOSE, shoulderB: -2.0, elbowB: 2.5, shoulder: 1.45, blade: 0.28, sway: 2, twist: 0, lean: 0.06, dx: -2 },
  at: [0.3, 0.78], lead: 3, land: 2, carry: 6, hold: 8,
};

/** Nock, draw and loose; `release` is the frame the arrow leaves. */
export function autoAttack(t: number, release: number, ready: Pose, length = release + 16): Target {
  if (t >= length) return { pose: ready, snap: 0.25, cutting: false };
  return play(AUTO, t, Math.max(1, release), length, ready);
}
