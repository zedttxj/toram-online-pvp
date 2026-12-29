import { defenseStats } from '../../data/defense';
import { activeCombo, changeKit, hasPoisonSynergy } from '../../core/loadout';
import { lookFor, saveLook, session } from '../../core/session';
import { CLASSES } from '../../data/classes';
import { SKILLS } from '../../data/skills';
import { SUBS } from '../../data/subweapons';
import { THEMES, THEME_IDS } from '../../textures/backdrops';
import type { Menu, View } from '../context';
import { actor, button, h, panel, row } from '../dom';
import { navIcon, skillIcon } from '../icons';
import { classGrid, subList } from './common';

export const playerStage = (): HTMLElement => {
  const { cls, sub } = session.player;
  return h('div', { class: 'hero' },
    actor({ cls, sub, look: lookFor(0, cls), anim: 'idle' }),
    h('div', { class: 'plate' }, h('b', {}, CLASSES[cls].name),
      h('i', {}, sub === 'none' ? CLASSES[cls].blurb : `${SUBS[sub].name} · ${CLASSES[cls].blurb}`)));
};

export function arenaButton(m: Menu): HTMLElement {
  return button(`Arena: ${THEMES[session.theme].name} ▸`, {
    key: 'arena',
    onClick: () => {
      session.theme = THEME_IDS[(THEME_IDS.indexOf(session.theme) + 1) % THEME_IDS.length];
      m.redraw();
    },
  });
}

export function hub(m: Menu): View {
  const { player, opponent } = session;
  const nav = (screen: 'character' | 'equipment' | 'skills' | 'appearance' | 'settings', name: string, sub: string) =>
    button(name, { key: `nav-${screen}`, icon: navIcon(screen), sub, onClick: () => m.go(screen) });
  const active = player.combos.filter((c) => activeCombo(player, c.slots[0].skill)?.id === c.id);
  return {
    title: 'ARENA FIGHTER',
    layout: 'hub',
    body: [
      h('header', {}, h('h1', {}, 'ARENA FIGHTER'), arenaButton(m)),
      h('nav', {},
        h('div', { class: 'group' }, 'CHARACTER'),
        nav('character', 'Character', 'Class and stats'),
        nav('equipment', 'Equipment', 'Weapon and sub-weapon'),
        nav('skills', 'Skills', 'Combos and hotbar'),
        nav('appearance', 'Appearance', 'Looks only'),
        h('div', { class: 'group' }, 'OTHER'),
        button('Practice', { key: 'practice', icon: navIcon('practice'), sub: 'Training dummy (P)', onClick: () => m.fight('Practice') }),
        nav('settings', 'Settings', 'Controls, auto attack')),
      playerStage(),
      h('aside', {},
        h('div', { class: 'opt' }, panel('Active combos',
          active.length ? active.map((c) => h('div', { class: 'chip' }, skillIcon(c.slots[0].skill),
            h('span', {}, `Combo ${c.id}`, h('span', { class: 'sub' }, c.slots.map((s) => SKILLS[s.skill].name).join(' › '))),
            h('span', { class: 'tag on' }, 'ON'))) : h('p', { class: 'note' }, 'No combo is on.'))),
        button('NEXT OPPONENT', {
          key: 'opponent', cls: 'card', onClick: () => m.go('battle'),
          sub: `${CLASSES[opponent.cls].name} · ${SUBS[opponent.sub].name} · change`,
        }),
        button('ENTER BATTLE ▶', { key: 'fight', primary: true, onClick: () => m.fight('Battle') })),
    ],
  };
}

const done = (m: Menu) => button('Done ✓', { key: 'done', primary: true, onClick: () => m.back() });

export function character(m: Menu): View {
  const { player } = session;
  const cls = CLASSES[player.cls];
  const sub = SUBS[player.sub];
  return {
    title: 'CHARACTER',
    layout: 'three',
    body: [
      h('div', { class: 'l' }, classGrid('Class', 0, player, (id) => {
        session.player = changeKit(session.player, { cls: id });
        m.redraw();
      })),
      h('div', { class: 'm' }, playerStage()),
      h('div', { class: 'r', 'data-scroll': 'r' },
        panel(cls.name, h('p', {}, cls.blurb), row('HP', cls.hp), row('MP', cls.mp), row('Move speed', cls.speed),
          row('Auto damage', sub.autoDamageMultiplier === 1 ? cls.autoDamage : `${cls.autoDamage} × ${sub.autoDamageMultiplier}`),
          row('Auto range', cls.autoRange),
          cls.autoGuard ? row('Auto-guard', `${Math.round(cls.autoGuard.chance * 100)}%`) : null,
          cls.guard ? row('Block', `${Math.round(cls.guard.reduction * 100)}%`) : null,
          row('Dodge charges', defenseStats(cls, sub, player.equipment).evasionCharges)),
        button('Appearance', { key: 'to-appearance', icon: navIcon('appearance'), onClick: () => m.go('appearance') }),
        done(m)),
    ],
  };
}

export function equipment(m: Menu): View {
  const { player } = session;
  const sub = SUBS[player.sub];
  return {
    title: 'EQUIPMENT',
    layout: 'three',
    body: [
      h('div', { class: 'l', 'data-scroll': 'l' },
        h('div', { class: 'opt' }, panel('Main weapon', h('p', {}, CLASSES[player.cls].name), h('p', { class: 'note' }, 'Set by class.'))),
        panel('Sub-weapon', subList(0, player, (id) => {
          session.player = changeKit(session.player, { sub: id });
          m.redraw();
        }))),
      h('div', { class: 'm' }, playerStage()),
      h('div', { class: 'r', 'data-scroll': 'r' },
        panel(sub.name, h('p', {}, sub.blurb),
          row('Auto damage', `× ${sub.autoDamageMultiplier}`), row('Hits per auto', sub.autoHits),
          hasPoisonSynergy(player.cls, player.sub) ? h('p', { class: 'note' }, 'Poison Death Reception replaces Arcane Cross.') : null),
        button('Cosmetic wear', { key: 'to-appearance', icon: navIcon('appearance'), sub: 'Opens Appearance', onClick: () => m.go('appearance') }),
        done(m)),
    ],
  };
}

export function battle(m: Menu): View {
  const { opponent } = session;
  const change = (patch: Parameters<typeof changeKit>[1]) => {
    session.opponent = changeKit(session.opponent, patch);
    m.redraw();
  };
  return {
    title: 'BATTLE',
    layout: 'three battle',
    body: [
      h('div', { class: 'l', 'data-scroll': 'l' },
        classGrid('AI opponent', 1, opponent, (cls) => change({ cls })),
        panel('Opponent sub-weapon', subList(1, opponent, (sub) => change({ sub })))),
      h('div', { class: 'm' }, h('div', { class: 'vs' }, playerStage(),
        h('div', { class: 'hero' },
          actor({ cls: opponent.cls, sub: opponent.sub, look: lookFor(1, opponent.cls), anim: 'idle', flip: true }),
          h('div', { class: 'plate' }, h('b', {}, CLASSES[opponent.cls].name), h('i', {}, 'AI opponent'))))),
      h('div', { class: 'r' },
        arenaButton(m),
        button('Practice', { key: 'practice', icon: navIcon('practice'), onClick: () => m.fight('Practice') }),
        button('FIGHT ▶', { key: 'fight', primary: true, onClick: () => m.fight('Battle') })),
    ],
  };
}

export function result(m: Menu, ready: boolean): View {
  const r = session.last!;
  const sides = [session.player, session.opponent];
  const title = r.winner === 0 ? 'VICTORY' : r.winner === 1 ? 'GAME OVER' : 'DRAW';
  const stats: [string, number, number][] = [
    ['Damage', Math.round(r.damage[0]), Math.round(r.damage[1])],
    ['Deflects', r.deflects[0], r.deflects[1]],
    ['Wins', session.wins[0], session.wins[1]],
  ];
  return {
    title,
    layout: `result${r.winner === 1 ? ' lost' : ''}`,
    body: [
      h('h1', {}, title),
      h('div', { class: 'vs' }, sides.map((side, i) => h('div', { class: 'hero' },
        actor({
          cls: side.cls, sub: side.sub, look: lookFor(i, side.cls), anim: 'still', flip: i === 1,
          dim: r.winner !== 'draw' && r.winner !== i,
        }),
        h('div', { class: 'plate' }, h('b', {}, i === 0 ? 'You' : 'AI'), h('i', {}, CLASSES[side.cls].name))))),
      panel(null, h('table', {}, stats.map(([name, you, ai]) =>
        h('tr', {}, h('td', {}, you), h('th', {}, name), h('td', {}, ai))))),
      h('div', { class: 'actions' },
        button('REMATCH (Enter / R)', { key: 'fight', primary: true, disabled: !ready, onClick: () => m.fight('Battle') }),
        button('Change Loadout (M)', { key: 'menu', disabled: !ready, onClick: () => m.go('hub') })),
    ],
  };
}

/** Leaving Appearance saves the draft only when asked to. */
export function finishAppearance(m: Menu, keep: boolean): void {
  if (keep) saveLook(m.ui.draft);
  m.back();
}
