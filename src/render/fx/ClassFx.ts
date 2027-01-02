import { DUAL_FX } from "./dualFx";
import * as Phaser from "phaser";
import { play } from "../../audio/sound";
import { hitWeight, Weight } from "../../data/weight";
import { camShake } from "../camera";
import { bowCast, bowDecoy, bowDrop, bowHit } from "./bowFx";
import { asBow } from "./bowLooks";
import { FLOOR_Y } from "../../config";
import type { FxSource, GameEvent } from "../../core/types";
import {
  CLASS_FX,
  type FxStyle,
  skillFx,
  type Theme,
  themeFor,
} from "../../data/fx";
import { FxKit } from "./FxKit";
import { KNUCKLE_FX } from "./knuckleFx";

type Of<T extends GameEvent["type"]> = Extract<GameEvent, { type: T }>;

interface Swing {
  e: Of<"slash">;
  theme: Theme;
  big: boolean;
}
/** Skills whose release, hit and buff effects live in mageFx.ts. */
const MAGE_OWNED = new Set([
  "magic_impact",
  "magic_lances",
  "magic_storm",
  "enchanted_barrier",
]);

/** Turns combat events into visuals, using the class and skill tables in data/fx. */
/** Katana skills whose effects are drawn frame by frame instead of from hit events. */
const ownCuts = [
  "divine_slash",
  "kasumisetsu",
  "tenryu",
  "zantei",
  "zantei_counter",
  "shadowless",
  "garyou",
  "triple_thrust",
];

export class ClassFx {
  private readonly kit: FxKit;

  constructor(private readonly scene: Phaser.Scene) {
    this.kit = new FxKit(scene);
  }

  private theme(src: FxSource): Theme {
    return themeFor(src.cls, src.id, src.skill);
  }

  private style(src: FxSource): FxStyle {
    return skillFx(src.skill).style ?? CLASS_FX[src.cls].auto;
  }

  private big(src: FxSource): boolean {
    return src.smite || !!skillFx(src.skill).heavy;
  }

  slash(e: Of<"slash">): void {
    // Dual Sword skills draw their own two-colour cuts (dualFx.ts).
    if (DUAL_FX[e.src.skill ?? ""]) return;
    // Soul Hunter's ring is drawn from match state (soulView), not from hit events.
    if (e.src.skill?.startsWith("soul_hunter")) return;
    const swing: Swing = { e, theme: this.theme(e.src), big: this.big(e.src) };
    if (e.src.skill === "magic_cannon") {
      // Outer glow and hot core; thin enough to leave both fighters visible.
      const mid = e.x + e.facing * (e.range / 2 + 40);
      this.kit.streak(
        mid,
        e.y - 4,
        e.facing,
        swing.theme.edge,
        e.range / 62,
        6,
        0,
        240,
      );
      this.kit.streak(
        mid,
        e.y - 4,
        e.facing,
        swing.theme.core,
        e.range / 66,
        2.2,
        0,
        200,
      );
      this.kit.flare(e.x + e.facing * 46, e.y - 4, swing.theme.core, 1.8);
      this.kit.ring(e.x + e.facing * 46, e.y - 4, swing.theme.edge, 2.2, 20, 4);
    }
    if ((e.src.skill ?? "") in KNUCKLE_FX) return;
    this.swings[this.style(e.src)](swing);
  }

  /** One drawing routine per style. Spells and arrows draw on 'cast' instead. */
  private readonly swings: Record<FxStyle, (s: Swing) => void> = {
    katana: ({ e, theme, big }) => {
      // These skills draw all of their own cuts (divineFx.ts, katanaFx.ts).
      if (ownCuts.includes(e.src.skill ?? "")) return;
      // Keep the arc's edge at about the skill's real reach.
      const size = e.range / 120;
      this.kit.arc(e.x, e.y, e.facing, theme.edge, size * 1.1, 0.2, 210);
      this.kit.arc(e.x, e.y, e.facing, theme.edge, size, 0.6, 160);
      this.kit.arc(e.x, e.y, e.facing, theme.core, size * 0.92, 0.75, 110);
      if (big)
        this.kit.arc(
          e.x,
          e.y,
          e.facing,
          theme.edge,
          size * 1.25,
          0.25,
          260,
          60,
        );
      // Extra lines are drawing only: damage comes from the match, one event per hit.
      const mid = e.x + e.facing * e.range * 0.6;
    },
    blade: ({ e, theme, big }) => {
      // The delayed moon blade stands up as a pillar of light, as in the footage.
      if (e.src.skill === "lunar_slash" && e.hit === 1) {
        const x = e.x + e.facing * e.range * 0.6;
        this.kit.streak(x, e.y - 30, e.facing, theme.edge, 3.4, 3, -84, 340);
        this.kit.streak(x, e.y - 30, e.facing, theme.core, 3, 1.4, -84, 280);
        return;
      }
      const x = e.x + e.facing * e.range * 0.55;
      this.kit.streak(
        x,
        e.y,
        e.facing,
        theme.edge,
        e.range / 55,
        big ? 3 : 2,
        34,
      );
      this.kit.streak(x, e.y, e.facing, theme.core, e.range / 70, 1, 34);
    },
    cross: ({ e, theme }) => {
      const x = e.x + e.facing * e.range * 0.6;
      // Two-hit skills draw one stroke per hit; single hits draw the whole X.
      const strokes =
        e.src.skill === "arcane_cross" ? [e.hit === 0 ? 42 : -42] : [42, -42];
      for (const angle of strokes) {
        this.kit.streak(x, e.y, e.facing, theme.edge, 2.4, 3, angle, 240);
        this.kit.streak(x, e.y, e.facing, theme.core, 1.9, 1.2, angle, 200);
      }
      this.kit.burst("magic", x, e.y, e.facing, theme.edge, 8);
    },
    flurry: ({ e, theme }) => {
      const up = e.hit % 2 === 0;
      this.kit.arc(
        e.x,
        e.y + (up ? 8 : -12),
        e.facing,
        theme.edge,
        e.range / 150,
        0.7,
        120,
        0,
        up ? 30 : -40,
        up ? -30 : 30,
        0.55,
      );
      this.kit.streak(
        e.x + e.facing * e.range * 0.6,
        e.y + (up ? -10 : 12),
        e.facing,
        theme.core,
        1.4,
        1,
        up ? -22 : 22,
        120,
      );
    },
    thrust: ({ e, theme, big }) => {
      if (ownCuts.includes(e.src.skill ?? "")) return;
      // Successive hits land at different heights.
      const y = e.y + [-18, 10, -4][e.hit % 3];
      const x = e.x + e.facing * e.range * 0.55;
      this.kit.streak(
        x,
        y,
        e.facing,
        theme.edge,
        e.range / 45,
        big ? 3.4 : 2.6,
      );
      this.kit.streak(x, y, e.facing, theme.core, e.range / 60, 1.1);
      this.kit.burst(
        "sparks",
        e.x + e.facing * e.range,
        y,
        e.facing,
        theme.edge,
        5,
      );
    },
    lance: ({ e, theme }) => {
      const tip = e.x + e.facing * e.range;
      const mid = e.x + e.facing * e.range * 0.55;
      this.kit.streak(mid, e.y, e.facing, theme.edge, e.range / 40, 5, 0, 260);
      this.kit.streak(
        mid,
        e.y,
        e.facing,
        theme.core,
        e.range / 48,
        1.8,
        0,
        220,
      );
      for (const off of [-22, 22])
        this.kit.streak(
          mid - e.facing * 40,
          e.y + off,
          e.facing,
          theme.edge,
          2,
          0.8,
          0,
          200,
        );
      this.kit.flare(tip, e.y, theme.core, 1.2);
      this.kit.ring(tip, e.y, theme.edge, 2.2, 16, 3);
    },
    sweep: ({ e, theme }) => {
      const back = e.hit % 2 === 1;
      const size = e.range / 125;
      this.kit.arc(
        e.x,
        e.y + 8,
        e.facing,
        theme.edge,
        size,
        0.65,
        220,
        0,
        back ? 24 : -55,
        back ? -40 : 40,
        0.38,
      );
      this.kit.arc(
        e.x,
        e.y + 8,
        e.facing,
        theme.core,
        size * 0.9,
        0.8,
        150,
        0,
        back ? 18 : -48,
        back ? -32 : 32,
        0.3,
      );
      this.kit.burst(
        "puff",
        e.x + e.facing * e.range * 0.8,
        FLOOR_Y - 6,
        e.facing,
        theme.edge,
        6,
      );
    },
    cleave: ({ e, theme, big }) => {
      const size = e.range / 115;
      // A thick overhead chop: steep sweep from above to the ground.
      this.kit.arc(
        e.x,
        e.y,
        e.facing,
        theme.edge,
        size,
        0.8,
        230,
        0,
        -75,
        38,
        1.05,
      );
      this.kit.arc(
        e.x,
        e.y,
        e.facing,
        theme.core,
        size * 0.84,
        0.7,
        170,
        0,
        -68,
        32,
        1.05,
      );
      const x = e.x + e.facing * e.range * 0.75;
      this.kit.burst("puff", x, FLOOR_Y - 4, e.facing, 0xb8a68a, big ? 14 : 5);
      if (!big) return;
      this.kit.burst(
        "debris",
        x,
        FLOOR_Y - 6,
        e.facing,
        0x8a7766,
        e.src.skill === "meteor_breaker" ? 22 : 12,
      );
      const crack = this.kit
        .image(x, FLOOR_Y + 8, "fxCrack", theme.core)
        .setDepth(9)
        .setScale(e.src.skill === "meteor_breaker" ? 1.6 : 1, 1);
      this.kit.fade(crack, 900, { ease: "Cubic.in" });
      this.kit.ring(
        x,
        FLOOR_Y - 8,
        theme.edge,
        e.src.skill === "meteor_breaker" ? 5 : 3,
      );
      camShake(this.scene, 110,
        e.src.skill === "meteor_breaker" ? 0.006 : 0.003,
      );
    },
    fist: ({ e, theme }) => {
      const x = e.x + e.facing * e.range * (0.65 + e.hit * 0.15);
      const y = e.y + (e.hit % 2 ? 14 : -14);
      const star = this.kit
        .image(x, y, "fxStar", theme.core)
        .setDepth(30)
        .setScale(1);
      this.kit.fade(star, 170, { scale: 3, angle: 45 * e.facing });
      this.kit.ring(x, y, theme.edge, 2.4, 12, 5);
      for (const off of [-10, 8])
        this.kit.streak(
          x - e.facing * 40,
          y + off,
          e.facing,
          theme.edge,
          1,
          0.8,
          0,
          130,
        );
    },
    staff: ({ e, theme }) => {
      const x = e.x + e.facing * e.range * 0.65;
      this.kit.arc(e.x, e.y, e.facing, theme.edge, e.range / 150, 0.35, 150);
      this.kit.burst("magic", x, e.y, e.facing, theme.core, 7);
    },
    bow: ({ e, theme }) => {
      // The bow's auto attack reads as a point-blank shot.
      this.kit.streak(
        e.x + e.facing * e.range * 0.6,
        e.y - 4,
        e.facing,
        theme.core,
        e.range / 60,
        0.8,
        0,
        120,
      );
      this.kit.streak(
        e.x + e.facing * e.range * 0.4,
        e.y - 4,
        e.facing,
        theme.edge,
        1,
        2,
        0,
        120,
      );
    },
    reception: ({ e, theme }) => {
      const x = e.x + e.facing * e.range * 0.55;
      for (const off of [-24, 0, 24])
        this.kit.streak(
          x + off,
          e.y - 30,
          1,
          theme.core,
          4,
          off ? 2 : 6,
          90,
          320,
        );
      this.kit.streak(x, e.y, 1, theme.core, 6, 1, 0, 300);
      this.kit.ring(x, e.y, theme.core, 4.5, 30, 5);
      this.kit.ring(x, e.y, theme.edge, 3, 24, 3);
      this.kit.ring(x, FLOOR_Y - 6, theme.edge, 5, 22, 3);
      this.kit.flare(x, e.y, theme.core, 2.4);
      this.kit.burst("magic", x, e.y, e.facing, theme.core, 18);
    },
    cast: () => {},
  };

  /** A projectile leaving the caster or bow. */
  cast(e: Of<"cast">): void {
    if (MAGE_OWNED.has(e.src.skill ?? "")) return;
    const borrowed = asBow(e.src.cls, e.src.skill);
    if (borrowed) return bowCast(this.kit, { ...e, src: { ...e.src, skill: borrowed } });
    if (e.src.cls === "marksman") return bowCast(this.kit, e);
    const theme = this.theme(e.src);
    const big = this.big(e.src);
    if (this.style(e.src) === "cast") {
      const rune = this.kit
        .image(e.x, e.y, "fxRune", theme.edge)
        .setDepth(20)
        .setScale(0.2, 0.3);
      this.kit.fade(rune, big ? 420 : 300, {
        scaleX: big ? 0.6 : 0.4,
        scaleY: big ? 1 : 0.7,
        angle: 40 * e.dir,
      });
      this.kit.flare(e.x, e.y, theme.core, big ? 1.5 : 1);
      this.kit.burst("magic", e.x, e.y, e.dir, theme.core, big ? 10 : 5);
    } else {
      // Muzzle cone and string snap.
      for (const angle of [-24, 0, 24])
        this.kit.streak(
          e.x + e.dir * 18,
          e.y,
          e.dir,
          theme.core,
          0.8,
          1,
          angle,
          110,
        );
      this.kit.flare(e.x, e.y, theme.edge, big ? 1.1 : 0.7);
      this.kit.ring(e.x - e.dir * 24, e.y, theme.edge, 1.6, 14, 2);
    }
  }

  drop(e: Of<'drop'>): void {
    bowDrop(this.kit, e);
  }

  /** A Cross Fire level gained: a ring pulls in to the bow hand. */
  level(e: Of<'level'>): void {
    const { edge, core } = this.theme(e.src);
    play(`level${e.level as 1 | 2 | 3}`);
    this.kit.ring(e.x, e.y - 62, edge, 0.3, 30 + e.level * 10, 2 + e.level);
    this.kit.flare(e.x, e.y - 62, core, 0.5 + e.level * 0.35);
  }

  /** A decoy breaking or running out. */
  vanish(e: Of<'vanish'>): void {
    const { edge } = this.theme(e.src);
    play('vanish');
    this.kit.burst('magic', e.x, e.y - 55, 1, edge, 18);
    this.kit.ring(e.x, e.y - 55, edge, 2, 30, 3);
  }

  hit(e: Of<"hit">): void {
    // MageFx draws these hits itself.
    if (MAGE_OWNED.has(e.src.skill ?? "")) return;
    const lent = asBow(e.src.cls, e.src.skill);
    if (lent) return bowHit(this.kit, { ...e, src: { ...e.src, skill: lent } });
    if (e.src.cls === "marksman") {
      bowHit(this.kit, e);
      return;
    }
    const theme = this.theme(e.src);
    const weight = hitWeight(e.src, e.more);
    const big = weight >= Weight.Heavy;
    const { x, y, dir } = e;
    // One small flash marks contact; the shape of each blow comes from knuckleFx.ts.
    if ((e.src.skill ?? "") in KNUCKLE_FX) {
      this.kit.burst("sparks", x, y, dir, theme.edge, big ? 7 : weight ? 3 : 2);
      return;
    }
    // Light taps throw half as much as an ordinary skill.
    const n = (small: number, large: number) => (big ? large : weight ? small : Math.ceil(small / 2));
    switch (this.style(e.src)) {
      case "cleave":
        this.kit.burst("debris", x, y, dir, theme.core, n(6, 16));
        this.kit.burst("sparks", x, y, dir, theme.edge, n(8, 18));
        break;
      case "cast":
      case "staff":
        this.kit.burst("magic", x, y, dir, theme.edge, n(9, 20));
        this.kit.ring(x, y, theme.core, n(2, 3), 18, 3);
        break;
      case "bow":
        this.kit.burst("splinters", x, y, dir, theme.core, n(8, 16));
        this.kit.burst("sparks", x, y, dir, theme.edge, n(4, 9));
        break;
      case "fist":
        this.kit.burst("puff", x, y, dir, theme.core, n(5, 10));
        this.kit.burst("sparks", x, y, dir, theme.edge, n(5, 12));
        break;
      default:
        this.kit.burst("sparks", x, y, dir, theme.edge, n(10, 22));
        this.kit.burst("sparks", x, y, dir, theme.core, n(4, 8));
    }
    if (skillFx(e.src.skill).linger === "poison")
      this.kit.burst("bubbles", x, y, dir, theme.edge, 18);
    this.kit.flare(x, y, theme.edge, n(9, 15) / 10);
    if (big) this.kit.ring(x, y, theme.edge);
    // A finisher also breaks the floor under the target.
    if (weight === Weight.Finisher) this.kit.burst("debris", x, y + 40, dir, theme.core, 8);
  }

  deflect(e: Of<"deflect">): void {
    const theme = this.theme(e.src);
    this.kit.flare(e.x, e.y, theme.core, 1.7);
    this.kit.ring(e.x, e.y, theme.core);
    for (const dir of [1, -1])
      this.kit.burst("sparks", e.x, e.y, dir, theme.edge, 12);
    // The Sword's parry leaves a cross; the Katana keeps a clean ring.
    if (e.src.cls === "sword")
      for (const angle of [45, -45])
        this.kit.streak(e.x, e.y, 1, theme.core, 1.7, 1.2, angle, 220);
  }

  block(e: Of<"block">): void {
    const x = e.x - e.dir * 34;
    const shield = this.kit
      .image(x, e.y, "fxShield", 0x8fd0ff)
      .setDepth(22)
      .setScale(0.8);
    this.kit.fade(shield, 260, { scale: 1.2 });
    this.kit.burst("sparks", x, e.y, -e.dir, 0xbfe6ff, 12);
  }

  guard(e: Of<"guard">): void {
    const shield = this.kit
      .image(e.x, e.y, "fxShield", 0x9dffb4)
      .setDepth(22)
      .setScale(0.5)
      .setAlpha(0.8);
    this.kit.fade(shield, 220, { scale: 0.9 });
  }

  broke(e: Of<"break">): void {
    const color = { shield: 0x8fd0ff, armor: 0xff7b54, posture: 0xffc247 }[
      e.kind
    ];
    this.kit.ring(e.x, e.y, color, 4);
    if (e.kind === "posture")
      this.kit.burst("magic", e.x, e.y - 40, 1, color, 14);
    else
      for (const dir of [1, -1])
        this.kit.burst("debris", e.x, e.y, dir, color, 10);
    camShake(this.scene, 140, 0.004);
  }

  buff(e: Of<"buff">): void {
    if (MAGE_OWNED.has(e.src.skill ?? "")) return;
    if (e.src.skill === "bow_cross_fire") play("load");
    // The decoy glitches into being instead of using the shared buff motes.
    if (e.src.skill === "decoy_shot") return bowDecoy(this.kit, e.x, e.y);
    const { edge, core } = this.theme(e.src);
    this.kit.ring(e.x, e.y - 55, edge, 2.4, 36, 3);
    if (e.src.skill === "haste") {
      for (let i = 0; i < 5; i++)
        this.kit.streak(
          e.x - 40 + i * 20,
          e.y - 30 - (i % 2) * 40,
          1,
          edge,
          1.3,
          1.4,
          -90,
          300,
        );
      return;
    }
    // Focus: motes drawn inward.
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI * 2 * i) / 10;
      const mote = this.kit
        .image(
          e.x + Math.cos(a) * 85,
          e.y - 55 + Math.sin(a) * 85,
          "fxStar",
          core,
        )
        .setDepth(30)
        .setScale(0.55);
      this.kit.fade(mote, 380, {
        x: e.x,
        y: e.y - 55,
        alpha: 0.2,
        ease: "Quad.in",
      });
    }
  }

  blink(e: Of<"blink">): void {
    const { edge } = this.theme(e.src);
    const ghost = this.scene.add
      .ellipse(e.x, e.y - 55, 44, 110, edge, 0.5)
      .setDepth(9);
    this.kit.fade(ghost, 260, { scaleX: 0.1 });
    this.kit.burst("puff", e.x, e.y - 30, 1, edge, 8);
  }

  /** Trail particles behind a live projectile. */
  projectileTrail(src: FxSource, x: number, y: number, vx: number, vy = 0): void {
    const { edge, core } = this.theme(src);
    const dir = Math.sign(vx);
    // Spells shed sparkles; arrows leave a thin, continuous wake.
    if (this.style(src) === "cast")
      this.kit.burst("magic", x - dir * 14, y, 1, edge, 1);
    else if (vy) {
      // An aimed arrow's wake lies along its flight.
      const angle = (Math.atan2(vy, Math.abs(vx)) * 180) / Math.PI;
      const back = 34 / Math.hypot(vx, vy);
      this.kit.streak(x - vx * back, y - vy * back, dir, edge, 1.1, 0.5, angle, 90);
    } else {
      this.kit.streak(x - dir * 62, y, dir, edge, 1.5, 0.6, 0, 110);
      this.kit.streak(x - dir * 46, y, dir, core, 0.8, 0.35, 0, 80);
    }
  }
}
