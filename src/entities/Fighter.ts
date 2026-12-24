import Phaser from "phaser";
import { CLASSES, SUBS } from "../data/gameData";
import type {
  AIController,
  FightSceneHost,
  HumanController,
} from "../controllers/controllers";
import type {
  ActiveAttack,
  ClassSpec,
  ComboChain,
  FighterLike,
  FighterState,
  SkillSpec,
} from "../types/combat";

type AnyController = HumanController | AIController;

/**
 * Combatant entity combining fixed-frame gameplay state (`hp`, `mp`, `post`,
 * `atk`, combo `queue`) with three procedural Phaser sprites (`aura`, `img`, `wpn`).
 *
 * Lifecycle contract:
 * - Instantiated once per match in `FightScene.create()` and reused across rounds via `reset()`.
 * - `tick(foe)` advances physics, cooldowns, input reads, and active attack frames.
 * - `draw()` projects the current state onto the rendered sprites each frame.
 */
export class Fighter implements FighterLike {
  sc: FightSceneHost;
  cls: number;
  sub: number;
  combo: [ComboChain, ComboChain];
  ctl: AnyController;
  name: string;
  c: ClassSpec;
  max: number;

  wins = 0;
  score = 0;
  auto = true; // Auto-chains remaining steps in `queue` after a skill finishes.
  lane = 0; // Rotating vertical lane index for floating combat text.

  x = 0;
  y = 620; // Arena ground plane in 1024x768 coordinates.
  vx = 0;
  vy = 0;
  face: 1 | -1 = 1; // 1 = facing right, -1 = facing left.
  hp = 1000;
  ghost = 1000; // Trailing white HP bar value for damage telegraphing.
  gwait = 0; // Frames to hold `ghost` before it drains toward `hp`.
  post = 0; // Posture/guard meter; guard break triggers at 100.
  mp = 60; // Current MP on the 0-100 baseline.
  state: FighterState = "idle";
  t = 0; // Remaining frames for non-attack states (`parry`, `dodge`, `stun`).
  atk: ActiveAttack | null = null;
  queue: Array<[SkillSpec, number]> = []; // Pending `[skill, tag]` steps in the active combo.
  saving = false; // True when the previous step used `Save` (tag 1) to halve next MP cost.
  cd = 0; // Dodge cooldown frames remaining.
  bleed = 0; // Remaining damage-over-time bleed frames.
  stance = 0; // Class-specific stance toggle (used by Marksman Bow / Bowgun).

  private aura: Phaser.GameObjects.Image; // Dodge i-frame afterimage/halo.
  private img: Phaser.GameObjects.Image; // Baked body texture (`b0`..`b5`).
  private wpn: Phaser.GameObjects.Image; // Baked weapon texture (`w0`..`w5`).

  constructor(
    sc: FightSceneHost,
    x: number,
    cls: number,
    sub: number,
    combo: [ComboChain, ComboChain],
    ctl: AnyController,
    name: string,
  ) {
    this.sc = sc;
    this.cls = cls;
    this.sub = sub;
    this.combo = combo;
    this.ctl = ctl;
    this.name = name;
    this.c = CLASSES[cls];
    this.max = this.c.hp || 1000;

    // Origin `(0.5, 1)` anchors bodies to their feet at `y = 620`.
    this.aura = sc.add
      .image(0, 0, `b${cls}`)
      .setOrigin(0.5, 1)
      .setTint(0x66eeff)
      .setVisible(false)
      .setAlpha(0.45);
    this.img = sc.add.image(0, 0, `b${cls}`).setOrigin(0.5, 1);
    // Origin `(0.1, 0.5)` pivots the weapon near the grip rather than its center.
    this.wpn = sc.add.image(0, 0, `w${cls}`).setOrigin(0.1, 0.5);
    this.reset(x);
  }

  /** Resets per-round combatant state while preserving match `wins` and `score`. */
  reset(x: number): void {
    this.x = x;
    this.y = 620;
    this.vx = 0;
    this.vy = 0;
    this.face = x < 512 ? 1 : -1;
    this.hp = this.max;
    this.ghost = this.max;
    this.gwait = 0;
    this.post = 0;
    this.mp = 60;
    this.state = "idle";
    this.t = 0;
    this.atk = null;
    this.queue = [];
    this.saving = false;
    this.cd = 0;
    this.bleed = 0;
    this.stance = 0;
  }

  /** Returns the first configured skill for combo slot `0` (`J`) or `1` (`K`), or `null` if empty. */
  first(i: 0 | 1): SkillSpec | null {
    const s = this.combo[i][0][0];
    return s < 0 ? null : this.c.sk[s];
  }

  /** Transitions into a non-attack state (`idle`, `guard`, `parry`, `dodge`, `stun`) and clears active combos. */
  set(state: FighterState, t: number): void {
    this.state = state;
    this.t = t;
    this.atk = null;
    if (state !== "idle") this.queue = [];
  }

  /**
   * Validates MP, applies combo-tag cost/damage/frame modifiers, and opens an `ActiveAttack`.
   * Tags: `1` = Save (halves next cost, 0.7x dmg), `2` = Consecutive (0.35x recovery), `3` = Smite (1.5x dmg, +12 MP, +10 startup).
   */
  start(sk: SkillSpec, tag: number): void {
    // TUNING: Base 0-100 MP economy; revisit alongside AMPR pacing on `fix/ampr-pacing`.
    const cost = sk.mp * (this.saving ? 0.5 : 1) + (tag === 3 ? 12 : 0);
    if (this.mp < cost) {
      this.sc.float(this, "NO MP", "#8ab");
      this.queue = [];
      return;
    }
    this.saving = tag === 1;
    this.mp -= cost;

    let eff = sk;
    if (sk.stance) {
      eff = {
        ...sk,
        ...(this.stance
          ? { n: "Bowgun", s: 6, r: 9, d: 30, v: 18 }
          : { n: "Bow", s: 14, r: 16, d: 55 }),
      };
    }

    const a: ActiveAttack = {
      sk: eff,
      tag,
      t: 0,
      landed: false,
      s: eff.s + (tag === 3 ? 10 : 0),
      r: eff.r,
      d: eff.d * (tag === 1 ? 0.7 : tag === 3 ? 1.5 : 1),
    };
    this.atk = a;
    this.state = "atk";

    if (tag) {
      this.sc.float(
        this,
        ["", "SAVE", "CONSECUTIVE", "SMITE!"][tag],
        ["", "#7dffb0", "#ffb347", "#ffe14a"][tag],
      );
    }
    if (tag === 2) a.r *= 0.35;
  }

  /** Enqueues a combo chain (`0` = J, `1` = K); when `auto` is off, only step 0 runs without chaining. */
  use(i: 0 | 1): void {
    const steps = this.combo[i].filter((s) => s[0] >= 0);
    if (!steps.length) return;
    const list: Array<[SkillSpec, number]> = steps.map(([s, t]) => [
      this.c.sk[s],
      t,
    ]);
    if (!this.auto) {
      this.start(list[0][0], 0);
      return;
    }
    this.queue = list.slice(1);
    this.start(...list[0]);
  }

  /** Advances one fixed combat frame: passive meters, neutral actions, active attack frames, and gravity. */
  tick(foe: FighterLike): void {
    const { held, hit } = this.ctl.read(this, foe, this.sc);
    const sc = this.sc;
    const air = this.y < 620;

    if (hit.has("toggle")) {
      this.auto = !this.auto;
      this.queue = [];
      sc.float(this, this.auto ? "COMBO ON" : "COMBO OFF", "#fff");
    }
    if (hit.has("swap") && this.cls === 5) {
      this.stance ^= 1;
      sc.float(this, this.stance ? "BOWGUN" : "BOW", "#ffe14a");
    }

    // TUNING: Passive MP trickle and posture decay per 60 Hz step.
    this.mp = Math.min(100, this.mp + 0.07);
    this.post = Math.max(0, this.post - 0.06);
    if (this.cd) this.cd--;
    if (this.bleed && --this.bleed % 20 === 0) {
      this.hp = Math.max(1, this.hp - 6);
      sc.spark(this.x, this.y - 60, 0xff3355, 4);
    }

    // Neutral movement, jump, deflect/guard, and skill openers.
    const free = this.state === "idle" || this.state === "guard";
    if (free) {
      this.face = foe.x > this.x ? 1 : -1;
      this.state = "idle";
      const dir = (held.right ? 1 : 0) - (held.left ? 1 : 0);
      this.vx = dir * 4.4;
      if (hit.has("jump") && !air) this.vy = -15;
      if (hit.has("parry")) this.set("parry", 26);
      else if (held.parry && !air) {
        this.state = "guard";
        this.vx = 0;
      } else if (hit.has("s1")) this.use(0);
      else if (hit.has("s2")) this.use(1);
      else if (hit.has("sub")) this.start(SUBS[this.sub], 0);
    }

    // Dodge can cancel out of neutral/attacks (except stun) and grants i-frames after frame 6.
    if (hit.has("dodge") && !this.cd && this.state !== "stun") {
      const dir = (held.right ? 1 : 0) - (held.left ? 1 : 0) || -this.face;
      this.set("dodge", 22);
      this.cd = 50;
      this.vx = dir * 10;
    }

    const a = this.atk;
    if (a) {
      a.t++;
      const sk = a.sk;
      // Forward dash impulse only applies during the active hitbox window.
      this.vx =
        a.t > a.s && a.t <= a.s + sk.a && sk.dash ? sk.dash * this.face : 0;
      if (a.tag === 3 && a.t < a.s && a.t % 3 === 0)
        sc.spark(this.x, this.y - 60, 0xffdd33, 3);

      // Spawn VFX/projectiles on the first frame after startup completes.
      if (a.t === a.s + 1) {
        if (sk.vy) this.vy = sk.vy;
        if (sk.heal) {
          this.mp = Math.min(100, this.mp + 35);
          this.post = Math.max(0, this.post - 35);
          sc.spark(this.x, this.y - 60, 0x7dffb0, 24);
        } else if (sk.proj && !sk.rapid) {
          for (let i = 0; i < (sk.n3 || 1); i++)
            sc.shoot(this, a, sk.n3 ? (i - 1) * 1.6 : 0);
        } else if (sk.beam) {
          sc.beam(this, a);
        } else if (!sk.proj) {
          sc.smear(this, a);
        }
      }
      if (sk.rapid && a.t > a.s && a.t <= a.s + sk.a && (a.t - a.s) % 4 === 1)
        sc.shoot(this, a, 0);

      // Single-connection melee/beam hitbox check during active frames.
      if (a.t > a.s && a.t <= a.s + sk.a && !a.landed && !sk.proj && !sk.heal) {
        const dx = (foe.x - this.x) * this.face;
        if (
          dx > -20 &&
          dx < sk.rng + 25 &&
          Math.abs(foe.y - this.y) < (sk.beam ? 60 : 105)
        ) {
          const res = sc.strike(this, foe, a, this.x);
          if (res) {
            a.landed = res === "hit";
            if (res !== "hit") {
              // Blocked or parried melee cuts end their active window early so recovery starts immediately.
              a.done = true;
              if (this.atk === a) a.s = a.t - sk.a;
            }
          }
        }
      }

      if (this.atk === a) {
        // Smite whiff/block punish: lengthen recovery if the active window ends without landing.
        if (a.tag === 3 && a.t === a.s + sk.a && !a.landed) {
          a.r *= 2.2;
          sc.float(this, "PUNISHABLE", "#ff6677");
        }
        if (a.t >= a.s + sk.a + a.r) {
          this.atk = null;
          this.state = "idle";
          const next = this.queue.shift();
          if (next) {
            this.face = foe.x > this.x ? 1 : -1;
            this.start(...next);
          }
        }
      }
    } else if (this.state !== "idle" && this.state !== "guard") {
      // Friction/momentum decay for `dodge`, `parry`, and `stun`.
      if (this.state === "dodge") this.vx *= 0.93;
      else this.vx *= 0.85;
      if (--this.t <= 0) {
        this.state = "idle";
        this.vx = 0;
      }
    }

    // Arena bounds and gravity against the `y = 620` floor.
    this.x = Phaser.Math.Clamp(this.x + this.vx, 40, 984);
    this.vy += 0.75;
    this.y = Math.min(620, this.y + this.vy);
    if (this.y === 620) this.vy = 0;

    if (this.gwait) this.gwait--;
    else this.ghost = Math.max(this.hp, this.ghost - 2.5);
  }

  /** Syncs body, dodge aura, tint telegraphing, and weapon angle to the current frame state. */
  draw(): void {
    const a = this.atk;
    const f = this.face;
    const inv = this.state === "dodge" && this.t > 6;

    this.img
      .setPosition(this.x, this.y)
      .setFlipX(f < 0)
      .setAlpha(inv ? 0.3 : 1)
      .setAngle(this.state === "stun" ? -14 * f : 0);

    this.aura
      .setVisible(inv)
      .setPosition(this.x, this.y + 7)
      .setScale(1.22, 1.13)
      .setFlipX(f < 0);

    // Visual telegraphing: stun tint, Smite startup flash, or hyper-armor tint.
    if (this.state === "stun") this.img.setTint(0xff9999);
    else if (a && a.tag === 3 && a.t < a.s)
      this.img.setTint(a.t % 6 < 3 ? 0xffee55 : 0xffffff);
    else if (a && a.sk.armor && a.t <= a.s) this.img.setTint(0xd0a0ff);
    else this.img.clearTint();

    let ang = 35;
    if (a) {
      ang = a.t <= a.s ? -110 : a.t <= a.s + a.sk.a ? 15 : 45;
      if (a.sk.proj || a.sk.beam || a.sk.rng > 155) ang = 0;
    }
    if (this.state === "parry" || this.state === "guard") ang = -75;

    this.wpn
      .setPosition(this.x + 14 * f, this.y - 52)
      .setScale(f, 1)
      .setAngle(ang * f)
      .setAlpha(inv ? 0.3 : 1);
  }
}
