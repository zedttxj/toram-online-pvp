// Soul skills, shared by Two-Hand Sword and Halberd: blue-white souls on deep violet.
import { at, flat, icon, line, shape, trail } from './kit.mjs';
import { halberd, sword, wisp } from './parts.mjs';

const lasso = trail('M108,62 Q108,104 62,108 Q18,108 18,66 Q20,26 62,20 Q92,20 102,40', '#8ff4ff', 8);
export default {
  soul_hunter_ths: icon(['#4a3aa8', '#0d0828'],
    lasso + at(62, 68, -40, 0.92, sword) + at(101, 46, 22, 0.8, wisp('#bdf8ff')), true),
  soul_hunter_hb: icon(['#2c5f9e', '#0d0828'],
    lasso + at(62, 68, -40, 0.78, halberd) + at(101, 46, 22, 0.8, wisp('#bdf8ff')), true),
  // One great soul and the little ones it feeds on.
  eternal_nightmare: icon(['#7a1f5c', '#0b0416'],
    trail('M22,100 Q6,60 30,28', '#ff6aa8', 4) + trail('M106,100 Q122,60 98,28', '#ff6aa8', 4) +
    at(64, 62, 0, 2.05, wisp('#d59bff')) + at(25, 92, -20, 0.6, wisp('#bdf8ff')) + at(104, 92, 20, 0.6, wisp('#bdf8ff'))),
};
