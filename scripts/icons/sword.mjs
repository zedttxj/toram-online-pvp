// One-handed Sword: a straight blade with a gold crossguard, on cool blue and violet.
import { at, burst, flat, icon, line, shape, trail } from './kit.mjs';
import { drop, sword } from './parts.mjs';

export default {
  // One clean cut.
  trigger_slash: icon(['#3d86e0', '#0d1c52'],
    trail('M12,44 Q84,26 106,108', '#9fe0ff', 8) + at(58, 68, -36, 1.04, sword)),
  // Two strokes of arcane light crossing.
  arcane_cross: icon(['#6a55d8', '#190f4a'],
    trail('M16,16 L112,112', '#c9a8ff', 9) + trail('M112,16 L16,112', '#8fd8ff', 9) +
    burst(64, 64, 34, '#e9dcff') + burst(64, 64, 17, '#fff') + at(60, 68, -45, 0.62, sword)),
  // The same cross, dripping poison.
  poison_reception: icon(['#3f8f3a', '#1b0d33'],
    trail('M18,18 L108,108', '#a6ff6a', 8) + trail('M110,18 L20,108', '#d59bff', 8) +
    at(58, 56, -45, 0.8, sword) + at(78, 86, 0, 1.25, drop('#8fe84a')) + at(34, 96, 0, 0.6, drop('#8fe84a'))),
};
