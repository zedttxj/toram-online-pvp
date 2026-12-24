import Phaser from "phaser";
import {
  AIController,
  type FightSceneHost,
  HumanController,
} from "../controllers/controllers";
import { CLASSES, DISP, LOAD, SUBS } from "../data/gameData";
import { Fighter } from "../entities/Fighter";
import {
  drawBackdrop,
  makeButton,
  makeText,
} from "../textures/proceduralTextures";
import type {
  ActiveAttack,
  ComboChain,
  ControlAction,
  FighterLike,
  MatchStats,
  ProjectileEntity,
} from "../types/combat";

export class FightScene extends Phaser.Scene implements FightSceneHost {
  private human!: HumanController;
  private fighters: [Fighter, Fighter] = [] as unknown as [Fighter, Fighter];
  shots: ProjectileEntity[] = [];

  private stop = 0;
  private acc = 0;
  private over = 0;
  private round = 1;
  private stats: MatchStats = { dmg: 0, def: 0, ko: 0 };

  private hud!: Phaser.GameObjects.Graphics;
  private scoreT!: Phaser.GameObjects.Text;
  private roundT!: Phaser.GameObjects.Text;
  private badge: Phaser.GameObjects.Text[] = [];
  private banner!: Phaser.GameObjects.Text;

  constructor() {
    super("fight");
  }

  create(): void {
    drawBackdrop(this);
    this.human = new HumanController(this);

    const aiCls = (Math.random() * 6) | 0;
    const aiSub = (Math.random() * 3) | 0;
    const aiCombo: [ComboChain, ComboChain] = [
      [
        [0, 2],
        [1, 0],
        [-1, 0],
      ],
      [
        [1, 0],
        [2, 3],
        [-1, 0],
      ],
    ];

    this.fighters = [
      new Fighter(this, 260, LOAD.cls, LOAD.sub, LOAD.combo, this.human, "You"),
      new Fighter(
        this,
        764,
        aiCls,
        aiSub,
        aiCombo,
        new AIController(),
        "Rival",
      ),
    ];

    this.shots = [];
    this.stop = 0;
    this.acc = 0;
    this.over = 0;
    this.round = 1;
    this.stats = { dmg: 0, def: 0, ko: 0 };

    this.hud = this.add.graphics().setDepth(10);
    this.fighters.forEach((p, i) =>
      makeText(
        this,
        i ? 804 : 220,
        18,
        `${p.name}: ${p.c.n} + ${SUBS[p.sub].n}`,
        18,
      ).setDepth(11),
    );
    this.scoreT = makeText(this, 512, 66, "", 18, "#ffd9a8").setDepth(11);
    this.roundT = makeText(this, 512, 32, "", 28, "#fff", DISP).setDepth(11);
    this.badge = this.fighters.map((_, i) =>
      makeText(this, i ? 900 : 124, 108, "", 17).setDepth(11),
    );
    this.banner = makeText(this, 512, 260, "", 64, "#fff", DISP).setDepth(30);
    this.say("Round 1");

    this.input.addPointer(3);
    this.input.keyboard?.addCapture("TAB,UP,DOWN,LEFT,RIGHT,SPACE");

    const defs: Array<[string, ControlAction, number, number?]> = [
      ["◀", "left", 60],
      ["▶", "right", 146],
      ["Jump", "jump", 236],
      ["J Combo 1", "s1", 355],
      ["K Combo 2", "s2", 478],
      ["L Sub", "sub", 588],
      ["U Deflect", "parry", 694],
      ["I Dodge", "dodge", 806],
      ["Tab Auto", "toggle", 916],
    ];
    if (LOAD.cls === 5) defs.push(["S Swap", "swap", 60, 610]);

    defs.forEach(([label, key, x, y]) => {
      const w = x < 200 ? 78 : x < 260 ? 80 : 104;
      const b = makeButton(this, x, y ? 650 : 710, w, 62, label, null, 17);
      b.r.on("pointerdown", () => this.human.press(key));
      (["pointerup", "pointerout"] as const).forEach((ev) =>
        b.r.on(ev, () => {
          this.human.held[key] = false;
        }),
      );
    });

    const clear = () => {
      this.human.held = {};
    };
    this.game.events.on("blur", clear);
    this.events.once("shutdown", () => this.game.events.off("blur", clear));
  }

  private say(s: string): void {
    this.banner.setText(s).setAlpha(1);
    this.tweens.killTweensOf(this.banner);
    this.tweens.add({
      targets: this.banner,
      alpha: 0,
      delay: 700,
      duration: 300,
    });
  }

  float(p: FighterLike, s: string, col: string): void {
    p.lane = ((p.lane || 0) + 1) % 3;
    const t = makeText(
      this,
      p.x,
      p.y - 135 - p.lane * 24,
      s,
      24,
      col,
      DISP,
    ).setDepth(25);
    this.tweens.add({
      targets: t,
      y: t.y - 40,
      alpha: 0,
      duration: 800,
      onComplete: () => t.destroy(),
    });
  }

  spark(x: number, y: number, col: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const d = this.add.image(x, y, "dot").setTint(col).setDepth(8);
      this.tweens.add({
        targets: d,
        x: x + (Math.random() - 0.5) * 140,
        y: y + (Math.random() - 0.5) * 120,
        alpha: 0,
        scale: 0.2,
        duration: 260,
        onComplete: () => d.destroy(),
      });
    }
  }

  smear(p: FighterLike, a: ActiveAttack): void {
    const s = this.add
      .image(p.x + 10 * p.face, p.y - 58, "arc")
      .setOrigin(p.face < 0 ? 0.7 : 0.3, 0.5)
      .setTint(a.tag === 3 ? 0xffdd33 : p.c.c)
      .setFlipX(p.face < 0)
      .setDepth(7);
    s.setScale(a.sk.rng / 140, a.tag === 3 ? 1.5 : 1);
    this.tweens.add({
      targets: s,
      alpha: 0,
      scaleX: s.scaleX * 1.25,
      scaleY: s.scaleY * 0.5,
      duration: 190,
      onComplete: () => s.destroy(),
    });
  }

  beam(p: FighterLike, a: ActiveAttack): void {
    const r = this.add
      .rectangle(
        p.x + 40 * p.face,
        p.y - 58,
        590,
        a.tag === 3 ? 46 : 28,
        a.tag === 3 ? 0xffdd33 : 0xff8ac4,
        0.85,
      )
      .setOrigin(p.face > 0 ? 0 : 1, 0.5);
    this.tweens.add({
      targets: r,
      alpha: 0,
      scaleY: 0.1,
      duration: 240,
      onComplete: () => r.destroy(),
    });
  }

  shoot(p: FighterLike, a: ActiveAttack, vy: number): void {
    const sk = a.sk;
    const img = this.add
      .image(p.x + 40 * p.face, p.y - 58, sk.proj || "arrow")
      .setTint(a.tag === 3 ? 0xffdd33 : sk.pierce ? 0xff5566 : p.c.c)
      .setFlipX(p.face < 0);
    this.shots.push({
      img,
      owner: p,
      atk: a,
      vx: (sk.v || 12) * p.face,
      vy,
      life: 90,
    });
  }

  strike(
    att: FighterLike,
    def: FighterLike,
    a: ActiveAttack,
    srcX: number,
  ): "dodge" | "parry" | "block" | "hit" | null {
    const sk = a.sk;
    const front = (srcX - def.x) * def.face >= 0;
    const y = def.y - 60;

    if (def.state === "dodge" && def.t > 6) {
      if (!a.dodged) {
        a.dodged = true;
        this.float(def, "I-FRAME", "#7ff4ff");
      }
      return null;
    }

    if (def.state === "parry" && def.t > 26 - (def.c.parry || 11) && front) {
      def.mp = Math.min(100, def.mp + 25);
      this.float(def, "DEFLECT!", "#9fdcff");
      this.spark(def.x + 35 * def.face, y, 0x66bbff, 16);
      this.spark(def.x + 35 * def.face, y, 0xffffff, 12);
      this.stop = 6;
      def.state = "idle";
      if (def === this.fighters[0]) this.stats.def++;
      att.post += 35;
      if (!sk.proj) att.set("stun", 42);
      this.guardBreak(att);
      return "parry";
    }

    let dmg = a.d;
    let res: "block" | "hit" = "hit";

    if (def.state === "guard" && front && !sk.brk) {
      res = "block";
      dmg *= sk.pierce ? 0.5 : 0.15;
      def.post += a.d * (a.tag === 3 ? 0.5 : 0.3);
      this.float(def, "BLOCK", "#ccd");
      this.stop = 3;
      this.guardBreak(def);
    } else {
      if (sk.brk && (def.state === "guard" || (def.atk && def.atk.sk.armor))) {
        def.post += 45;
        this.float(def, "ARMOR BREAK", "#ff9966");
      }
      const armored = Boolean(
        def.atk &&
        def.atk.sk.armor &&
        def.atk.t <= def.atk.s + def.atk.sk.a &&
        !sk.brk,
      );
      if (!armored) {
        def.set("stun", sk.stun || (sk.rapid ? 10 : a.tag === 3 ? 30 : 20));
        def.vx = (def.x >= srcX ? 1 : -1) * (a.tag === 3 ? 12 : 6);
      } else {
        dmg *= 0.8;
      }
      if (sk.bleed) def.bleed = 140;
      this.stop = a.tag === 3 ? 6 : sk.rapid ? 3 : 4;
      if (a.tag === 3) this.cameras.main.shake(180, 0.009);
      this.guardBreak(def);
    }

    def.hp = Math.max(0, def.hp - dmg);
    (def as Fighter).gwait = 35;
    this.spark(
      def.x,
      y,
      res === "block" ? 0x8899ff : 0xffcc88,
      res === "block" ? 5 : 11,
    );
    if (att === this.fighters[0]) this.stats.dmg += Math.round(dmg);
    return res;
  }

  private guardBreak(p: FighterLike): void {
    if (p.post >= 100) {
      p.post = 0;
      p.set("stun", 100);
      this.float(p, "GUARD BREAK", "#ff5555");
      this.stop = 6;
    }
  }

  private score(): number {
    const s = this.stats;
    return s.dmg + s.def * 100 + s.ko * 500;
  }

  private step(): void {
    if (this.stop > 0) {
      this.stop--;
      return;
    }
    if (this.over) {
      if (--this.over === 0) this.endRound();
      return;
    }

    const [a, b] = this.fighters;
    a.tick(b);
    b.tick(a);

    if (
      Math.abs(a.x - b.x) < 42 &&
      Math.abs(a.y - b.y) < 80 &&
      a.state !== "dodge" &&
      b.state !== "dodge"
    ) {
      const s = a.x < b.x ? -3 : 3;
      a.x = Phaser.Math.Clamp(a.x + s, 40, 984);
      b.x = Phaser.Math.Clamp(b.x - s, 40, 984);
    }

    this.shots = this.shots.filter((p) => {
      p.img.x += p.vx;
      p.img.y += p.vy;
      const foe = p.owner === a ? b : a;
      let gone = --p.life < 0 || p.img.x < -40 || p.img.x > 1064;
      if (
        !gone &&
        Math.abs(p.img.x - foe.x) < 30 &&
        p.img.y > foe.y - 115 &&
        p.img.y < foe.y
      ) {
        const res = this.strike(p.owner, foe, p.atk, p.img.x - p.vx * 4);
        if (res === "parry") {
          p.owner = foe;
          p.vx *= -1;
          p.vy = 0;
          p.life = 90;
          p.img.toggleFlipX();
        } else if (res) {
          if (res === "hit") p.atk.landed = true;
          gone = true;
        }
      }
      if (gone) p.img.destroy();
      return !gone;
    });

    if (a.hp <= 0 || b.hp <= 0) {
      const w = a.hp > b.hp ? a : b;
      w.wins++;
      if (w === a) this.stats.ko++;
      this.say(w === a ? "K.O.! Round won" : "K.O.! Round lost");
      this.over = 80;
    }
  }

  private endRound(): void {
    const [a, b] = this.fighters;
    if (a.wins > 1 || b.wins > 1) {
      this.scene.start("over", {
        win: a.wins > 1,
        score: this.score(),
        ...this.stats,
        w: a.wins,
        l: b.wins,
      });
      return;
    }
    this.shots.forEach((p) => p.img.destroy());
    this.shots = [];
    a.reset(260);
    b.reset(764);
    this.say(`Round ${++this.round}`);
  }

  update(_: number, dt: number): void {
    this.acc += Math.min(dt, 100);
    while (this.acc >= 16.66) {
      this.acc -= 16.66;
      this.step();
      if (!this.scene.isActive()) return;
    }

    this.fighters.forEach((p) => p.draw());
    const g = this.hud.clear();

    this.fighters.forEach((p, i) => {
      const bar = (y: number, h: number, w: number, v: number, col: number) => {
        const x = i ? 1004 - w : 20;
        g.fillStyle(0x05060f, 0.85).fillRect(x - 2, y - 2, w + 4, h + 4);
        g.fillStyle(col).fillRect(i ? x + w * (1 - v) : x, y, w * v, h);
      };
      bar(34, 24, 400, p.ghost / p.max, 0xffffff);
      const x = i ? 604 : 20;
      g.fillStyle(i ? 0xff4d6d : 0x39e07a).fillRect(
        i ? x + 400 * (1 - p.hp / p.max) : x,
        34,
        400 * (p.hp / p.max),
        24,
      );
      bar(64, 7, 320, p.post / 100, p.post > 70 ? 0xff5533 : 0xffb02e);
      bar(79, 9, 220, p.mp / 100, 0x3fa9ff);
      for (let n = 0; n < 2; n++) {
        g.fillStyle(n < p.wins ? 0xffc24a : 0x333866).fillCircle(
          i ? 590 - n * 20 : 434 + n * 20,
          86,
          7,
        );
      }
      this.badge[i]
        .setText(p.auto ? "COMBO ON" : "COMBO OFF")
        .setColor(p.auto ? "#7dffb0" : "#ff8899");
    });

    this.roundT.setText(`Round ${this.round}`);
    this.scoreT.setText(`Score ${this.score()}`);
  }
}
