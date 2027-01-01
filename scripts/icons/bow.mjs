// Bow: the recurve bow and yellow-fletched arrows, on warm olive and dusk colours.
import { INK, at, burst, flat, icon, line, shape, trail } from './kit.mjs';
import { arrow, bow, chevron, ground, reticle, ring, runner } from './parts.mjs';

const charge = (colour) => [[18, 34], [14, 92], [44, 108]].map(([x, y]) => burst(x, y, 10, colour, 4, 0.25)).join('');
export default {
  // An arrow through a guard.
  pierce_shot: icon(['#b89a26', '#2e2204'],
    at(84, 62, 0, 1, shape('M-10,-44 L14,-34 Q18,8 4,44 Q-14,22 -14,-24 Z', '#9aa8c4', 4.5) + line('M-4,-32 L8,-27', '#f4f8ff', 3.5)) +
    trail('M4,46 L40,57', '#fff2a8', 4) + trail('M4,80 L40,70', '#fff2a8', 4) + at(62, 63, 0, 1.05, arrow) + burst(84, 63, 17, '#fff3c4')),
  // Arrows falling on one spot.
  volley: icon(['#c2562c', '#2b0c24'],
    ring(64, 101, 50, 17, '#ffd06a') + at(32, 52, 78, 0.66, arrow) + at(96, 52, 102, 0.66, arrow) + at(64, 62, 90, 0.82, arrow)),
  // Shoot while sliding back.
  retrograde_shot: icon(['#2f8a7a', '#06261f'],
    ground('#05201b') + at(36, 92, 180, 1.0, chevron('#aef7e2')) + trail('M60,100 L112,100', '#aef7e2', 4) +
    at(72, 48, -12, 0.98, arrow) + trail('M10,56 L34,53', '#fff2a8', 3)),
  // Charge: a drawn bow gathering light.
  bow_cross_fire: icon(['#8a7a20', '#1a1405'],
    charge('#fff2a8') + `<circle cx="78" cy="64" r="30" fill="#fff2a8" fill-opacity="0.28"/>` +
    at(66, 64, 0, 0.96, bow) + at(66, 64, 0, 0.82, arrow) + burst(104, 64, 17, '#fff')),
  // Release: a piercing line across the whole frame.
  bow_cross_fire_release: icon(['#e8b62c', '#4a1c04'],
    flat('M4,46 L124,34 L124,94 L4,82 Z', '#fff3b0', 0.85) + flat('M4,56 L124,50 L124,78 L4,72 Z', '#fff') +
    trail('M20,30 L100,18', '#ffe27a', 4) + trail('M20,98 L100,110', '#ffe27a', 4) + at(70, 64, 0, 1.12, arrow), true),
  // A long aim.
  snipe: icon(['#8f2f3c', '#22060e'],
    at(70, 58, 0, 1.08, reticle('#ffe08a', 34)) + at(56, 74, -28, 0.96, arrow) + burst(74, 58, 11, '#fff')),
  // Strikes from the sky.
  satellite_arrow: icon(['#2a3f9a', '#050a24'],
    flat('M70,4 L106,4 L64,108 L46,108 Z', '#bfe0ff', 0.65) + flat('M82,4 L96,4 L60,108 L52,108 Z', '#fff') +
    ring(54, 104, 36, 13, '#8fd8ff') + at(66, 62, 112, 0.96, arrow) +
    burst(30, 34, 10, '#fff', 4, 0.2) + burst(104, 70, 8, '#fff', 4, 0.2)),
  // A straw double that shoots.
  decoy_shot: icon(['#6b4c9a', '#170d2c'],
    ground('#120a22') + line('M42,64 L42,108', INK, 13) + line('M42,64 L42,108', '#8a5a36', 6) +
    shape('M42,24 a14,14 0 1,0 0.1,0 Z', '#e8c46a') + shape('M24,56 L60,56 L54,88 L30,88 Z', '#e8c46a') +
    line('M36,33 l5,5 M41,33 l-5,5 M45,33 l5,5 M50,33 l-5,5', INK, 2.5) + line('M28,66 L56,66', '#a8682c', 5) +
    at(86, 64, -8, 0.68, arrow)),
  // Leap and shoot downward.
  vertical_air: icon(['#3fa6d9', '#0b2458'],
    trail('M30,108 Q2,46 46,20', '#e4fbff', 6) + at(52, 36, -58, 0.62, runner('#e9d94a')) +
    at(66, 82, 66, 0.66, arrow) + at(92, 74, 66, 0.66, arrow)),
  // The plain attack.
  bow_arrow: icon(['#6d7c3a', '#141a08'], trail('M8,100 L50,70', '#e8f5b0', 5) + at(68, 58, -34, 1.12, arrow)),
  // The Arrows sub-weapon: a sidearm arrow through two marks.
  arrow_shot: icon(['#34794f', '#06190f'],
    `<ellipse cx="44" cy="70" rx="11" ry="28" fill="none" stroke="#c9ffd8" stroke-width="5" transform="rotate(-18 44 70)"/>` +
    `<ellipse cx="86" cy="56" rx="11" ry="28" fill="none" stroke="#c9ffd8" stroke-width="5" transform="rotate(-18 86 56)"/>` +
    at(65, 63, -18, 1.14, arrow)),
};
