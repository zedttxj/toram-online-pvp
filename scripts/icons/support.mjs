// Stances and steps any class can use: a figure rather than a weapon.
import { at, burst, icon, line, shape, trail } from './kit.mjs';
import { chevron, ground, runner } from './parts.mjs';

export default {
  // Blink: the figure left behind and the one that arrives.
  shadow_step: icon(['#4a3a86', '#0a0718'],
    at(36, 66, 0, 0.82, `<g opacity="0.45">${runner('#8f7cd8')}</g>`) + trail('M28,30 Q70,4 100,34', '#c9b8ff', 4.5) +
    at(78, 68, 0, 0.98, runner('#e9e2ff'))),
  haste: icon(['#22a879', '#05261f'],
    trail('M6,40 L46,40', '#c9ffe4', 4.5) + trail('M4,66 L38,66', '#c9ffe4', 5) + trail('M6,94 L42,94', '#c9ffe4', 4.5) +
    at(78, 64, 8, 1.1, runner('#f2fff8'))),
  // A still eye: energy coming back.
  focus: icon(['#2c6fd8', '#08123c'],
    line('M64,10 L64,26 M26,24 L38,36 M102,24 L90,36', '#bfe4ff', 6) +
    shape('M14,66 Q64,20 114,66 Q64,112 14,66 Z', '#f4f8ff') +
    `<circle cx="64" cy="66" r="24" fill="#3f8fe8" stroke="#190d1c" stroke-width="4"/><circle cx="64" cy="66" r="10" fill="#0c1a40"/>` +
    burst(55, 57, 9, '#fff', 4, 0.3)),
};
