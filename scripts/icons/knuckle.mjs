// Draws the Knuckles skill icons: node scripts/icons/knuckle.mjs  (needs rsvg-convert)
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const OUT = new URL('../../public/assets/icons/knuckle/', import.meta.url).pathname;
const INK = '#190d1c';

// Cel-shaded shape: dark outline, flat colour.
const shape = (d, fill, width = 4) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${width}" stroke-linejoin="round"/>`;
const flat = (d, fill, opacity = 1) => `<path d="${d}" fill="${fill}" opacity="${opacity}"/>`;
const line = (d, colour, width, opacity = 1) =>
  `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"/>`;
/** A light trail: soft glow, colour, white core. */
const trail = (d, colour, width) => line(d, colour, width * 2.1, 0.4) + line(d, colour, width) + line(d, '#fff', width * 0.38);
const at = (x, y, turn, size, art) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})">${art}</g>`;
const burst = (x, y, r, fill, points = 8, inner = 0.38) => {
  const p = Array.from({ length: points * 2 }, (_, i) => {
    const a = (Math.PI * i) / points - Math.PI / 2;
    const d = i % 2 ? r * inner : r * (i % 4 ? 0.72 : 1);
    return `${(x + Math.cos(a) * d).toFixed(1)},${(y + Math.sin(a) * d).toFixed(1)}`;
  });
  return `<polygon points="${p.join(' ')}" fill="${fill}"/>`;
};

// ---- The Knuckles motif: a cloth-wrapped fist, foot or palm. ----
const SKIN = '#ffc992', SKIN_DARK = '#d9875c', SKIN_LIGHT = '#ffe6c4';
const WRAP = '#f4ead7', WRAP_DARK = '#b9a58c', BAND = '#e8622c';

/** Side view, punching to the right. About 74 wide, centred on the hand. */
const fist = shape('M-48,-13 L-14,-16 L-14,16 L-48,13 Z', WRAP) +
  flat('M-46,3 L-16,7 L-16,14 L-46,11 Z', WRAP_DARK) +
  line('M-40,-13 L-33,13 M-28,-14 L-21,14', WRAP_DARK, 3) +
  shape('M-19,-19 L-9,-19 L-9,19 L-19,19 Z', BAND) +
  shape('M-10,-20 Q-4,-25 8,-24 L20,-23 Q29,-22 29,-15 Q29,-11 26,-10 Q31,-8 31,-3 Q31,2 26,2 Q31,4 30,9 Q29,13 25,14 Q28,16 27,20 Q25,25 15,24 L0,23 Q-10,21 -10,13 Z', SKIN) +
  flat('M-8,11 Q4,20 26,18 Q25,23 15,22 L0,21 Q-8,19 -8,11 Z', SKIN_DARK) +
  line('M9,-11 L26,-10 M10,1 L26,2 M11,13 L24,14', INK, 2.6) +
  line('M-2,-19 Q8,-21 22,-19', SKIN_LIGHT, 3.5) +
  shape('M-10,3 Q-2,-6 11,-2 Q20,2 17,8 Q14,12 4,10 Q-4,10 -6,15 L-10,13 Z', SKIN, 3);

/** Seen head-on, coming at the viewer. About 76 wide. */
const fistFront = shape('M-30,4 L30,4 L24,36 Q0,44 -24,36 Z', SKIN_DARK) +
  [[-37, -26, 19], [-18, -32, 19], [1, -32, 19], [20, -25, 17]].map(([x, y, w]) =>
    shape(`M${x},${y + 9} Q${x},${y} ${x + w / 2},${y} Q${x + w},${y} ${x + w},${y + 9} L${x + w},6 Q${x + w},13 ${x + w / 2},13 Q${x},13 ${x},6 Z`, SKIN) +
    flat(`M${x + 2},2 L${x + w - 2},2 Q${x + w - 3},11 ${x + w / 2},11 Q${x + 3},11 ${x + 2},2 Z`, SKIN_DARK) +
    line(`M${x + 4},${y + 7} Q${x + w / 2},${y + 2} ${x + w - 5},${y + 6}`, SKIN_LIGHT, 3.5)).join('') +
  shape('M-36,8 Q-28,0 -14,6 L16,9 Q27,12 24,20 Q21,27 8,25 L-18,23 Q-34,22 -36,8 Z', SKIN) +
  line('M-28,9 Q-20,6 -12,10', SKIN_LIGHT, 3) +
  shape('M-24,32 Q0,40 24,32 L22,46 Q0,54 -22,46 Z', WRAP) + line('M-22,39 Q0,47 22,39', WRAP_DARK, 3);

/** A wrapped foot, sole to the right. */
const foot = shape('M-46,-11 L-10,-13 L-10,13 L-46,11 Z', '#5a3a6e') +
  shape('M-17,-15 L-6,-16 L-6,16 L-17,15 Z', BAND) +
  shape('M-7,-15 L6,-14 Q12,-16 14,-23 Q17,-31 27,-28 Q33,-25 32,-15 L29,16 Q27,25 18,24 L-7,15 Z', WRAP) +
  flat('M-5,7 L27,17 Q25,23 18,22 L-5,13 Z', WRAP_DARK) +
  line('M0,-13 L-1,13 M10,-15 L7,17', WRAP_DARK, 3) +
  shape('M25,-28 Q35,-25 33,-14 L30,16 Q29,22 24,23 L26,-12 Z', '#6b3b2a', 3);

/** Open palm, fingers up. */
const palm = [[-20, -30, -12], [-8, -36, -4], [5, -36, 4], [18, -29, 12]].map(([x, y, turn]) =>
  at(x + 3, y + 30, turn, 1, shape(`M-5.5,-4 L-5.5,-26 Q-5.5,-33 0,-33 Q5.5,-33 5.5,-26 L5.5,-4 Z`, SKIN, 3.5) + line('M-2,-28 L-2,-12', SKIN_LIGHT, 2.5))).join('') +
  shape('M-19,-4 Q0,-12 22,-4 Q26,12 15,24 Q4,30 -10,25 Q-22,16 -19,-4 Z', SKIN) +
  shape('M-17,4 Q-30,-4 -32,-16 Q-30,-22 -24,-18 Q-18,-8 -9,-2 Z', SKIN, 3.5) +
  flat('M-12,19 Q4,28 18,16 Q14,25 4,26 Q-5,26 -12,19 Z', SKIN_DARK) +
  line('M-8,6 Q4,0 16,6', SKIN_DARK, 2.5) +
  shape('M-11,24 Q3,31 17,22 L20,34 Q4,42 -12,36 Z', WRAP);

// ---- Frame shared with the other weapons' icons ----
const icon = ([light, dark], art, finisher) => `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
<defs><radialGradient id="bg" cx="0.36" cy="0.3" r="0.95"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></radialGradient>
<clipPath id="in"><rect x="6" y="6" width="116" height="116"/></clipPath></defs>
<rect x="3" y="3" width="122" height="122" fill="url(#bg)"/>
<g clip-path="url(#in)">${art}</g>
<rect x="3" y="3" width="122" height="122" fill="none" stroke="${INK}" stroke-width="6"/>
<rect x="4.5" y="4.5" width="119" height="119" fill="none" stroke="#f0bd62" stroke-width="3"/>
${finisher ? '<rect x="11" y="11" width="106" height="106" fill="none" stroke="#ffe9ae" stroke-width="2"/>' : ''}
${line('M3,14 L14,3 M114,3 L125,14 M3,114 L14,125 M125,114 L114,125', '#ffd98a', 4)}
</svg>`;

/*
 * One silhouette per skill. The battle HUD covers the top corners with the key
 * and combo badges and the bottom right with the MP cost, so nothing that names
 * the skill sits there.
 */
const ICONS = {
  // Low and flat: a foot-first slide along the floor.
  slide: icon(['#2f8fa3', '#0d2a45'],
    trail('M6,58 L50,62', '#8ff0ff', 4) + trail('M4,76 L38,77', '#8ff0ff', 5) +
    flat('M4,98 Q64,88 124,96 L124,124 L4,124 Z', '#0b1c30') +
    at(65, 76, 8, 1.18, foot) +
    trail('M14,103 Q60,95 112,101', '#e9fbff', 4) +
    line('M92,111 l14,-5 M74,114 l10,-7', '#bfeeff', 3)),
  // Many fists, one after another.
  rush: icon(['#e2552f', '#4c0f1c'],
    at(52, 32, -10, 0.62, `<g opacity="0.55">${fist}</g>`) + at(46, 101, 8, 0.66, `<g opacity="0.7">${fist}</g>`) +
    trail('M8,49 L48,51', '#ffd27a', 3.5) + trail('M6,82 L40,80', '#ffd27a', 3.5) +
    at(76, 66, -3, 1.08, fist) +
    burst(108, 63, 17, '#ffd97a') + burst(108, 63, 9, '#fff') +
    burst(94, 30, 9, '#ffe9b0', 4, 0.25) + burst(84, 103, 10, '#ffe9b0', 4, 0.25)),
  // Three arcs, one foot at the end of the last.
  triple_kick: icon(['#8b46b8', '#241047'],
    trail('M20,44 Q64,8 106,42', '#d9a6ff', 4) + trail('M14,70 Q60,30 110,62', '#e7b8ff', 5.5) +
    trail('M14,104 Q34,58 88,66', '#ff9ad5', 7.5) +
    at(92, 36, 52, 0.46, `<g opacity="0.6">${foot}</g>`) + at(96, 66, 40, 0.54, `<g opacity="0.8">${foot}</g>`) +
    at(72, 86, 22, 0.98, foot)),
  // A straight punch through a shell.
  shell_break: icon(['#b52b3c', '#32091a'],
    at(88, 62, 0, 1, shape('M-16,-48 L22,-36 Q28,6 4,48 Q-22,26 -26,-18 Z', '#9aa8c4', 5) +
      flat('M-10,-38 L14,-30 Q16,-6 8,8 L-16,-16 Z', '#dbe4f4') +
      line('M-6,-2 L-20,-16 L-19,-30 M-4,2 L12,-10 L13,-28 M-2,6 L14,20 L8,34 M-6,4 L-16,22', INK, 4)) +
    burst(82, 63, 25, '#ffb347') + burst(82, 63, 13, '#fff3c4') +
    at(46, 66, -4, 0.98, fist) +
    shape('M104,30 l14,-8 -5,16 Z', '#dbe4f4', 3) + shape('M106,92 l15,6 -15,8 Z', '#dbe4f4', 3) + shape('M84,16 l10,-4 -2,13 Z', '#dbe4f4', 3)),
  // Palm thrust, rings of force going out.
  sonic_wave: icon(['#2b6fd6', '#0a1650'],
    trail('M68,38 Q86,64 68,92', '#8fdcff', 4.5) + trail('M84,26 Q110,64 84,104', '#8fdcff', 6) +
    trail('M100,14 Q134,64 100,116', '#cdf1ff', 7) +
    at(40, 68, 14, 1.06, palm)),
  // Straight up: an eruption with a kicking foot on top.
  geyser_kick: icon(['#3fb7d9', '#0c2b62'],
    flat('M36,124 Q50,88 46,58 Q56,66 58,46 Q68,58 72,36 Q76,62 86,52 Q80,90 96,124 Z', '#aef0ff') +
    flat('M52,124 Q60,92 58,74 Q66,80 68,60 Q74,80 78,76 Q72,100 82,124 Z', '#fff') +
    flat('M4,108 Q64,96 124,108 L124,124 L4,124 Z', '#0d2248') +
    line('M28,112 L44,100 L56,112 L70,101 L84,113 L100,102', '#8fe6ff', 4) +
    trail('M28,88 Q12,40 52,22', '#dffaff', 5.5) +
    at(70, 40, -72, 0.95, foot) +
    burst(28, 62, 7, '#fff', 4, 0.25) + burst(104, 78, 8, '#fff', 4, 0.25)),
  // The biggest thing in the set: a fist that fills the frame.
  goliath_punch: icon(['#ffb02e', '#5a1606'],
    burst(64, 58, 72, '#ffdf7e', 12, 0.55) + burst(64, 58, 50, '#fff0bd', 12, 0.55) +
    flat('M4,104 Q64,92 124,104 L124,124 L4,124 Z', '#3a0f08') +
    at(64, 62, -8, 1.2, fistFront) +
    line('M12,108 L32,100 L42,116 M116,108 L96,101 L88,117', '#ffb347', 4.5), true),
  // A closed shell around a guard.
  energy_control: icon(['#1f9b78', '#06292f'],
    `<polygon points="64,11 110,37 110,91 64,117 18,91 18,37" fill="#5fffd0" opacity="0.2" stroke="#c9ffe9" stroke-width="5" stroke-linejoin="round"/>` +
    line('M64,11 L110,37 L110,91', '#fff', 3) +
    trail('M31,86 Q22,62 33,42', '#7dffd6', 4) + trail('M97,42 Q108,66 95,88', '#7dffd6', 4) +
    // Forearms crossed in a guard.
    `<g transform="translate(128 0) scale(-1 1)">${at(66, 66, -48, 0.9, fist)}</g>` + at(66, 66, -48, 0.9, fist)),
};

mkdirSync(OUT, { recursive: true });
for (const [id, svg] of Object.entries(ICONS)) {
  execFileSync('rsvg-convert', ['-o', `${OUT}${id}.png`], { input: svg });
}
console.log(Object.keys(ICONS).length, 'icons written to', OUT);
