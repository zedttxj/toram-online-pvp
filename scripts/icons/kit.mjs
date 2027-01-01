// Shapes, effects and the frame shared by every skill icon.
export const INK = '#190d1c';

// Cel-shaded shape: dark outline, flat colour.
export const shape = (d, fill, width = 4) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${width}" stroke-linejoin="round"/>`;
export const flat = (d, fill, opacity = 1) => `<path d="${d}" fill="${fill}" opacity="${opacity}"/>`;
export const line = (d, colour, width, opacity = 1) =>
  `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"/>`;
/** A light trail: soft glow, colour, white core. */
export const trail = (d, colour, width) => line(d, colour, width * 2.1, 0.4) + line(d, colour, width) + line(d, '#fff', width * 0.38);
export const at = (x, y, turn, size, art) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})">${art}</g>`;
export const burst = (x, y, r, fill, points = 8, inner = 0.38) => {
  const p = Array.from({ length: points * 2 }, (_, i) => {
    const a = (Math.PI * i) / points - Math.PI / 2;
    const d = i % 2 ? r * inner : r * (i % 4 ? 0.72 : 1);
    return `${(x + Math.cos(a) * d).toFixed(1)},${(y + Math.sin(a) * d).toFixed(1)}`;
  });
  return `<polygon points="${p.join(' ')}" fill="${fill}"/>`;
};

// ---- Frame shared with the other weapons' icons ----
export const icon = ([light, dark], art, finisher) => `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
<defs><radialGradient id="bg" cx="0.36" cy="0.3" r="0.95"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></radialGradient>
<clipPath id="in"><rect x="6" y="6" width="116" height="116"/></clipPath></defs>
<rect x="3" y="3" width="122" height="122" fill="url(#bg)"/>
<g clip-path="url(#in)">${art}</g>
<rect x="3" y="3" width="122" height="122" fill="none" stroke="${INK}" stroke-width="6"/>
<rect x="4.5" y="4.5" width="119" height="119" fill="none" stroke="#f0bd62" stroke-width="3"/>
${finisher ? '<rect x="11" y="11" width="106" height="106" fill="none" stroke="#ffe9ae" stroke-width="2"/>' : ''}
${line('M3,14 L14,3 M114,3 L125,14 M3,114 L14,125 M125,114 L114,125', '#ffd98a', 4)}
</svg>`;
