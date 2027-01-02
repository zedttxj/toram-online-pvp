/**
 * Mage casting, used only by the Mage class. Our own poses, built on what the Toram
 * footage shows: the staff leaves the hand and hangs beside the caster, and the body
 * rises off the ground for big casts. See docs/classes/mage/animation-references.md.
 */
import type { AnimState, Target } from './animation';
import type { Pose } from './skeleton';

type Keys = Partial<Pose>;
type Attack = NonNullable<AnimState['attack']>;

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));

/** Gather while casting, release on the first active frame, then ease home. */
interface Cast {
  gather: Keys;
  release: Keys;
  /** Frames at the end of startup spent moving into the release pose, so shots leave a finished cast. */
  settle?: number;
  /** Turns the floating staff makes while gathering. */
  spins?: number;
}

const STAND: Keys = { thighF: 0.18, thighB: -0.18, kneeF: 0.15, kneeB: 0.12 };
const BRACE: Keys = { thighF: 0.75, kneeF: 0.7, thighB: -0.7, kneeB: 0.15 };

const CASTS: Record<string, Cast> = {
  // A quick flick: the staff never leaves the hand.
  magic_arrows: {
    gather: { shoulder: 2.3, elbow: 0.9, blade: -2.1, lean: -0.08, twist: -0.4 },
    release: { ...BRACE, shoulder: 1.55, elbow: 0.1, blade: -0.25, lean: 0.16, twist: 0.4, dx: 5 },
  },
  magic_lances: {
    gather: { ...STAND, float: 1, blade: -1.57, shoulder: 2.8, elbow: 0.3, shoulderB: 2.6, elbowB: 0.4, head: -0.25, lift: 12 },
    release: { ...BRACE, float: 1, blade: 0, shoulder: 1.55, elbow: 0, shoulderB: 1.4, elbowB: 0.2, lean: 0.22, dx: 6 },
    spins: 1,
    settle: 10,
  },
  // Short crouch, then everything flung outward.
  magic_impact: {
    gather: { thighF: 0.9, kneeF: 1.3, thighB: -0.2, kneeB: 1.1, lean: 0.35, shoulder: 0.9, elbow: 2, shoulderB: 0.7, elbowB: 2 },
    release: { ...STAND, float: 1, blade: 0.2, shoulder: 1.9, elbow: 0, shoulderB: -1.9, elbowB: 0, head: -0.2, lean: -0.05, lift: 28 },
  },
  magic_storm: {
    gather: { ...STAND, float: 1, blade: -1.2, shoulder: 1.2, elbow: 0.6, shoulderB: 1, elbowB: 0.8, lift: 18 },
    release: { ...STAND, float: 1, blade: -0.3, shoulder: 2.1, elbow: 0.1, shoulderB: 1.9, elbowB: 0.2, lean: 0.1, lift: 24 },
    spins: 2,
  },
  // The staff levels in front like a barrel, and the body braces for the recoil.
  magic_cannon: {
    gather: { ...BRACE, float: 1, blade: 0, shoulder: 1.2, elbow: 0.7, shoulderB: 1.0, elbowB: 1.0, lean: 0.1, twist: -0.5 },
    release: { ...BRACE, float: 1, blade: 0, shoulder: 1.55, elbow: 0, shoulderB: 1.4, elbowB: 0.15, lean: -0.16, twist: 0.5, dx: -11, head: -0.1 },
    spins: 3,
  },
  cannon_charge: {
    gather: { ...STAND, float: 1, blade: -0.8, shoulder: 0.9, elbow: 1.9, shoulderB: 0.7, elbowB: 2, head: 0.15 },
    release: { ...STAND, float: 1, blade: 0, shoulder: 0.8, elbow: 1.5, shoulderB: 0.6, elbowB: 1.6 },
    spins: 1,
  },
  // Raised high, then driven down to set the ward.
  enchanted_barrier: {
    gather: { ...STAND, shoulder: 2.95, elbow: 0.15, blade: -1.57, shoulderB: 2.5, elbowB: 0.5, head: -0.3, lift: 14 },
    release: { thighF: 1.1, kneeF: 1.5, thighB: -0.3, kneeB: 1.4, shoulder: 0.9, elbow: 0.3, blade: 1.57, shoulderB: 1.5, elbowB: 0.2, lean: 0.25 },
  },
  // Not an attack: a slow rise with open arms while the staff turns upright.
  maximizer: {
    gather: { ...STAND, float: 1, blade: -1.57, shoulder: 0.7, elbow: 0.2, shoulderB: -0.7, elbowB: 0.2, head: -0.3, lift: 40 },
    release: { ...STAND, float: 1, blade: -1.57, shoulder: 2.4, elbow: 0.1, shoulderB: -2.4, elbowB: 0.1, head: -0.4, lift: 46 },
    spins: 2,
  },
};

/**
 * One staff movement per lance. A shot leaves every 14 frames from the first active frame:
 * the staff snaps forward on it, recoils, then draws back for the next.
 */
function thrust(release: Pose, t: number): Pose {
  const beat = t % 14;
  const last = t >= 2 * 14;
  if (beat < 5) return { ...release, dx: release.dx + 7, lean: release.lean + 0.14, chest: 0.4, pelvis: 0.8, shoulder: 1.6, elbow: 0, blade: 0.05 };
  if (beat < 8 || last) return { ...release, dx: release.dx - 6, lean: release.lean - 0.1 };
  return { ...release, dx: release.dx - 4, lean: -0.08, chest: -0.35, pelvis: -0.5, shoulder: 0.95, elbow: 1.5, blade: -0.5 };
}

/**
 * Chest, hips and feet for each cast: [gather, release]. Winding up opens the chest and turns
 * the hips away; releasing drives both through. Grounded casts plant the feet.
 */
const WIDE: Keys = { thighF: 0.95, kneeF: 0.85, thighB: -0.85, kneeB: 0.2, plant: 1 };
const BODY: Record<string, [Keys, Keys]> = {
  magic_arrows: [
    { ...STAND, chest: -0.3, pelvis: -0.8, lean: -0.15, head: 0.12, sway: -5, plant: 1 },
    { chest: 0.35, pelvis: 0.8, lean: 0.25, head: -0.2, sway: 6, plant: 1 },
  ],
  magic_lances: [{ chest: -0.45, pelvis: -0.3 }, { ...WIDE, chest: 0.2, pelvis: 0.6, lean: 0.3, sway: 4 }],
  magic_impact: [{ chest: 0.55, pelvis: -0.4, plant: 1 }, { chest: -0.55, lean: -0.1 }],
  magic_storm: [{ chest: 0.4, head: 0.2 }, { chest: -0.45, head: -0.15 }],
  magic_cannon: [
    { ...WIDE, chest: 0.3, pelvis: -0.7, lean: 0.22, sway: 3 },
    { ...WIDE, chest: -0.4, pelvis: 0.6, lean: -0.22, sway: -7, head: 0.15 },
  ],
  cannon_charge: [{ chest: 0.4, head: 0.15 }, { chest: 0.15 }],
  enchanted_barrier: [{ chest: -0.45, pelvis: -0.3 }, { chest: 0.55, pelvis: 0.3, plant: 1 }],
  maximizer: [{ chest: 0.35, head: 0.25 }, { chest: -0.5 }],
};

/** Null for sub-weapon and support skills, which keep the shared animation. */
export function attack(a: Attack, ready: Pose): Target | null {
  const cast = CASTS[a.id];
  if (!cast) return null;
  const t = a.frame - a.startup;
  const [wind, drive] = BODY[a.id] ?? [{}, {}];
  const release: Pose = { ...ready, ...cast.release, ...drive };
  if (t < 0 && t >= -(cast.settle ?? 0)) return { pose: release, snap: 0.45, cutting: false };
  if (t < 0) {
    const gather: Pose = { ...ready, ...cast.gather, ...wind };
    // Spins run out exactly as the cast completes.
    gather.blade -= (cast.spins ?? 0) * Math.PI * 2 * (1 - smooth(a.frame / (a.startup - (cast.settle ?? 0))));
    return { pose: gather, snap: cast.spins ? 0.45 : 0.3, cutting: false };
  }
  if (a.id === 'magic_lances' && t < a.active) return { pose: thrust(release, t), snap: 0.75, cutting: false };
  if (t < a.active + a.recovery * 0.4) return { pose: release, snap: 0.6, cutting: false };
  return { pose: ready, snap: 0.18, cutting: false };
}
