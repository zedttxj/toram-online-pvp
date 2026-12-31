/** Numbers for the Knuckles arts (docs/knuckle/pvp-proposal.md). All provisional. */
export const PURSUIT = {
  /** Frames after a skill hit in which a forward press dashes. */
  window: 20,
  /** No dash when the foe is already this close. */
  minGap: 100,
};
export const ABSTRACT = { cooldown: 180, damage: 0.6, linger: 8 };
export const ASURA = {
  frames: 480,
  cooldown: 1200,
  damage: 1.1,
  reduction: 0.2,
  mpPerHit: 3,
  /** From this much strain, each attack costs a share of max HP. */
  strainCost: 4,
  hpCost: 0.03,
  strainLimit: 6,
  /** The phantom arm's share of an auto attack. */
  armDamage: 0.35,
  armDelay: 3,
  armFlight: 7,
};
/** After the stance ends: every auto attack that lands brings a barrage of fists. */
export const RELEASE = {
  frames: 240,
  framesPerStrain: 60,
  fists: 8,
  spacing: 3,
  flight: 12,
  damage: 4,
  damagePerStrain: 0.5,
  /** A fist misses a target that has got this far from the user. */
  reach: 220,
};
/** Frames between invulnerability windows granted by two different arts. */
export const IFRAME_LOCK = 60;
export const FEAR = { window: 90, delay: 12, immunity: 1200 };
