import type { Interrupt } from '../core/types';

/** Frames a fighter can't suffer the same interruption again, counted from when it lands. */
export const IMMUNITY: Record<Interrupt, number> = { flinch: 5 * 60, tumble: 10 * 60, stun: 30 * 60 };

/** A hit that locks at least this long is a stun; anything shorter is a flinch. */
export const STUN_FROM = 29;
