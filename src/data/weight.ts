/**
 * How hard each attack should feel. Drawing and sound only: nothing here touches damage,
 * stun or frame data.
 */
import type { FxSource } from '../core/types';

export const enum Weight { Light, Medium, Heavy, Finisher }

const heavy = Weight.Heavy;
const finisher = Weight.Finisher;

/** Skills not listed are medium. */
const SKILL_WEIGHT: Record<string, Weight> = {
  zantei_counter: heavy, shadowless: heavy, garyou: finisher, divine_slash: finisher,
  poison_reception: heavy, death_reception: finisher,
  cleaver: finisher, hammer_slam: heavy, lunar_slash: heavy, soul_hunter_ths: heavy, meteor_breaker: finisher,
  draconic_charge: heavy, dragon_tooth: heavy, lance: heavy,
  magic_lances: heavy, magic_cannon: finisher,
  snipe: heavy, parabola_cannon: heavy, hunt_arrow: heavy, vanquisher: finisher,
  bow_cross_fire_release: finisher, cross_fire_release: finisher,
  shell_break: heavy, geyser_kick: heavy, goliath_punch: finisher, chariot: heavy, chariot_release: finisher,
  energy_counter: heavy,
  aerial_cut: heavy, shining_cross: heavy, arcane_strike: heavy,
  // Quick strings: each blow stays small.
  rush: Weight.Light, knuckle_rush: Weight.Light, phantom_fist: Weight.Light, knife_flurry: Weight.Light,
  twin_blades: Weight.Light, throwing_knife: Weight.Light, decoy_shot: Weight.Light, volley: Weight.Light,
  // A decoy's arrow is a poke.
  bow_arrow: Weight.Light,
};

/** The Great Sword's ordinary swing has a windup and a heavy blade behind it. */
const HEAVY_AUTO: Partial<Record<FxSource['cls'], Weight>> = { twohand: Weight.Medium };

/** `more` marks a blow that the same attack will follow up: only the last one lands at full weight. */
export function hitWeight(src: FxSource, more = false): Weight {
  if (more) return Weight.Light;
  const base = src.skill ? (SKILL_WEIGHT[src.skill] ?? Weight.Medium) : (HEAVY_AUTO[src.cls] ?? Weight.Light);
  // Smite is a called-out big moment whatever it rides on.
  return src.smite ? Math.max(base, Weight.Heavy) : base;
}
