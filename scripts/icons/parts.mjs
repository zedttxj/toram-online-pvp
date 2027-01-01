// The weapons and props. Weapons point right, centred on (0,0), about 90 wide.
import { INK, flat, line, shape } from './kit.mjs';

const STEEL = '#c8d4ea', STEEL_DARK = '#7b89ab', STEEL_LIGHT = '#f4f8ff', GOLD = '#f0b64a', WOOD = '#8a5a36', LEATHER = '#4a2c4e';

export const sword = shape('M-30,-7 L-48,-7 L-48,7 L-30,7 Z', LEATHER) + shape('M-54,-8 L-46,-8 L-46,8 L-54,8 Z', GOLD) +
  shape('M-22,-9 L32,-9 L50,0 L32,9 L-22,9 Z', STEEL) + flat('M-22,1 L48,1 L32,7 L-22,7 Z', STEEL_DARK) +
  line('M-18,-4 L30,-4', STEEL_LIGHT, 3) + shape('M-32,-20 L-22,-22 L-20,22 L-32,20 Z', GOLD);

export const dagger = shape('M-20,-6 L-36,-6 L-36,6 L-20,6 Z', LEATHER) + shape('M-42,-7 L-34,-7 L-34,7 L-42,7 Z', '#b78cf0') +
  shape('M-14,-11 L14,-13 Q32,-10 42,3 Q24,10 -14,9 Z', STEEL) + flat('M-14,2 L38,3 Q22,8 -14,7 Z', STEEL_DARK) +
  line('M-10,-6 L14,-8 Q26,-6 32,-2', STEEL_LIGHT, 3) + shape('M-22,-17 Q-12,-10 -12,0 Q-12,10 -22,17 L-16,0 Z', GOLD, 3.5);

/** Polearm: long shaft, axe blade above, spike in front. */
export const halberd = shape('M-64,-5 L20,-5 L20,5 L-64,5 Z', WOOD, 3.5) +
  shape('M-4,-6 Q-8,-28 6,-36 Q30,-30 30,-6 Q16,-14 -4,-6 Z', STEEL) + flat('M6,-32 Q26,-26 27,-12 Q18,-18 8,-16 Z', STEEL_LIGHT) +
  shape('M2,6 L18,6 L4,22 Z', STEEL_DARK, 3.5) + shape('M18,-10 L32,-9 L56,0 L32,9 L18,10 Z', STEEL) + flat('M20,1 L52,1 L32,7 L20,7 Z', STEEL_DARK) +
  shape('M-6,-8 L4,-8 L4,8 L-6,8 Z', GOLD, 3) + shape('M-8,6 L0,6 L-6,28 L-14,20 L-22,26 Z', '#3fbf7f', 3);

export const arrow = line('M-40,0 L24,0', INK, 12) + line('M-40,0 L24,0', '#d7b071', 5.5) +
  shape('M-52,-15 L-30,-13 L-20,0 L-30,13 L-52,15 L-42,0 Z', '#e9d94a', 3.5) +
  shape('M18,-15 L50,0 L18,15 L26,0 Z', STEEL, 3.5) + flat('M28,1 L45,1 L22,11 Z', STEEL_DARK);

/** A short heavy crossbow bolt. */
export const bolt = line('M-26,0 L18,0', INK, 15) + line('M-26,0 L18,0', '#d7b071', 8) +
  shape('M-36,-14 L-16,-8 L-16,8 L-36,14 L-30,0 Z', '#3fc9b5', 3.5) +
  shape('M14,-15 L42,0 L14,15 Z', STEEL, 3.5) + flat('M16,1 L37,1 L16,11 Z', STEEL_DARK);

/** A recurve bow standing upright, aiming right. */
export const bow = line('M-8,-48 L-24,0 L-8,48', '#f4f1ff', 3) +
  shape('M-12,-52 Q-2,-56 2,-48 Q30,-28 14,-8 L14,8 Q30,28 2,48 Q-2,56 -12,52 Q-6,46 -5,44 Q16,26 4,10 L4,-10 Q16,-26 -5,-44 Q-6,-46 -12,-52 Z', '#b9752f', 3.5) +
  shape('M3,-11 L15,-11 L15,11 L3,11 Z', '#e9d94a', 3);

export const crossbow = shape('M-48,-2 L20,-9 L24,7 L-20,10 L-34,24 L-48,20 Z', WOOD) +
  line('M8,-38 L-12,-2 L8,34', '#f4f1ff', 3) +
  shape('M2,-42 Q34,-28 34,-2 Q34,26 2,38 L4,28 Q22,18 22,-2 Q22,-22 4,-32 Z', '#2f8f86') +
  shape('M-14,-12 L26,-12 L28,-3 L-14,-1 Z', STEEL, 3) + shape('M-18,8 L-8,8 L-12,20 L-18,18 Z', GOLD, 3);

export const shield = shape('M-30,-38 Q0,-30 30,-38 L28,6 Q22,30 0,44 Q-22,30 -28,6 Z', '#3fc9b5') +
  shape('M-19,-25 Q0,-20 19,-25 L18,4 Q14,20 0,30 Q-14,20 -18,4 Z', STEEL, 3) + flat('M0,-22 L19,-25 L18,4 Q14,20 0,30 Z', STEEL_DARK) +
  shape('M-7,-8 L0,-16 L7,-8 L0,6 Z', GOLD, 3);

/** A soul: a small flame with a tail and two eyes. */
export const wisp = (colour) => shape('M0,-26 Q6,-12 14,-4 Q22,8 14,18 Q6,28 -8,22 Q-18,14 -14,2 Q-12,-6 -6,-10 Q-6,-2 -1,0 Q4,-10 0,-26 Z', colour, 3) +
  flat('M-6,4 q3,-3 6,0 q-1,6 -3,6 q-3,0 -3,-6 Z M5,4 q3,-3 6,0 q0,6 -3,6 q-3,0 -3,-6 Z', INK);

/** A thick direction arrow. */
export const chevron = (colour) => shape('M-20,-22 L4,-22 L26,0 L4,22 L-20,22 L2,0 Z', colour, 3.5);

/** A figure mid-stride, for steps and stances. */
export const runner = (colour) => shape('M4,-34 a10,10 0 1,0 0.1,0 Z', colour, 3.5) +
  shape('M-8,-14 L10,-12 L22,0 L32,-2 L34,6 L18,10 L8,2 L4,14 L18,26 L14,42 L5,40 L8,29 L-8,18 L-18,34 L-36,38 L-37,30 L-23,26 L-12,4 L-13,-4 L-24,4 L-30,-2 Z', colour, 3.5);

/** Sight ring over a target. */
export const reticle = (colour, r = 34) => [[INK, 9], [colour, 4.5]].map(([c, w]) =>
  `<circle cx="0" cy="0" r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>` +
  line(`M0,${-r - 9} L0,${-r + 11} M0,${r - 11} L0,${r + 9} M${-r - 9},0 L${-r + 11},0 M${r - 11},0 L${r + 9},0`, c, w)).join('');

/** A magic or warning circle seen on the floor. */
export const ring = (cx, cy, rx, ry, colour) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${colour}" fill-opacity="0.22" stroke="${colour}" stroke-width="4"/>` +
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx * 0.6}" ry="${ry * 0.6}" fill="none" stroke="${colour}" stroke-width="2.5"/>`;
export const drop = (colour) => shape('M0,-18 Q14,0 14,8 Q14,21 0,21 Q-14,21 -14,8 Q-14,0 0,-18 Z', colour, 3.5) + line('M-6,7 Q-7,13 -1,15', '#fff', 3);
export const ground = (colour) => flat('M4,104 Q64,92 124,104 L124,124 L4,124 Z', colour);
