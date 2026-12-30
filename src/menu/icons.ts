import { EFFECTS, type IconKind, MARKS, SKILL_ICONS, WEAPONS } from '../data/skillIcons';
import { ICON_FILES } from '../ui/skillIcon';
import { h } from './dom';

const NS = 'http://www.w3.org/2000/svg';
function svg(viewBox: string, markup: string, cls: string): SVGSVGElement {
  const el = document.createElementNS(NS, 'svg');
  el.setAttribute('viewBox', viewBox);
  el.setAttribute('class', cls);
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = markup;
  return el;
}

const NAV = {
  home: 'M4 11l8-7 8 7M6 10v10h12V10M10 20v-5h4v5', combos: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
  character: 'M12 4a4 4 0 1 0 .1 0M4 21c1-6 15-6 16 0', equipment: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z',
  skills: 'M12 3l2.6 6 6.4.6-5 4.2 1.6 6.2-5.6-3.4-5.6 3.4L8 13.8 3 9.6l6.4-.6z', appearance: 'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3',
  settings: 'M4 7h16M4 17h16M9 4v6M15 14v6', practice: 'M12 3a9 9 0 1 0 .1 0M12 8a4 4 0 1 0 .1 0', back: 'M15 5l-7 7 7 7',
};
export const navIcon = (name: keyof typeof NAV): SVGSVGElement => svg('0 0 24 24', `<path d="${NAV[name]}"/>`, 'nav-icon');

/** The same drawing as the battle HUD's code-drawn icons, as SVG. */
const BADGES: Record<IconKind, { fill: string; points: string }> = {
  melee: { fill: '#8e2f3c', points: '-11,-13 11,-13 13,-11 13,11 11,13 -11,13 -13,11 -13,-11' },
  ranged: { fill: '#7a5a14', points: '0,-16 16,0 0,16 -16,0' },
  spell: { fill: '#55308f', points: '-8,-14 8,-14 16,0 8,14 -8,14 -16,0' },
  support: { fill: '#17685f', points: '-6,-14 6,-14 14,-6 14,6 6,14 -6,14 -14,6 -14,-6' },
};
const TONES: Record<string, string> = { s: '#b9c6dc', h: '#ffffff', g: '#e0ac45', w: '#6b4128' };
const GLOW: Record<IconKind, string> = { melee: '#ff7a4d', ranged: '#ffd34d', spell: '#c58bff', support: '#5fffd9' };

function drawn(skill: string): string {
  const icon = SKILL_ICONS[skill];
  if (!icon) return '';
  const [kind, weapon, effect, mark] = icon;
  const stroke = (art: string, width: number, color: string, alpha = 1) => art.split(';').map((line) => {
    const style = `fill="none" stroke="${color}" stroke-width="${width}" stroke-opacity="${alpha}"`;
    if (!line.startsWith('o ')) return `<polyline points="${line}" ${style}/>`;
    const [cx, cy, r] = line.slice(2).split(' ');
    return `<circle cx="${cx}" cy="${cy}" r="${r}" ${style}/>`;
  }).join('');
  const shapes = WEAPONS[weapon].split(';').map((shape) => {
    const [tone, ...points] = shape.split(' ');
    return `<polygon points="${points.join(' ')}" fill="${TONES[tone]}" ${tone === 'h' ? '' : 'stroke="#14121c"'}/>`;
  }).join('');
  const badge = BADGES[kind];
  return `<polygon points="${badge.points}" fill="${badge.fill}" stroke="#ffe3a0"/><circle r="10" fill="${GLOW[kind]}" opacity=".22"/>`
    + stroke(EFFECTS[effect], 5, GLOW[kind], 0.35) + stroke(EFFECTS[effect], 2.4, GLOW[kind]) + stroke(EFFECTS[effect], 0.9, '#ffffff', 0.9)
    + shapes + (mark ? stroke(MARKS[mark], 2.2, '#8ff0ff') : '');
}

/** The skill's image, or the code-drawn icon if it has none or the file fails to load. */
export function skillIcon(skill: string): HTMLElement {
  const box = h('span', { class: 'ico' });
  const fallback = () => box.replaceChildren(svg('-16 -16 32 32', drawn(skill), ''));
  if (ICON_FILES[skill]) box.append(h('img', { src: ICON_FILES[skill], alt: '', error: fallback }));
  else fallback();
  return box;
}
