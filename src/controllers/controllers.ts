import Phaser from "phaser";
import { KEYS, SUBS } from "../data/gameData";
import type {
  ControlAction,
  ControllerFrameInput,
  FighterLike,
  ProjectileEntity,
  SkillSpec,
} from "../types/combat";

export interface FightSceneHost extends Phaser.Scene {
  shots: ProjectileEntity[];
  float(p: FighterLike, s: string, col: string): void;
  spark(x: number, y: number, col: number, n: number): void;
  smear(p: FighterLike, a: NonNullable<FighterLike["atk"]>): void;
  beam(p: FighterLike, a: NonNullable<FighterLike["atk"]>): void;
  shoot(p: FighterLike, a: NonNullable<FighterLike["atk"]>, vy: number): void;
  strike(
    att: FighterLike,
    def: FighterLike,
    a: NonNullable<FighterLike["atk"]>,
    srcX: number,
  ): "dodge" | "parry" | "block" | "hit" | null;
}

export class HumanController {
  held: Partial<Record<ControlAction, boolean>> = {};
  private queue = new Set<ControlAction>();
  private kb?: Phaser.Input.Keyboard.KeyboardPlugin;
  private onKeyDown?: (e: KeyboardEvent) => void;
  private onKeyUp?: (e: KeyboardEvent) => void;

  constructor(sc: Phaser.Scene) {
    const kb = sc.input.keyboard;
    if (!kb) return;
    this.kb = kb;

    this.onKeyDown = (e: KeyboardEvent) => {
      const k = KEYS[e.code];
      if (k) {
        this.held[k] = true;
        if (!e.repeat) this.queue.add(k);
      }
    };
    this.onKeyUp = (e: KeyboardEvent) => {
      const k = KEYS[e.code];
      if (k) this.held[k] = false;
    };

    kb.on("keydown", this.onKeyDown);
    kb.on("keyup", this.onKeyUp);
  }

  destroy(): void {
    if (!this.kb) return;
    if (this.onKeyDown) this.kb.off("keydown", this.onKeyDown);
    if (this.onKeyUp) this.kb.off("keyup", this.onKeyUp);
    this.held = {};
    this.queue.clear();
  }
  // ...

  press(k: ControlAction): void {
    this.held[k] = true;
    this.queue.add(k);
  }

  read(): ControllerFrameInput {
    const hit = this.queue;
    this.queue = new Set<ControlAction>();
    return { held: this.held, hit };
  }
}

export class AIController {
  private t = 0;
  private held: Partial<Record<ControlAction, boolean>> = {};

  read(
    me: FighterLike,
    foe: FighterLike,
    sc: FightSceneHost,
  ): ControllerFrameInput {
    const hit = new Set<ControlAction>();
    if (--this.t > 0) return { held: this.held, hit };
    this.t = 12 + ((Math.random() * 12) | 0);

    const h = this.held;
    const d = Math.abs(foe.x - me.x);
    const to: ControlAction = foe.x > me.x ? "right" : "left";
    const away: ControlAction = to === "right" ? "left" : "right";
    const threat =
      (foe.atk && d < foe.atk.sk.rng + 50) ||
      sc.shots.some((p) => p.owner === foe && Math.abs(p.img.x - me.x) < 150);
    const r = Math.random();

    if (threat && r < 0.55) {
      if (r < 0.18) hit.add("parry");
      else if (r < 0.34) {
        h[away] = true;
        hit.add("dodge");
      } else h.parry = true;
      return { held: h, hit };
    }

    const opts = (
      [
        ["s1", me.first(0)],
        ["s2", me.first(1)],
        ["sub", SUBS[me.sub]],
      ] as Array<[ControlAction, SkillSpec | null | undefined]>
    ).filter((entry): entry is [ControlAction, SkillSpec] => {
      const skill = entry[1];
      if (!skill || typeof skill === "string") return false;
      const inRange = skill.heal
        ? me.mp < 30
        : d < skill.rng * (skill.proj || skill.beam ? 1 : 0.95);
      return inRange && me.mp >= skill.mp;
    });

    const ranged = me.cls > 3;
    if (opts.length && r < 0.7) {
      hit.add(opts[(Math.random() * opts.length) | 0][0]);
      h[to] = true;
      this.t = 20;
    } else if (ranged && d < 230) {
      h[away] = true;
      if (r > 0.9) hit.add("dodge");
    } else if (d > (ranged ? 430 : 110)) {
      h[to] = true;
    }

    if (r > 0.95) hit.add("jump");
    if (me.x < 70 || me.x > 954) {
      delete h[away];
      h[to] = true;
    }
    return { held: h, hit };
  }
}
