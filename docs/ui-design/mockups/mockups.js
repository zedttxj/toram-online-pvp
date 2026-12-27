// ?view=a|b|character|equipment|skills|battle|settings|kit — static design mockups, no game logic.
const D = window.DATA, view = new URLSearchParams(location.search).get('view') || 'a';
const app = document.getElementById('app');
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
document.documentElement.style.setProperty('--accent', hex(D.cls.color));
const ART = new Set(['zantei','zantei_counter','shadowless','triple_thrust','tenryu','kasumisetsu','garyou','divine_slash']);
const ico = (id) => `<span class="ico">${ART.has(id) ? `<img src="../../../public/assets/icons/katana/${id}.png" alt="">` : (D.names[id] || '?').split(' ').map((w) => w[0]).join('').slice(0, 2)}</span>`;
const I = {
  battle: 'M4 20L16 8M14 4h6v6M20 20L8 8M10 4H4v6', character: 'M12 4a4 4 0 1 0 .1 0M4 21c1-6 15-6 16 0',
  equipment: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', skills: 'M12 3l2.6 6 6.4.6-5 4.2 1.6 6.2-5.6-3.4-5.6 3.4L8 13.8 3 9.600l6.4-.6z',
  custom: 'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3', settings: 'M4 7h16M4 17h16M9 4v6M15 14v6', practice: 'M12 3a9 9 0 1 0 .1 0M12 8a4 4 0 1 0 .1 0', back: 'M15 5l-7 7 7 7',
};
const svg = (k) => `<svg viewBox="0 0 24 24"><path d="${I[k]}"/></svg>`;
const btn = (k, text, sub = '', cls = '') => `<div class="btn ${cls}">${k ? svg(k) : ''}<span>${text}${sub ? `<span class="sub">${sub}</span>` : ''}</span></div>`;
const panel = (title, body, cls = '') => `<div class="panel ${cls}"><div class="in">${title ? `<h2>${title}</h2>` : ''}${body}</div></div>`;
const row = (a, b) => `<div class="row"><span>${a}</span><span>${b}</span></div>`;
// Backdrop drawn in code, as the game's arena art is.
const bg = `<svg class="bg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#14122b"/><stop offset=".6" stop-color="#3a2748"/><stop offset="1" stop-color="#7a3c46"/></linearGradient>
<radialGradient id="glow"><stop stop-color="#ffd9a0" stop-opacity=".55"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/></radialGradient></defs>
<rect width="1600" height="900" fill="url(#sky)"/><circle cx="800" cy="330" r="360" fill="url(#glow)"/>
<path d="M0 640L260 430 470 600 700 470 960 640 1220 420 1600 620V900H0z" fill="#241c38"/>
<g fill="#4a1f2b"><path d="M520 250q280 40 560 0l12 40q-292 34-584 0z"/><rect x="560" y="345" width="480" height="24"/><rect x="600" y="280" width="34" height="450"/><rect x="966" y="280" width="34" height="450"/></g>
<rect y="720" width="1600" height="180" fill="#16121f"/><ellipse cx="800" cy="750" rx="330" ry="46" fill="#2d2438" stroke="#d9b56a" stroke-opacity=".5" stroke-width="3"/></svg>`;
const hero = `<div class="hero"><img src="assets/${D.cls.id}.png" alt=""><div class="plate"><b>${D.cls.name}</b><i>${D.sub.name} · ${D.cls.blurb}</i></div></div>`;
const combo = (c) => `<div class="chip">${ico(c.slots[0].skill)}<span>Combo ${c.id}<span class="sub">${c.slots.map((s) => D.names[s.skill].split(' ')[0]).join(' › ')}</span></span><span class="tag on" style="margin-left:auto">ON</span></div>`;

const classGrid = (sel) => `<div class="classes">${D.classes.map((c) => `<div class="card ${c.id === sel ? 'sel' : ''}"><img src="assets/${c.id}.png"><span>${c.name}</span></div>`).join('')}</div>`;
const views = {
  a: () => { app.className = 'a'; app.innerHTML = bg + `<header><span class="title">ARENA FIGHTER</span>${btn('', 'Arena: Shrine ▸')}</header>
    <nav><div class="group">CHARACTER</div>${btn('character', 'Character', 'Class and stats')}${btn('equipment', 'Equipment', 'Weapon and sub-weapon')}${btn('skills', 'Skills', 'Combos and hotbar')}${btn('custom', 'Appearance', 'Looks only')}
    <div class="group">OTHER</div>${btn('practice', 'Practice', 'Training dummy')}${btn('settings', 'Settings', 'Controls, auto attack')}</nav>${hero}
    <aside>${panel('Active combos', D.combos.map(combo).join(''), 'opt')}${panel('Next opponent', row('Class', 'Two-Hand Sword') + row('Sub-weapon', 'No sub-weapon'))}${btn('', 'ENTER BATTLE ▶', '', 'primary')}</aside>`; },
  b: () => { app.className = 'b'; app.innerHTML = bg + `<header><span class="title">ARENA FIGHTER</span>${btn('', 'Arena: Shrine ▸')}</header>${hero}
    <aside>${panel('Fighter', row('HP', D.cls.hp) + row('MP', D.cls.mp) + row('Speed', D.cls.speed) + row('Combos ON', D.combos.length) + '<div class="opt" style="margin-top:10px">' + D.combos.map(combo).join('') + '</div>')}</aside>
    <nav>${btn('character', 'Character')}${btn('equipment', 'Equipment')}${btn('battle', 'BATTLE', '', 'primary')}${btn('skills', 'Skills')}${btn('settings', 'Settings')}</nav>`; },
  character: () => inner('Character', `<div class="l">${panel('Class', classGrid(D.cls.id))}</div>
    <div class="m">${hero}</div><div class="r">${panel(D.cls.name, `<p style="font-size:13px;margin-bottom:6px">${D.cls.blurb}</p>` + row('HP', D.cls.hp) + row('MP', D.cls.mp) + row('Move speed', D.cls.speed) + row('Auto damage', `${D.cls.autoDamage} × ${D.sub.autoDamageMultiplier}`) + row('Auto range', D.cls.autoRange))}${btn('custom', 'Appearance')}${btn('', 'Done ✓', '', 'primary')}</div>`),
  equipment: () => inner('Equipment', `<div class="l"><div class="opt">${panel('Main weapon', `<div class="card">${'<span class="ico">Ka</span>'}<span>${D.cls.name}<small>Set by class</small></span></div>`)}</div>
    ${panel('Sub-weapon', `<div class="subs">${[['Da', 'Daggers', 'Weak autos, dagger skills', 'sel'], ['Kn', 'Knuckles', 'Katana can’t equip', 'off'], ['Ar', 'Arrows', 'Katana can’t equip', 'off'], ['DS', 'Dual Sword', 'Sword only', 'off']].map(([a, n, d, c]) => `<div class="card ${c}"><span class="ico">${a}</span><span>${n}<small>${d}</small></span></div>`).join('')}</div>`)}</div>
    <div class="m">${hero}</div><div class="r">${panel(D.sub.name, `<p style="font-size:13px;margin-bottom:6px">${D.sub.blurb}</p>` + row('Auto damage', '× ' + D.sub.autoDamageMultiplier) + row('Hits per auto', D.sub.autoHits))}${btn('custom', 'Cosmetic wear', 'Opens Appearance')}${btn('', 'Done ✓', '', 'primary')}</div>`),
  skills: () => { const t = D.pool.find((s) => s.id === 'tenryu'); inner('Skills', `<div class="l row3">${btn('', 'Skill list', '', 'sel')}${btn('', 'Combos', `${D.combos.length} of 6`)}${btn('', 'Hotbar', '10 slots')}</div>
    <div class="m">${panel(`${D.cls.name} + ${D.sub.name}`, `<div class="grid skills">${D.pool.map((s) => `<div class="card ${s.id === t.id ? 'sel' : ''}">${ico(s.id)}<span>${s.name}<small>${s.mp} MP</small></span></div>`).join('')}</div>`)}</div>
    <div class="r">${panel(t.name, `<div class="chip">${ico(t.id)}<span class="tag">${t.mp} MP</span><span class="tag">OPENER OK</span></div><p style="font-size:13px;margin-bottom:6px">${t.desc}</p><div class="frames">` + row('Damage', `${t.damage} × ${t.hits}`) + row('Range', t.range) + row('Start-up', t.startup + 'f') + row('Recovery', t.recovery + 'f') + '</div>')}
    <div class="opt">${panel('Hotbar', `<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:4px">${D.bar.map((id) => ico(id)).join('')}</div>`)}</div></div>`); },
  battle: () => inner('Battle', `<div class="l">${panel('Opponent class', classGrid('twohand'))}${panel('Opponent sub-weapon', '<div class="card sel">No sub-weapon</div>')}</div>
    <div class="m"><div class="vs">${hero}<div class="hero"><img src="assets/twohand.png" alt=""><div class="plate"><b>Two-Hand</b><i>AI opponent</i></div></div></div></div>
    <div class="r">${btn('', 'Arena: Shrine ▸')}${btn('practice', 'Practice')}${btn('', 'FIGHT ▶', '', 'primary')}</div>`),
  settings: () => inner('Settings', `<div class="l row3">${btn('', 'Controls', '', 'sel')}${btn('', 'Gameplay')}</div>
    <div class="m">${panel('Hotbar keys', '<div class="grid">' + D.bar.map((id, i) => `<div class="card"><span class="ico">${(i + 1) % 10}</span><span>Slot ${i + 1}<small>Click, then press a key</small></span></div>`).join('') + '</div>')}</div>
    <div class="r">${panel('Gameplay', row('Auto attack', '<span class="tag">OFF</span>') + row('Toggle key', 'G'))}${btn('', 'Restore defaults')}${btn('', 'Done ✓', '', 'primary')}</div>`),
  kit: () => { app.className = 's'; app.innerHTML = `<header><span class="title">SHARED COMPONENTS</span></header>
    <div class="l">${panel('Buttons', [btn('', 'Primary', '', 'primary'), btn('skills', 'Normal'), btn('skills', 'Selected', '', 'sel'), btn('skills', 'Keyboard focus', '', 'focus'), btn('skills', 'Disabled', 'Says why it is off', 'off')].join('<div style="height:7px"></div>'))}</div>
    <div class="m">${panel('Tabs', `<div class="tabs" style="margin:0">${btn('', 'Skill list', '', 'sel')}${btn('', 'Combos')}${btn('', 'Hotbar')}</div>`)}
    ${panel('Item cards', `<div class="grid"><div class="card">${ico('zantei')}<span>Normal<small>18 MP</small></span></div><div class="card sel">${ico('tenryu')}<span>Selected<small>24 MP</small></span></div></div>`)}
    ${panel('Tooltip', `<div style="border:1px solid var(--gold);background:#000c;padding:8px 10px;font-size:13px;max-width:320px"><b class="head">Zantei Settetsu</b><br>${D.pool[0].desc}</div>`)}
    ${panel('Tags', '<span class="tag on">ON</span> <span class="tag">OFF</span> <span class="tag">OPENER OK</span>')}</div>
    <div class="r">${panel('Confirmation dialog', `<p style="margin-bottom:12px;font-size:13px">Delete Combo 2? This cannot be undone.</p><div style="display:flex;gap:8px;justify-content:flex-end">${btn('', 'Keep', '', 'focus')}${btn('', 'Delete')}</div>`)}
    ${panel('Palette', ['#0d0c18', '#17152a', '#252242', '#4b3f86', '#9a5a22', '#d9b56a', '#ffe3a0', '#f3efff', '#bdb8d4', hex(D.cls.color)].map((c) => `<div class="row"><span>${c}</span><span style="width:90px;height:16px;background:${c};border:1px solid #fff5"></span></div>`).join(''))}</div>`; },
};
function inner(name, body) {
  app.className = 's'; app.innerHTML = bg + `<header>${btn('back', 'Back')}<span class="title">${name.toUpperCase()}</span><div class="tabs">${['Character', 'Equipment', 'Skills', 'Settings'].map((t) => btn('', t, '', t === name ? 'sel' : '')).join('')}</div></header>${body}<footer><span>Esc: back</span><span class="opt">Arrows: move · Enter: select</span></footer>`;
}
views[view]();
