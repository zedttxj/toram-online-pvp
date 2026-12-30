/**
 * The only hits that pause, in 60 Hz frames. A pause starts when the hit is confirmed,
 * holds the drawing of the attacker and the target, and never stops the match.
 */
export const HITSTOP = {
  /** Divine Slash's cut. */
  divineSlash: 12,
  /** Kasumisetsu Getsuka's extra cut, which only exists with the Tenryu Ransei buff. */
  kasumisetsuFinisher: 9,
  /** Zantei Settetsu's counter, after a successful parry. */
  zanteiCounter: 10,
} as const;
