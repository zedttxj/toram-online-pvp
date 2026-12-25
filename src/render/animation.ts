/** Turns a fighter's state into a smoothly blended pose. Cosmetic only: no Phaser, no combat rules. */
import type { ClassId } from '../core/types';
import type { FxStyle } from '../data/fx';
import { type Reaction, reactionFrame } from './reactions';
import type { Pose } from './skeleton';

export interface AnimState {
  cls: ClassId;
  /** Horizontal distance moved since the last update. */
  moved: number;
  grounded: boolean;
  vy: number;
  attack: { id: string; style: FxStyle; frame: number; startup: number; active: number; recovery: number; hits: number } | null;
  autoSwing: number;
  blocking: boolean;
  dodging: boolean;
  reaction: Reaction | null;
  dead: boolean;
}

type Keys = Partial<Pose>;

const STANCE: Pose = {
  lean: 0.08, head: 0, thighF: 0.38, kneeF: 0.4, thighB: -0.34, kneeB: 0.25,
  shoulder: 0.45, elbow: 0.85, shoulderB: 0.2, elbowB: 0.9, blade: -0.35, dx: 0, pull: 0,
};

/** How each class stands when doing nothing. */
const READY: Record<ClassId, Keys> = {
  katana: { blade: -0.25 },
  sword: { blade: -0.6 },
  twohand: { blade: -1.0, lean: 0.14, thighF: 0.5, thighB: -0.45 },
  halberd: { blade: -0.3, shoulder: 0.25 },
  mage: { blade: -1.35, shoulder: 0.6, lean: 0, thighF: 0.2, thighB: -0.2, kneeF: 0.15, kneeB: 0.1 },
  marksman: { blade: 0.15, shoulder: 0.9, elbow: 0.5 },
};

export const readyPose = (cls: ClassId): Pose => ({ ...STANCE, ...READY[cls] });

const LUNGE: Keys = { thighF: 0.9, kneeF: 0.9, thighB: -0.8, kneeB: 0.15 };
const COIL: Keys = { thighF: 0.5, kneeF: 0.8, thighB: -0.3, kneeB: 0.7 };

/** Anticipation and contact keys for each kind of attack. */
type Swing = [windup: Keys, strike: Keys];
const SLASH: Swing = [
  { ...COIL, shoulder: 2.7, elbow: 0.7, blade: -2.5, lean: -0.18 },
  { ...LUNGE, shoulder: 0.9, elbow: 0.15, blade: 0.75, lean: 0.4, dx: 9 },
];
const RISING: Swing = [
  { ...COIL, shoulder: 0.1, elbow: 0.3, blade: 1.7, lean: 0.3 },
  { ...LUNGE, shoulder: 2.3, elbow: 0.2, blade: -1.5, lean: -0.05, dx: 10 },
];
const CLEAVE: Swing = [
  { ...COIL, shoulder: 3.0, elbow: 0.8, blade: -2.9, lean: -0.32, head: -0.15 },
  { thighF: 1.1, kneeF: 1.35, thighB: -0.75, kneeB: 0.5, shoulder: 0.7, elbow: 0.1, blade: 0.95, lean: 0.62, dx: 8 },
];
const THRUST: Swing = [
  { ...COIL, shoulder: -0.6, elbow: 2.1, blade: 0, lean: -0.12, dx: -7 },
  { ...LUNGE, thighF: 1.1, shoulder: 1.55, elbow: 0, blade: 0, lean: 0.45, dx: 18 },
];
const JAB: Swing = [
  { ...COIL, shoulder: -0.4, elbow: 2.2, shoulderB: 0.8, elbowB: 1.8, blade: -0.9, lean: 0 },
  { ...LUNGE, shoulder: 1.55, elbow: 0.05, shoulderB: -0.5, elbowB: 1.6, blade: 0, lean: 0.35, dx: 13 },
];
const CROSS: Swing = [
  { ...COIL, shoulder: 0.4, elbow: 1.8, shoulderB: -0.4, elbowB: 2.0, blade: -1.2 },
  { ...LUNGE, shoulder: -0.2, elbow: 1.4, shoulderB: 1.6, elbowB: 0.05, blade: -1.2, lean: 0.35, dx: 13 },
];
const CAST: Swing = [
  { shoulder: 2.3, elbow: 0.9, shoulderB: 2.0, elbowB: 1.1, blade: -1.7, lean: -0.2, head: -0.2 },
  { ...LUNGE, shoulder: 1.5, elbow: 0.1, shoulderB: 1.3, elbowB: 0.3, blade: -0.25, lean: 0.22, dx: 5 },
];
const SHOOT: Swing = [
  { shoulder: 1.55, elbow: 0, blade: 0, lean: -0.08, pull: 1, thighF: 0.55, thighB: -0.55 },
  { shoulder: 1.7, elbow: 0, blade: -0.12, lean: -0.2, pull: 0, thighF: 0.55, thighB: -0.55, dx: -5 },
];

/** Successive hits of one attack alternate between these. */
function swings(style: FxStyle, cls: ClassId): Swing[] {
  switch (style) {
    case 'cleave': return [CLEAVE, RISING];
    case 'thrust': case 'lance': return [THRUST];
    case 'fist': return [JAB, CROSS];
    case 'staff': case 'cast': return [CAST];
    case 'bow': return cls === 'marksman' ? [SHOOT] : [CAST];
    default: return [SLASH, RISING];
  }
}

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const easeOut = (t: number) => 1 - (1 - clamp(t)) ** 3;
const easeInOut = (t: number) => (clamp(t) < 0.5 ? 4 * clamp(t) ** 3 : 1 - (-2 * clamp(t) + 2) ** 3 / 2);

export function mix(a: Pose, b: Pose, t: number): Pose {
  const out = { ...a };
  for (const key of Object.keys(out) as (keyof Pose)[]) out[key] = a[key] + (b[key] - a[key]) * t;
  return out;
}

export interface Target {
  pose: Pose;
  /** Fraction of the remaining distance covered per frame. */
  snap: number;
  /** True while the weapon should leave a trail. */
  cutting: boolean;
  /** 0 standing, 1 flat on the back. */
  tilt?: number;
}

function attackTarget(cls: ClassId, a: NonNullable<AnimState['attack']>, ready: Pose): Target {
  const key = (k: Keys): Pose => ({ ...ready, ...k });
  if (a.id === 'zante') {
    const guard = key({ ...COIL, shoulder: 1.2, elbow: 1.3, blade: -1.4, lean: -0.1 });
    return { pose: a.frame < a.startup + a.active ? guard : ready, snap: 0.45, cutting: false };
  }
  let list = swings(a.style, cls);
  if (a.id === 'iai') {
    list = [[
      { thighF: 1.2, kneeF: 1.7, thighB: -0.6, kneeB: 1.3, shoulder: -0.7, elbow: 0.5, blade: 2.75, lean: 0.45, dx: -8 },
      { ...LUNGE, thighF: 1.25, shoulder: 1.9, elbow: 0, blade: -0.55, lean: 0.55, dx: 24 },
    ]];
  }
  const t = a.frame - a.startup;
  if (t < 0) {
    return { pose: mix(ready, key(list[0][0]), easeOut(a.frame / (a.startup * 0.75))), snap: 0.45, cutting: false };
  }
  if (t < a.active) {
    const beats = Math.max(1, a.hits);
    const length = a.active / beats;
    const beat = Math.min(beats - 1, Math.floor(t / length));
    const [windup, strike] = list[beat % list.length];
    const swing = easeOut((t - beat * length + 1) / Math.max(2, length * 0.6));
    return { pose: mix(key(windup), key(strike), swing), snap: 0.85, cutting: true };
  }
  const end = key(list[(Math.max(1, a.hits) - 1) % list.length][1]);
  // Hold the follow-through briefly, then ease back to the stance.
  const back = (t - a.active) / Math.max(1, a.recovery);
  return { pose: mix(end, ready, easeInOut((back - 0.25) / 0.75)), snap: 0.5, cutting: back < 0.15 };
}

export class Animator {
  private current: Pose;
  private stride = 0;
  private clock = 0;
  private landing = 0;
  private airborne = false;
  private swingCount = 0;
  private lastAuto = 0;

  constructor(cls: ClassId) {
    this.current = readyPose(cls);
  }

  private target(s: AnimState, dt: number): Target {
    const ready = readyPose(s.cls);
    const key = (k: Keys, snap = 0.3): Target => ({ pose: { ...ready, ...k }, snap, cutting: false });
    if (s.dead) return key({ lean: -0.35, head: -0.4, shoulder: -0.5, elbow: 0.3, shoulderB: -0.8, blade: 1.4, kneeF: 0.9, kneeB: 0.6 }, 0.15);
    // One animation at a time: knockout, then tumble and stun, then actions, then flinch.
    const react = (r: Reaction): Target => {
      const { keys, tilt, snap } = reactionFrame(r, s.cls, ready);
      return { pose: { ...ready, ...keys }, tilt, snap, cutting: false };
    };
    if (s.reaction && s.reaction.kind !== 'flinch') return react(s.reaction);
    if (s.attack) return attackTarget(s.cls, s.attack, ready);
    if (s.reaction && s.attack === null && s.autoSwing === 0 && s.grounded && !s.dodging && !s.blocking && Math.abs(s.moved) <= 0.3 * dt) return react(s.reaction);
    if (s.autoSwing > 0) {
      const [windup, strike] = swings(s.cls === 'marksman' ? 'bow' : s.cls === 'mage' ? 'staff' : 'katana', s.cls)[
        this.swingCount % (s.cls === 'marksman' || s.cls === 'mage' ? 1 : 2)];
      const t = 12 - s.autoSwing;
      const wound = { ...ready, ...windup };
      return { pose: t < 2 ? wound : mix(wound, { ...ready, ...strike }, easeOut((t - 1) / 4)), snap: 0.75, cutting: t >= 2 && t < 8 };
    }
    if (s.dodging) return key({ lean: 0.75, head: -0.3, thighF: 1.1, kneeF: 1.4, thighB: -0.9, kneeB: 0.7, shoulder: -0.6, shoulderB: -0.9, blade: 2.6 }, 0.55);
    if (s.blocking) return key({ ...COIL, shoulder: 1.2, elbow: 1.4, blade: -1.45, lean: -0.08 }, 0.45);
    if (!s.grounded) {
      return s.vy < 0
        ? key({ thighF: 1.3, kneeF: 1.9, thighB: 0.1, kneeB: 1.3, lean: 0.18, shoulderB: -1.1, elbowB: 0.6 })
        : key({ thighF: 0.55, kneeF: 0.6, thighB: -0.25, kneeB: 0.5, lean: 0.02, shoulderB: -0.5, elbowB: 0.8 });
    }
    if (Math.abs(s.moved) > 0.3 * dt) {
      // The stride follows distance travelled, so the feet don't skate.
      this.stride += Math.abs(s.moved) / 17;
      const [sin, cos] = [Math.sin(this.stride), Math.cos(this.stride)];
      const trails = s.cls !== 'mage' && s.cls !== 'marksman';
      return key({
        lean: 0.34, head: -0.15,
        thighF: 0.85 * sin + 0.1, kneeF: 0.25 + 1.35 * Math.max(0, cos),
        thighB: -0.85 * sin + 0.1, kneeB: 0.25 + 1.35 * Math.max(0, -cos),
        shoulderB: 0.7 * sin, elbowB: 1.1,
        ...(trails ? { shoulder: -0.55 - 0.15 * sin, elbow: 0.5, blade: 2.65 } : { shoulder: 0.6 - 0.3 * sin }),
      }, 0.4);
    }
    const breath = Math.sin(this.clock / 22);
    const squat = this.landing / 10;
    return key({
      lean: ready.lean + breath * 0.025 + squat * 0.2,
      kneeF: ready.kneeF + breath * 0.06 + squat, kneeB: ready.kneeB + breath * 0.06 + squat,
      thighF: ready.thighF + squat * 0.4, shoulder: ready.shoulder + breath * 0.05,
    }, 0.2);
  }

  /** `dt` is in 60 Hz frames, so motion is the same on any display. */
  update(s: AnimState, dt: number): Target {
    this.clock += dt;
    if (this.airborne && s.grounded) this.landing = 9;
    this.airborne = !s.grounded;
    this.landing = Math.max(0, this.landing - dt);
    if (s.autoSwing > this.lastAuto) this.swingCount++;
    this.lastAuto = s.autoSwing;
    const target = this.target(s, dt);
    this.current = mix(this.current, target.pose, 1 - (1 - target.snap) ** dt);
    return { ...target, pose: this.current };
  }
}
