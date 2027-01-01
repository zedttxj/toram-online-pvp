// Halberd: the axe-and-spike head with a green tassel, on forest green.
import { INK, at, burst, flat, icon, line, shape, trail } from './kit.mjs';
import { chevron, dagger, ground, halberd, ring } from './parts.mjs';

export default {
  // A wide sweep.
  crescent: icon(['#2f9e68', '#082c22'],
    flat('M10,34 Q96,4 118,68 Q120,104 92,118 Q106,66 70,44 Q44,32 10,34 Z', '#9dffc9') +
    trail('M14,36 Q92,14 110,82', '#e2fff0', 3.5) + at(58, 76, -28, 0.9, halberd)),
  // A very long thrust: the head leaves the frame.
  lance: icon(['#1f7f8f', '#071e33'],
    trail('M4,104 L60,70', '#7ff7e0', 7) + trail('M30,116 L74,89', '#7ff7e0', 4) + trail('M4,76 L40,54', '#7ff7e0', 4) +
    at(62, 66, -32, 1.12, halberd) + burst(108, 34, 14, '#fff', 4, 0.2)),
  // Charged rage, then a dash trailing fire.
  draconic_charge: icon(['#e06a28', '#43100c'],
    flat('M4,104 Q20,80 14,62 Q36,70 34,48 Q52,62 60,36 Q68,54 90,40 Q84,62 104,64 Q84,76 90,92 Q66,84 62,104 Q42,94 4,116 Z', '#ffb02e') +
    flat('M10,108 Q34,90 36,72 Q50,82 62,62 Q66,74 82,66 Q70,82 74,88 Q52,88 46,100 Q32,98 10,108 Z', '#fff0bd') +
    trail('M20,30 L66,26', '#ffe08a', 4) + trail('M64,108 L112,96', '#ffe08a', 4) + at(70, 62, -18, 1.08, halberd), true),
  // Leap and strike down.
  dragon_tooth: icon(['#3c6fd0', '#0b1440'],
    ground('#0a1230') + burst(72, 103, 30, '#ffe27a', 7) + burst(72, 103, 14, '#fff', 7) +
    trail('M16,70 Q18,12 66,20', '#bfe0ff', 6) + at(68, 56, 80, 0.92, halberd)),
  // Three quick thrusts.
  strike_stab: icon(['#a8912a', '#2c2306'],
    [30, 64, 98].map((y, i) => trail(`M6,${y} L48,${y}`, '#fff2a8', 4) +
      at(74 + (i === 1 ? 10 : 0), y, 0, 0.66, shape('M-40,-6 L14,-6 L14,6 L-40,6 Z', '#8a5a36', 3.5) +
        shape('M10,-20 L24,-18 L56,0 L24,18 L10,20 Z', '#c8d4ea') + flat('M12,2 L52,1 L24,15 L12,16 Z', '#7b89ab'))).join('')),
  // The wound repeats: a thrust under clock hands.
  chronos_drive: icon(['#2b9aa8', '#141046'],
    `<circle cx="66" cy="60" r="47" fill="#f4f1ff" stroke="${INK}" stroke-width="9"/>` +
    `<circle cx="66" cy="60" r="47" fill="none" stroke="#f0b64a" stroke-width="4.5"/>` +
    line('M66,20 L66,29 M66,91 L66,100 M26,60 L35,60 M97,60 L106,60 M86,26 L82,33 M100,40 L93,44', '#141046', 5) +
    line('M66,60 L66,34 M66,60 L86,68', '#2b4aa8', 7) + at(52, 82, -34, 0.9, halberd)),
  // Spears falling on a marked circle.
  infinite_dimension: icon(['#5b3fb8', '#120a30'],
    ring(64, 100, 52, 18, '#c9a8ff') + [[30, 54, 0.52], [98, 54, 0.52], [64, 56, 0.82]].map(([x, y, s]) =>
      at(x, y, 90, s, halberd)).join(''), true),
  // A dagger from behind a shadow.
  assassin_stab: icon(['#5a2b6e', '#12071c'],
    flat('M84,30 a15,15 0 1,0 0.1,0 M66,120 Q64,66 84,62 Q112,66 112,120 Z', '#05020a', 0.85) +
    trail('M8,102 Q30,74 56,68', '#d59bff', 6) + at(52, 66, -10, 1.02, dagger) + burst(92, 58, 15, '#ff5a6a', 4, 0.24)),
  // Hop back.
  backstep: icon(['#2e7d8c', '#08202e'],
    ground('#07161f') + trail('M108,98 Q84,22 34,46', '#9ff0ff', 7) + at(33, 58, 118, 1.05, chevron('#e6fbff')) +
    at(82, 92, -12, 0.74, dagger)),
};
