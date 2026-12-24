import type {
  ClassSpec,
  ControlAction,
  LoadoutState,
  SkillSpec,
} from "../types/combat";

/**
 * Compact factory for building `SkillSpec` entries with positional frame data
 * (`s` = startup, `a` = active, `r` = recovery, `d` = damage, `rng` = range,
 * `mp` = cost) plus optional `SkillExtras` overrides (`x`).
 */
const S = (
  n: string,
  s: number,
  a: number,
  r: number,
  d: number,
  rng: number,
  mp: number,
  x: Partial<SkillSpec> = {},
): SkillSpec => ({ n, s, a, r, d, rng, mp, ...x });

/**
 * Playable and AI class definitions (`b0`..`b5` / `w0`..`w5` in procedural textures).
 * Default max HP is `1000` in `Fighter` unless overridden via `hp`.
 */
export const CLASSES: ClassSpec[] = [
  {
    n: "Katana",
    c: 0xff8a2a,
    info: "Fast iaido strikes and a wider deflect window.",
    // Extra parry window frames beyond `FightScene.strike()`'s base calculation.
    parry: 15,
    sk: [
      S("Iaido", 7, 4, 14, 70, 130, 8, { dash: 9 }),
      S("Quick Cut", 5, 4, 11, 45, 100, 4),
      S("Crescent", 13, 5, 20, 95, 150, 14),
    ],
  },
  {
    n: "Sword",
    c: 0x3fc4ff,
    info: "Balanced one-handed footsies.",
    sk: [
      S("Slash", 8, 4, 14, 60, 115, 5),
      S("Thrust", 11, 4, 17, 75, 160, 9),
      // Negative `vy` launches upward (arena floor is `y = 620`).
      S("Rising Cut", 9, 6, 21, 85, 110, 12, { vy: -9 }),
    ],
  },
  {
    n: "Two-Hand Sword",
    c: 0xb45cff,
    info: "Slow, heavy, and hard to flinch while winding up.",
    hp: 1250,
    sk: [
      // `armor: 1` grants hyper-armor during startup/active unless broken by `brk`.
      S("Cleave", 18, 6, 24, 120, 150, 9, { armor: 1 }),
      S("Upheaval", 22, 6, 28, 150, 135, 14, { armor: 1 }),
      S("Pommel", 10, 4, 16, 55, 90, 5),
    ],
  },
  {
    n: "Halberd",
    c: 0x43d9a0,
    info: "Long mid-range pokes that control space.",
    sk: [
      S("Long Poke", 11, 4, 17, 60, 210, 6),
      S("Sweep", 16, 6, 22, 90, 185, 11),
      S("Vault Stab", 13, 6, 20, 80, 170, 12, { dash: 11 }),
    ],
  },
  {
    n: "Mage",
    c: 0xff5fa8,
    info: "Zones with orbs and beams.",
    hp: 900,
    sk: [
      S("Orb", 14, 1, 18, 60, 600, 7, { proj: "orb", v: 8 }),
      S("Beam", 30, 10, 28, 130, 620, 20, { beam: 1 }),
      S("Burst", 10, 6, 24, 75, 125, 12),
    ],
  },
  {
    n: "Marksman",
    c: 0xe8d23a,
    info: "Press S or Down to swap Bow and Bowgun.",
    hp: 920,
    sk: [
      // `stance: 1` lets `Fighter.start()` swap frame data based on `this.stance`.
      S("Stance Shot", 9, 1, 13, 40, 600, 5, {
        stance: 1,
        proj: "arrow",
        v: 14,
      }),
      // `n3: 3` fires a 3-way vertical spread volley.
      S("Bow Volley", 18, 1, 22, 38, 600, 12, { proj: "arrow", v: 12, n3: 3 }),
      // `rapid: 1` emits projectiles periodically across the active window.
      S("Bowgun Rapid", 7, 13, 15, 22, 600, 9, {
        proj: "arrow",
        v: 17,
        rapid: 1,
      }),
    ],
  },
];

/**
 * Equippable sub-weapons (`L` in combat). Index bounds (`0..2`) are expected by
 * `LoadoutScene` wrap logic and `FightScene` AI randomization.
 */
export const SUBS: SkillSpec[] = [
  // `brk: 1` bypasses standard guard blocking and deals armor-break posture damage.
  S("Knuckles", 5, 4, 14, 30, 85, 8, { stun: 48, brk: 1 }),
  S("Arrows", 12, 1, 18, 45, 600, 10, {
    proj: "arrow",
    v: 15,
    pierce: 1,
    bleed: 1,
  }),
  // `heal: 1` restores MP and reduces posture instead of dealing direct damage.
  S("Talisman", 8, 1, 12, 0, 0, 0, { heal: 1 }),
];

/** Combo-step modifier labels indexed by `ComboStepTuple[1]` (`0..3`). */
export const TAGS = ["No tag", "Save", "Consecutive", "Smite"] as const;

/**
 * Mutable shared loadout state edited in place by `LoadoutScene` and read by `FightScene`.
 * Combo steps are `[skillIndex, tagIndex]`, where `-1` marks an unused slot.
 */
export const LOAD: LoadoutState = {
  cls: 0,
  sub: 0,
  combo: [
    [
      [1, 1],
      [0, 2],
      [2, 3],
    ],
    [
      [0, 0],
      [2, 3],
      [-1, 0],
    ],
  ],
};

/** Default canvas font family for HUD and body labels. */
export const FONT = '"Trebuchet MS",Verdana,sans-serif';
/** Display font family for banners, titles, and floating combat callouts. */
export const DISP = 'Impact,"Arial Narrow",sans-serif';

/**
 * Keyboard `KeyboardEvent.code` to logical `ControlAction` map.
 * Shared by `HumanController` (combat) and `LoadoutScene` (menu navigation).
 */
export const KEYS: Record<string, ControlAction> = {
  KeyA: "left",
  ArrowLeft: "left",
  KeyD: "right",
  ArrowRight: "right",
  KeyW: "jump",
  ArrowUp: "jump",
  KeyS: "swap",
  ArrowDown: "swap",
  KeyJ: "s1",
  KeyK: "s2",
  KeyL: "sub",
  KeyU: "parry",
  KeyI: "dodge",
  Tab: "toggle",
};
