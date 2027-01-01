// Daggers: a short curved blade with a violet grip, on plum and dark colours.
import { INK, at, burst, flat, icon, line, shape, trail } from './kit.mjs';
import { dagger, drop, ring } from './parts.mjs';

export default {
  // A stance: two daggers crossed inside a turning ring.
  knife_combat: icon(['#1f9b88', '#062430'],
    trail('M20,44 Q42,8 90,18', '#8fffe6', 4.5) + trail('M108,84 Q86,120 38,110', '#8fffe6', 4.5) +
    at(58, 66, -46, 1.04, dagger) + at(70, 66, -134, 1.04, dagger)),
  throwing_knife: icon(['#8a7428', '#231a05'],
    trail('M6,52 L46,56', '#fff2b0', 4) + trail('M4,70 L34,70', '#fff2b0', 5) + trail('M10,90 L46,82', '#fff2b0', 3.5) +
    at(76, 65, -6, 1.18, dagger)),
  poison_dagger: icon(['#4f8f2c', '#10240a'],
    at(58, 52, 36, 1.12, dagger) + at(92, 92, 0, 1.15, drop('#a6f04a')) + at(36, 92, 0, 0.62, drop('#a6f04a')) +
    at(58, 108, 0, 0.45, drop('#a6f04a'))),
  // Two close stabs.
  flincher_knife: icon(['#c23a44', '#2c0712'],
    at(54, 40, 14, 0.82, dagger) + at(48, 86, -10, 0.82, dagger) + burst(98, 52, 22, '#ffe27a') + burst(94, 80, 17, '#fff')),
  // Through the foe, leaving a ghost of the strike.
  arcane_strike: icon(['#6448cc', '#130a38'],
    flat('M70,16 Q96,62 70,112 L52,112 Q76,62 52,16 Z', '#cbb4ff', 0.6) + trail('M4,66 L120,66', '#b48cff', 8) +
    at(78, 66, 0, 1.08, dagger) + burst(27, 66, 17, '#fff', 4, 0.22)),
  // The poison bursts.
  death_reception: icon(['#5c1f66', '#08030e'],
    burst(64, 64, 62, '#9dff4a', 10, 0.45) + burst(64, 64, 40, '#3c1650', 10, 0.55) +
    at(64, 62, 0, 1.75, shape('M-16,-6 Q-16,-22 0,-22 Q16,-22 16,-6 Q16,3 9,5 L9,13 L-9,13 L-9,5 Q-16,3 -16,-6 Z', '#f1ecff', 2.6) +
      flat('M-9,-9 a4.5,4.5 0 1,0 0.1,0 Z M9,-9 a4.5,4.5 0 1,0 0.1,0 Z M0,0 l3,5 -6,0 Z', INK)), true),
  // A flurry of small cuts.
  knife_flurry: icon(['#2f6f9e', '#08172e'],
    [[20, 24, 86, 52], [38, 100, 104, 62], [16, 62, 76, 96], [54, 14, 112, 40]].map(([x1, y1, x2, y2]) =>
      trail(`M${x1},${y1} L${x2},${y2}`, '#bfe9ff', 3.5)).join('') + at(60, 66, -22, 1.08, dagger)),
};
