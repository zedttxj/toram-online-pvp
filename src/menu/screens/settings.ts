import { CONTROL_NAMES, type Control, DEFAULT_KEYS, FIXED_BINDINGS, type KeyTarget, keyLabel } from '../../core/keybindings';
import { hotbar, HOTBAR_SIZE } from '../../core/loadout';
import { motionCalm, saveAura, saveAutoAttack, saveKeys, saveMotionCalm, session } from '../../core/session';
import { AURA_LEVELS } from '../../data/auras';
import { SKILLS } from '../../data/skills';
import type { Menu, View } from '../context';
import { button, h, panel, row } from '../dom';
import { playerStage } from './main';

export const targetName = (target: KeyTarget): string =>
  target === 'toggleAuto' ? 'Toggle Auto Attack' : `Slot ${target + 1}`;

export function settings(m: Menu): View {
  const skillsOnBar = hotbar(session.player);
  const listen = (target: KeyTarget) => {
    m.ui.waiting = target;
    m.ui.message = `Press a key for ${targetName(target)}, or Esc to cancel.`;
    m.redraw();
  };
  const keyButton = (target: KeyTarget, code: string, sub: string) =>
    button(m.ui.waiting === target ? 'press a key…' : keyLabel(code), {
      key: `key-${target}`, cls: 'card', sub, selected: m.ui.waiting === target, onClick: () => listen(target),
    });
  // Fixed controls, with every key that drives each one.
  const fixed = new Map<Control, Set<string>>();
  for (const [code, control] of Object.entries(FIXED_BINDINGS)) {
    fixed.set(control, (fixed.get(control) ?? new Set<string>()).add(keyLabel(code)));
  }
  return {
    title: 'Settings',
    layout: 'three settings',
    body: [
      h('div', { class: 'l', 'data-scroll': 'l' },
        panel('Hotbar keys', h('p', { class: 'note' }, 'Pick a slot, then press its new key.'),
          h('div', { class: 'keys' }, Array.from({ length: HOTBAR_SIZE }, (_, i) => {
            const skill = skillsOnBar[i];
            return keyButton(i, session.keys.hotbar[i], `Slot ${i + 1}: ${skill ? SKILLS[skill]?.name ?? 'Knife Combat' : 'empty'}`);
          }))),
        panel('Fixed controls', [...fixed].map(([control, keys]) => row(CONTROL_NAMES[control]!, [...keys].join(' / '))))),
      h('div', { class: 'm' }, playerStage(m)),
      h('div', { class: 'r', 'data-scroll': 'r' },
        panel('Gameplay',
          button(`Auto attack: ${session.autoAttack ? 'ON' : 'OFF'}`, {
            key: 'auto', selected: session.autoAttack,
            onClick: () => {
              saveAutoAttack(!session.autoAttack);
              m.redraw();
            },
          }),
          h('p', { class: 'note' }, 'Its key, also usable in battle:'),
          keyButton('toggleAuto', session.keys.toggleAuto, 'Toggle Auto Attack'),
          button(`Calm motion: ${motionCalm() ? 'ON' : 'OFF'}`, {
            key: 'calm', selected: motionCalm(), sub: 'Stills walking, drift and panel movement',
            onClick: () => {
              saveMotionCalm(!motionCalm());
              m.redraw();
            },
          }),
          button(`Character auras: ${session.aura.toUpperCase()}`, {
            key: 'aura', selected: session.aura !== 'off', sub: 'Low keeps only the floor effects',
            onClick: () => {
              saveAura(AURA_LEVELS[(AURA_LEVELS.indexOf(session.aura) + 1) % AURA_LEVELS.length]);
              m.redraw();
            },
          })),
        h('p', { class: 'warn', role: 'status' }, m.ui.message),
        button('Restore default keys', {
          key: 'keys-reset',
          onClick: () => m.confirm('Restore the default keys?', 'Restore', () => {
            saveKeys(DEFAULT_KEYS);
            m.ui.waiting = null;
            m.ui.message = 'Default keys restored.';
            m.redraw();
          }),
        })),
    ],
  };
}
