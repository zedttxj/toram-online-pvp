import { canEquip } from '../../core/loadout';
import { lookFor } from '../../core/session';
import type { ClassId, Loadout, SubId } from '../../core/types';
import { CLASSES, CLASS_IDS } from '../../data/classes';
import { SUB_IDS, SUBS } from '../../data/subweapons';
import { actor, button, h } from '../dom';

export const hex = (color: number): string => '#' + color.toString(16).padStart(6, '0');

/** Class tiles. They are see-through, so the canvas can draw each class behind them. */
export function classGrid(title: string, who: number, current: Loadout, pick: (cls: ClassId) => void): HTMLElement {
  return h('section', { class: 'open' }, h('h2', {}, title), h('div', { class: 'classes' }, CLASS_IDS.map((id) =>
    h('button', {
      type: 'button', class: `tile${id === current.cls ? ' sel' : ''}`, 'data-k': `class-${who}-${id}`,
      'aria-pressed': String(id === current.cls), click: () => pick(id),
    },
    actor({ cls: id, sub: id === current.cls ? current.sub : 'none', look: lookFor(who, id), anim: 'still' }),
    h('span', {}, CLASSES[id].name)))));
}

/** One button per sub-weapon. Unavailable ones say why. */
export function subList(who: number, current: Loadout, pick: (sub: SubId) => void): HTMLElement {
  if (current.sub === 'none') {
    return h('p', { class: 'note' }, `No sub-weapon: ${CLASSES[current.cls].name} uses both hands.`);
  }
  return h('div', { class: 'subs' }, SUB_IDS.map((id) => {
    const ok = canEquip(current.cls, id);
    return button(SUBS[id].name, {
      key: `sub-${who}-${id}`, selected: current.sub === id, disabled: !ok, onClick: () => pick(id),
      sub: ok ? undefined : id === 'dualsword' ? 'Sword only' : `${CLASSES[current.cls].name} can't equip`,
    });
  }));
}
