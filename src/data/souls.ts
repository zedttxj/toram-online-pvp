/**
 * Soul Hunter and Eternal Nightmare numbers. Reasoning: docs/skills/soul-hunter.md.
 * HP shares are of maximum HP.
 */
export const SOULS = {
  max: 10,
  /** HP the user pays for one soul. Damage from the foe never counts. */
  hpPerSoul: 0.01,
  /** One large payment (Tenacity, Bloodsucker) can't fill the gauge by itself. */
  maxPerPayment: 3,
  mpPerSoul: 3,
  nightmare: { frames: 720, interval: 60, drain: 0.01, floor: 0.15, cooldown: 300 },
};
