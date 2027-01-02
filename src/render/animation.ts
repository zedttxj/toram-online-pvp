import { phantomSlide } from "./phantomSlide";
import { soulAttack } from "./soulMotion";
/** Turns a fighter's state into a smoothly blended pose. Cosmetic only: no Phaser, no combat rules. */
import type { ClassId } from "../core/types";
import type { FxStyle } from "../data/fx";
import * as bow from "./bow";
import { bowgunAuto, bowgunPose, chargeStance } from "./bowgun";
import * as dual from "./dualSword";
import * as halberd from "./halberd";
import { runLegs, STEP } from "./gait";
import * as katana from "./katana";
import { absorb, type Landing, touchdown } from "./landing";
import * as knuckle from "./knuckle";
import * as mage from "./mage";
import { daggerSkill, flurry, isDaggerSkill } from "./knife";
import { KNIFE_FLURRY } from "../data/ampr";
import { type Jolt, jolt, JOLT_FRAMES, type Reaction, reactionFrame } from "./reactions";
import type { Pose } from "./skeleton";
import * as twohand from "./twohand";
import { type Keys, MOVE_STYLES, type Swing, swings } from "./styles";

export interface AnimState {
  cls: ClassId;
  /** Bowgun: charge level being held. */
  charge?: number;
  /** Distance moved since the last update: positive forward, negative backing away. */
  moved: number;
  grounded: boolean;
  vy: number;
  attack: {
    id: string;
    style: FxStyle;
    frame: number;
    startup: number;
    active: number;
    recovery: number;
    hits: number;
    at?: number[];
    dashThrough?: { from: number; to: number };
    shots?: number;
    spacing?: number;
    slide?: { travel: number; frames: number };
    sliding?: { dir: number; t: number };
    facing?: number;
  } | null;
  autoSwing: number;
  /** Frames the whole auto-attack animation lasts. */
  autoLength?: number;
  /** Frames of the auto attack before it lands. */
  autoWindup?: number;
  /** The current skill draws the sub-weapon into the hands. */
  drawsSub?: boolean;
  blocking: boolean;
  dodging: boolean;
  reaction: Reaction | null;
  dead: boolean;
  /** Sword with a sword in the off hand. */
  dual?: boolean;
  /** Body height scale, so longer legs take longer steps. */
  height?: number;
}

const STANCE: Pose = {
  lean: 0.08,
  head: 0,
  thighF: 0.38,
  kneeF: 0.4,
  thighB: -0.34,
  kneeB: 0.25,
  shoulder: 0.45,
  elbow: 0.85,
  shoulderB: 0.2,
  elbowB: 0.9,
  blade: -0.35,
  dx: 0,
  pull: 0,
  sway: 0,
  twist: 0,
  bladeB: 0,
  turn: 0,
  flip: 0,
  lift: 0,
  stow: 0,
  saya: 0,
  bare: 0,
  draw: 0,
  float: 0,
  yaw: 0,
  yawB: 0,
  bladeYaw: 0,
  chest: 0,
  pelvis: 0,
  plant: 0,
};

/** How each class stands when doing nothing. */
const READY: Record<ClassId, Keys> = {
  katana: katana.READY,
  sword: { blade: -0.6 },
  twohand: twohand.READY,
  halberd: { blade: -0.3, shoulder: 0.25 },
  mage: {
    blade: -1.35,
    shoulder: 0.6,
    lean: 0,
    thighF: 0.2,
    thighB: -0.2,
    kneeF: 0.15,
    kneeB: 0.1,
  },
  bowgun: { blade: 0.05, shoulder: 1.15, elbow: 0.35, lean: 0.05 },
  marksman: { blade: 0.15, shoulder: 0.9, elbow: 0.5 },
  // Kept literal: knuckle.ts imports from this file.
  knuckle: {
    lean: 0.14,
    thighF: 0.55,
    kneeF: 0.6,
    thighB: -0.5,
    kneeB: 0.45,
    shoulder: 0.75,
    elbow: 1.65,
    shoulderB: 0.3,
    elbowB: 2.05,
  },
};

export const readyPose = (cls: ClassId): Pose => ({ ...STANCE, ...READY[cls] });

const COIL: Keys = { thighF: 0.5, kneeF: 0.8, thighB: -0.3, kneeB: 0.7 };

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const easeOut = (t: number) => 1 - (1 - clamp(t)) ** 3;
const easeInOut = (t: number) =>
  clamp(t) < 0.5 ? 4 * clamp(t) ** 3 : 1 - (-2 * clamp(t) + 2) ** 3 / 2;

export function mix(a: Pose, b: Pose, t: number): Pose {
  const out = { ...a };
  for (const key of Object.keys(out) as (keyof Pose)[])
    out[key] = a[key] + (b[key] - a[key]) * t;
  return out;
}

/**
 * The order a strike travels through the body: legs and hips first, then torso,
 * shoulder, elbow and blade. Each value is how late that part starts.
 */
export const LAG: Partial<Record<keyof Pose, number>> = {
  twist: 0.08,
  lean: 0.1,
  dx: 0.06,
  shoulder: 0.16,
  shoulderB: 0.16,
  elbow: 0.26,
  elbowB: 0.26,
  blade: 0.22,
  head: 0.3,
};

/**
 * A swing travels around the body, not flat across the screen: halfway through, the
 * blade and sword arm point partly at the viewer. Bigger sweeps turn further.
 */
export function depth(
  from: Pose,
  to: Pose,
  t: number,
  pose: Pose,
): Partial<Pose> {
  const sweep = Math.min(1, Math.abs(to.blade - from.blade) / 2.5);
  const out = Math.sin(clamp(t) * Math.PI) * sweep;
  return {
    bladeYaw: pose.bladeYaw + out * 1.0,
    yaw: pose.yaw + out * 0.7,
    yawB: pose.yawB - out * 0.4,
  };
}

/** Like mix, but every part runs on its own delayed clock and all arrive together. */
export function chain(a: Pose, b: Pose, t: number): Pose {
  const out = { ...a };
  for (const key of Object.keys(out) as (keyof Pose)[]) {
    const lag = LAG[key] ?? 0;
    out[key] = a[key] + (b[key] - a[key]) * easeOut((t - lag) / (1 - lag));
  }
  Object.assign(out, depth(a, b, easeOut(t), out));
  return out;
}

/** Where momentum takes the body after contact. */
export function followThrough(
  windup: Pose,
  strike: Pose,
  amount: number,
): Pose {
  const out = { ...strike };
  for (const key of ["lean", "shoulder", "blade", "twist", "head"] as const)
    out[key] += (strike[key] - windup[key]) * amount;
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
  /** Height the whole body is off the floor, during a knockdown. */
  hop?: number;
}

function attackTarget(
  cls: ClassId,
  a: NonNullable<AnimState["attack"]>,
  ready: Pose,
): Target {
  const key = (k: Keys): Pose => ({ ...ready, ...k });
  const style = MOVE_STYLES[cls];
  let list: Swing[] = swings(a.style, cls);
  const t = a.frame - a.startup;
  if (t < 0) {
    return {
      pose: mix(
        ready,
        key(list[0][0]),
        easeInOut(a.frame / (a.startup * style.coil)),
      ),
      snap: 0.55,
      cutting: false,
    };
  }
  const beats = Math.max(1, a.hits);
  if (t < a.active) {
    const length = a.active / beats;
    const beat = Math.min(beats - 1, Math.floor(t / length));
    const [windup, strike] = list[beat % list.length];
    const swing = clamp(
      (t - beat * length + 1) / Math.max(2, length * style.cut),
    );
    return {
      pose: chain(key(windup), key(strike), swing),
      snap: 0.9,
      cutting: true,
    };
  }
  const [windup, strike] = list[(beats - 1) % list.length];
  const carried = followThrough(key(windup), key(strike), style.overshoot);
  const back = (t - a.active) / Math.max(1, a.recovery);
  // Momentum carries on, the finish is held, then balance returns hips first.
  const pose =
    back < style.hold
      ? mix(key(strike), carried, easeOut(back / Math.max(0.05, style.hold)))
      : chain(carried, ready, (back - style.hold) / (1 - style.hold));
  return { pose, snap: 0.6, cutting: back < 0.15 };
}

/** Both hands reach back over the shoulders. */
const REACH: Keys = { shoulder: 2.9, elbow: 1.6, shoulderB: 2.7, elbowB: 1.6 };

/** Takes the sub-weapon off the back for the strike, then puts it back late in recovery. */
function drawSub(a: NonNullable<AnimState["attack"]>, target: Target): Target {
  const back = (a.frame - a.startup - a.active) / Math.max(1, a.recovery);
  const draw =
    a.frame < a.startup
      ? clamp(a.frame / (a.startup * 0.7))
      : 1 - clamp((back - 0.6) / 0.4);
  const reaching = a.frame < a.startup * 0.45;
  return {
    ...target,
    pose: { ...target.pose, ...(reaching ? REACH : {}), draw },
    cutting: false,
  };
}

/**
 * An auto without a windup lands on the frame it is pressed, so its swing is drawn from
 * just short of contact and spends the rest of its time following through.
 */
const fromContact = (since: number) => 5.6 + since * (6.4 / 12);

export class Animator {
  private chargeTime = 0;
  private current: Pose;
  private stride = 0;
  private clock = 0;
  private landing: Landing | null = null;
  private jolt: Jolt | null = null;
  private fallSpeed = 0;
  private airborne = false;
  private swingCount = 0;
  private lastAuto = 0;
  private running = 0;
  private braking = 0;
  private still = 9;
  private retreating = false;
  private readonly cls: ClassId;
  private legs: ReturnType<typeof runLegs> | null = null;
  /** Frames since a dual wielder last did anything, for sheathing. */
  private calm = 0;

  constructor(cls: ClassId) {
    this.cls = cls;
    this.current = readyPose(cls);
    // The Katana starts the match sheathed.
    if (cls === "katana") {
      this.calm = katana.SHEATHE_AFTER + 60;
      this.current = { ...this.current, ...katana.sheathed(0) };
    }
  }

  private target(s: AnimState, dt: number): Target {
    const ready = s.dual
      ? { ...readyPose(s.cls), ...dual.READY }
      : readyPose(s.cls);
    const key = (k: Keys, snap = 0.3): Target => ({
      pose: { ...ready, ...k },
      snap,
      cutting: false,
    });
    if (s.dead)
      return key(
        {
          lean: -0.35,
          head: -0.4,
          shoulder: -0.5,
          elbow: 0.3,
          shoulderB: -0.8,
          blade: 1.4,
          kneeF: 0.9,
          kneeB: 0.6,
        },
        0.15,
      );
    // One animation at a time: knockout, then tumble and stun, then actions, then flinch.
    const react = (r: Reaction): Target => {
      const { keys, tilt, hop, snap } = reactionFrame(r, s.cls, ready);
      return { pose: { ...ready, ...keys }, tilt, hop, snap, cutting: false };
    };
    if (s.reaction && s.reaction.kind !== "flinch") return react(s.reaction);
    if (s.attack?.id === KNIFE_FLURRY) return flurry(s.attack, ready);
    if (s.attack && isDaggerSkill(s.attack.id))
      return daggerSkill(s.attack, ready);
    if (s.attack?.sliding) {
      const { slide, sliding, facing } = s.attack;
      return phantomSlide(
        sliding.t,
        slide!.travel,
        slide!.frames,
        sliding.dir === facing,
        ready,
      );
    }
    const soul = s.attack && soulAttack(s.attack, ready);
    if (soul) return soul;
    if (s.attack) {
      const own = s.dual
        ? dual.attack(s.attack, ready)
        : s.cls === "katana"
          ? katana.attack(s.attack, ready)
          : s.cls === "twohand"
            ? twohand.attack(s.attack, ready)
            : s.cls === "mage"
              ? mage.attack(s.attack, ready)
              : s.cls === "knuckle"
                ? knuckle.attack(s.attack, ready)
                : s.cls === "marksman"
                  ? bow.attack(s.attack, ready)
                  : s.cls === "halberd"
                    ? halberd.attack(s.attack, ready)
                    : null;
      const bow2 = s.cls === "bowgun" ? bowgunPose(s.attack, ready) : null;
      const target =
        own ??
        (bow2 ? { pose: bow2, snap: 0.85, cutting: false } : attackTarget(s.cls, s.attack, ready));
      return s.drawsSub ? drawSub(s.attack, target) : target;
    }
    if (
      s.reaction &&
      s.attack === null &&
      s.autoSwing === 0 &&
      s.grounded &&
      !s.dodging &&
      !s.blocking &&
      Math.abs(s.moved) <= 0.3 * dt
    )
      return react(s.reaction);
    if (s.charge !== undefined && s.grounded && !s.dodging && !s.blocking && s.autoSwing === 0 && Math.abs(s.moved) <= 0.3 * dt) {
      this.chargeTime += dt;
      return { pose: chargeStance(s.charge, ready, this.chargeTime), snap: 0.25, cutting: false };
    }
    if (s.autoSwing > 0 && s.cls === "bowgun") {
      const length = s.autoLength ?? 12;
      return { pose: bowgunAuto(length - s.autoSwing, length, ready), snap: 0.8, cutting: false };
    }
    if (s.autoSwing > 0 && s.dual) {
      const length = s.autoLength ?? 12;
      return dual.autoAttack(
        Math.max(0, length - s.autoSwing),
        length,
        this.swingCount,
        ready,
      );
    }
    if (s.autoSwing > 0 && s.cls === "knuckle")
      return knuckle.autoAttack(12 - s.autoSwing, this.swingCount, ready);
    if (s.autoSwing > 0 && s.cls === "katana") {
      const t = 12 - s.autoSwing;
      // Both katana cuts cross the target mid-arc, not at the end of the swing.
      const cut = katana.autoAttack(3.2 + t * (8.8 / 12), this.swingCount, ready);
      return t < 1.5 ? { ...cut, snap: 1 } : cut;
    }
    if (s.autoSwing > 0 && s.cls === "marksman") {
      return bow.autoAttack(
        (s.autoLength ?? 12) - s.autoSwing,
        s.autoWindup ?? 0,
        ready,
        s.autoLength,
      );
    }
    if (s.autoSwing > 0) {
      const list = swings(
        s.cls === "bowgun"
          ? "bow"
          : s.cls === "mage"
            ? "staff"
            : "blade",
        s.cls,
      );
      const [windup, strike] = list[this.swingCount % list.length];
      const wound = { ...ready, ...windup };
      if (s.autoWindup) {
        // Raise, hang at the top, then swing so contact falls on the damage frame.
        const t = (s.autoLength ?? 12) - s.autoSwing;
        const release = s.autoWindup - 3;
        if (t < release)
          return {
            pose: mix(ready, wound, easeInOut(t / (release * 0.7))),
            snap: 0.55,
            cutting: false,
          };
        return {
          pose: chain(wound, { ...ready, ...strike }, (t - release + 1) / 5),
          snap: 0.8,
          cutting: t < s.autoWindup + 5,
        };
      }
      const since = 12 - s.autoSwing;
      const t = fromContact(since);
      return {
        pose: chain(wound, { ...ready, ...strike }, (t - 1) / 5),
        snap: since < 1.5 ? 1 : 0.75,
        cutting: t < 8,
      };
    }
    if (s.dodging && s.dual) return key(dual.DODGE, 0.55);
    if (s.blocking && s.dual) return key(dual.BLOCK, 0.45);
    if (s.dodging && s.cls === "twohand") return key(twohand.DODGE, 0.55);
    if (s.blocking && s.cls === "twohand") return key(twohand.BLOCK, 0.45);
    if (s.dodging)
      return key(
        {
          sway: 6,
          twist: 0.6,
          lean: 0.75,
          head: -0.3,
          thighF: 1.1,
          kneeF: 1.4,
          thighB: -0.9,
          kneeB: 0.7,
          shoulder: -0.6,
          shoulderB: -0.9,
          blade: 2.6,
        },
        0.55,
      );
    if (s.blocking)
      return key(
        { ...COIL, shoulder: 1.2, elbow: 1.4, blade: -1.45, lean: -0.08 },
        0.45,
      );
    if (!s.grounded) {
      if (s.cls === "twohand")
        return key(s.vy < 0 ? twohand.RISE : twohand.FALL);
      return s.vy < 0
        ? key({
            thighF: 1.3,
            kneeF: 1.9,
            thighB: 0.1,
            kneeB: 1.3,
            lean: 0.18,
            shoulderB: -1.1,
            elbowB: 0.6,
          })
        : key({
            thighF: 0.55,
            kneeF: 0.6,
            thighB: -0.25,
            kneeB: 0.5,
            lean: 0.02,
            shoulderB: -0.5,
            elbowB: 0.8,
          });
    }
    // High refresh screens draw some frames between combat ticks, with no movement.
    this.still = Math.abs(s.moved) > 0.3 * dt ? 0 : this.still + dt;
    if (this.still < 3) {
      // The stride follows distance travelled, so the feet don't skate.
      // Signed, so backing away steps backward instead of skating.
      this.stride += s.moved / (2 * STEP * (s.height ?? 1));
      const back = s.moved < 0 || (s.moved === 0 && this.retreating);
      this.retreating = back;
      this.legs = runLegs(this.stride);
      this.running += dt;
      const sin = Math.sin(this.stride * Math.PI * 2);
      const trails =
        s.cls !== "mage" && s.cls !== "marksman" && s.cls !== "bowgun";
      // A sheathed Katana stays sheathed on the move.
      const stowed = s.cls === "katana" && this.calm > katana.SHEATHE_AFTER;
      return key(
        {
          // Lean further while getting up to speed; shoulders turn against the hips.
          // Stay upright and guarded when giving ground.
          lean: back ? 0.04 : 0.32 + Math.max(0, 0.18 - this.running * 0.012),
          head: back ? 0 : -0.15,
          twist: -0.55 * sin,
          ...this.legs,
          shoulderB: 0.7 * sin,
          elbowB: 1.1,
          ...(trails && !back
            ? { shoulder: -0.55 - 0.15 * sin, elbow: 0.5, blade: 2.65 }
            : { shoulder: 0.6 - 0.3 * sin }),
          ...(s.dual && !back ? dual.run(sin) : {}),
          ...(s.cls === "twohand" ? twohand.carry(sin) : {}),
          ...(s.cls === "knuckle" ? knuckle.run(sin, back) : {}),
          ...(stowed
            ? { shoulder: -0.05, elbow: 1.0, blade: -0.25, stow: 1 }
            : {}),
        },
        0.4,
      );
    }
    // Coming out of a run, the weight rocks forward and catches on the front leg.
    if (this.running > 8) this.braking = 14;
    this.running = 0;
    const style = MOVE_STYLES[s.cls];
    const breath = Math.sin(this.clock / 22) * style.breath;
    const brake = Math.sin((this.braking / 14) * Math.PI);
    if (s.dual && this.calm > dual.SHEATHE_AFTER)
      return key(dual.sheathed(breath), 0.14);
    if (s.cls === "katana" && this.calm > katana.SHEATHE_AFTER) {
      return key(
        katana.resheathe((this.calm - katana.SHEATHE_AFTER) / 45, breath),
        0.3,
      );
    }
    if (s.cls === "knuckle" && !this.landing && !this.braking)
      return key(knuckle.idle(this.clock), 0.25);
    return key(
      {
        lean: ready.lean + breath * 0.025 + brake * 0.14,
        sway: Math.sin(this.clock / 67) * 2.2 * style.shift + brake * 5,
        twist: Math.sin(this.clock / 67) * 0.12,
        head: ready.head - breath * 0.02,
        kneeF: ready.kneeF + breath * 0.06 + brake * 0.4,
        kneeB: ready.kneeB + breath * 0.06,
        thighF: ready.thighF,
        shoulder: ready.shoulder + breath * 0.05,
      },
      0.2,
    );
  }

  /** `dt` is in 60 Hz frames, so motion is the same on any display. */
  update(s: AnimState, dt: number): Target {
    this.clock += dt;
    const busy =
      !!s.attack ||
      s.autoSwing > 0 ||
      s.blocking ||
      s.dodging ||
      !!s.reaction ||
      !s.grounded ||
      s.moved !== 0;
    // Walking doesn't draw a Katana; fighting does.
    const walking =
      s.cls === "katana" &&
      s.moved !== 0 &&
      !s.attack &&
      s.autoSwing === 0 &&
      !s.blocking &&
      !s.dodging &&
      !s.reaction;
    this.calm = busy && !walking ? 0 : this.calm + dt;
    // Shadowless never takes the blade out, so it must not reappear in hand afterwards.
    if (s.attack?.id === "shadowless") this.calm = katana.SHEATHE_AFTER + 60;
    // The floor zeroes `vy`, so the speed to absorb is the one from the frame before.
    if (!s.grounded) this.fallSpeed = s.vy;
    else if (this.airborne) this.landing = touchdown(s.cls, this.fallSpeed);
    this.airborne = !s.grounded;
    if (this.landing && ((this.landing.elapsed += dt) >= this.landing.duration || !s.grounded)) this.landing = null;
    this.braking = Math.max(0, this.braking - dt);
    if (s.autoSwing > this.lastAuto) this.swingCount++;
    this.lastAuto = s.autoSwing;
    this.legs = null;
    const target = this.target(s, dt);
    // Upper-body layer for the classes that have one; each moves its torso its own way.
    if (!s.dead && !s.reaction && (s.attack || s.autoSwing > 0)) {
      if (s.dual) target.pose = dual.torso(target.pose);
      else if (s.cls === "twohand") target.pose = twohand.torso(target.pose);
    }
    // Walking during a resheathe moves the legs under the attack pose.
    const a = s.attack;
    if (
      a &&
      s.moved !== 0 &&
      s.cls === "katana" &&
      a.frame >= a.startup + a.active
    ) {
      this.stride += s.moved / (2 * STEP * (s.height ?? 1));
      Object.assign(target.pose, runLegs(this.stride));
    }
    // Attacks, guards and reactions own the body; on the move the legs absorb less.
    if (this.landing && !s.attack && s.autoSwing === 0 && !s.reaction && !s.dodging && !s.blocking && !s.dead) {
      absorb(target.pose, this.landing, s.moved === 0 ? 1 : 0.45);
      target.snap = Math.max(target.snap, 0.55);
      // A settled run would overwrite the knees with its own.
      this.legs = null;
    }
    // A finished spin or somersault is already home: don't unwind it.
    this.current.turn -= Math.round(this.current.turn - target.pose.turn);
    // Soul Hunter swings the blade a whole circle overhead; that circle isn't unwound either.
    if (s.attack?.id.startsWith("soul_hunter")) {
      this.current.blade -=
        Math.PI *
        2 *
        Math.round((this.current.blade - target.pose.blade) / (Math.PI * 2));
    }
    this.current.flip -=
      Math.PI *
      2 *
      Math.round((this.current.flip - target.pose.flip) / (Math.PI * 2));
    this.current = mix(this.current, target.pose, 1 - (1 - target.snap) ** dt);
    // Smoothing would make planted feet lag and skate, so a settled run skips it.
    if (this.legs && this.running > 6) Object.assign(this.current, this.legs);
    // `current` stays unclamped so the blend itself is never disturbed. A fallen body is left alone.
    const floor = this.cls === "twohand" && !s.dead && !target.tilt;
    let pose = this.current;
    if (this.jolt && (this.jolt.elapsed >= JOLT_FRAMES[this.jolt.kind] || s.dead || target.tilt)) this.jolt = null;
    if (this.jolt) {
      // Laid over a copy, so it never feeds back into the blend.
      jolt((pose = { ...pose }), this.jolt);
      this.jolt.elapsed += dt;
    }
    return {
      ...target,
      pose: floor ? twohand.groundBlade(pose) : pose,
    };
  }

  bump(kind: Jolt["kind"]): void {
    this.jolt = { kind, elapsed: 0 };
  }
}
