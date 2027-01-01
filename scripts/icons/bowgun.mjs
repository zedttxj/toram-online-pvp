// Bowgun: the crossbow and short teal-fletched bolts, on teal and gunmetal.
import { INK, at, burst, flat, icon, line, shape, trail } from './kit.mjs';
import { bolt, chevron, crossbow, dagger, ground, ring, shield } from './parts.mjs';

const pips = (n, colour) => Array.from({ length: n }, (_, i) =>
  shape(`M${22 + i * 22},92 l9,11 -9,11 -9,-11 Z`, colour, 3.5)).join('');
export default {
  // Arrow hunt: one heavy bolt through armor.
  hunt_arrow: icon(['#1f9a8a', '#052a2c'],
    at(86, 62, 0, 1, shape('M-12,-40 L18,-30 Q20,8 4,40 Q-14,18 -14,-20 Z', '#9aa8c4', 4.5) + line('M2,-20 L-6,-2 L6,8 L-2,26', INK, 3.5)) +
    trail('M4,40 L40,54', '#b8fff0', 4) + trail('M4,86 L40,72', '#b8fff0', 4) + at(60, 63, 0, 1.35, bolt) + burst(92, 63, 18, '#ffe9b0')),
  // Dagger hunt: cut, then fire point-blank.
  hunt_dagger: icon(['#7a3f8c', '#190a22'],
    trail('M16,28 Q84,22 104,88', '#e3b0ff', 7) + at(50, 52, 32, 0.88, dagger) + at(66, 90, -8, 0.82, bolt) + burst(104, 84, 14, '#fff')),
  // Shield hunt: three bolts from cover.
  hunt_shield: icon(['#2c6e9e', '#08192e'],
    [34, 64, 94].map((y) => at(88, y, 0, 0.66, bolt)).join('') + at(40, 66, 0, 1.08, shield)),
  // Charge three bolts.
  cross_fire: icon(['#24707a', '#061a22'],
    at(62, 52, 0, 0.92, crossbow) + pips(3, '#7ffff0') + burst(108, 34, 11, '#fff', 4, 0.22)),
  cross_fire_release: icon(['#2fd0b8', '#06343a'],
    [[34, -14], [64, 0], [94, 14]].map(([y, turn]) => trail(`M8,64 L56,${y}`, '#d9fff6', 4) + at(84, y, turn, 0.82, bolt)).join('') +
    burst(20, 64, 24, '#fff3c4') + burst(20, 64, 12, '#fff'), true),
  // Charge one big shot.
  bg_piercing: icon(['#4a5a86', '#0c1024'],
    `<circle cx="96" cy="56" r="28" fill="#8fd8ff" fill-opacity="0.35"/>` + at(56, 62, -8, 0.96, crossbow) +
    at(94, 53, -8, 0.72, bolt) + burst(106, 50, 18, '#bfefff') + burst(106, 50, 8, '#fff') + pips(2, '#8fd8ff')),
  bg_piercing_release: icon(['#3f7de0', '#08123c'],
    flat('M4,50 L124,30 L124,98 L4,78 Z', '#9fe4ff', 0.75) + flat('M4,58 L124,50 L124,78 L4,70 Z', '#fff') +
    trail('M16,28 L86,14', '#9fe4ff', 4) + trail('M16,100 L86,114', '#9fe4ff', 4) + at(68, 64, 0, 1.55, bolt), true),
  // Two crossbows overheating.
  twin_storm: icon(['#d0582c', '#2c0a10'],
    trail('M16,64 Q18,16 70,14', '#ffd27a', 5) + trail('M112,64 Q110,112 58,114', '#ffd27a', 5) +
    at(70, 40, -18, 0.72, crossbow) + at(58, 88, -18, 0.72, crossbow)),
  // Add one charge.
  quick_loader: icon(['#1d8f6e', '#062418'],
    at(48, 68, -90, 1.15, bolt) + shape('M84,44 L100,44 L100,58 L114,58 L114,74 L100,74 L100,88 L84,88 L84,74 L70,74 L70,58 L84,58 Z', '#ffe08a') +
    trail('M20,104 Q48,118 76,104', '#aef7e2', 4)),
  // A lobbed bolt that leaves a bomb.
  parabola_cannon: icon(['#6b5bb0', '#140e30'],
    ground('#100b24') + trail('M14,90 Q52,-6 94,74', '#c9b8ff', 5) + ring(96, 104, 26, 9, '#ff9a5a') +
    `<circle cx="96" cy="88" r="19" fill="#2b2b45" stroke="${INK}" stroke-width="4"/>` + line('M96,69 Q102,58 112,60', '#d7b071', 5) +
    burst(113, 58, 11, '#ffd27a', 6) + line('M87,82 Q90,75 98,75', '#f4f8ff', 3.5) + at(28, 72, -58, 0.56, bolt)),
  // One great blast.
  vanquisher: icon(['#e8862c', '#480d0d'],
    burst(84, 62, 62, '#ffdf7e', 11, 0.5) + burst(84, 62, 40, '#fff', 11, 0.5) + at(46, 68, -6, 1.02, crossbow), true),
  // A surge of strength.
  kairiki_ranshin: icon(['#c0303c', '#250510'],
    flat('M20,124 Q8,80 30,66 Q28,88 42,84 Q30,46 62,8 Q60,40 78,48 Q84,32 94,30 Q88,56 100,70 Q112,60 112,48 Q130,88 106,124 Z', '#ffb02e') +
    [44, 78].map((y) => shape(`M64,${y - 12} L98,${y + 14} L98,${y + 34} L64,${y + 10} L30,${y + 34} L30,${y + 14} Z`, '#fff0bd')).join('')),
  // Throw the shield.
  shield_cannon: icon(['#1f8fb0', '#06243a'],
    trail('M6,36 L54,46', '#bff6ff', 5) + trail('M4,66 L40,66', '#bff6ff', 6) + trail('M6,98 L54,88', '#bff6ff', 5) +
    at(74, 64, 14, 1.12, shield) + burst(108, 36, 13, '#ffe27a')),
};
