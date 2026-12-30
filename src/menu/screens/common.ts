import { canEquip } from '../../core/loadout';
import type { ClassId, Loadout, SubId } from '../../core/types';
import { CLASSES, CLASS_IDS } from '../../data/classes';
import { SUB_IDS, SUBS } from '../../data/subweapons';
import { button, h, panel } from '../dom';

export const hex = (color: number): string => '#' + color.toString(16).padStart(6, '0');

/** One rune per class. The character on stage shows what it looks like. */
export function classGrid(title: string, who: number, current: Loadout, pick: (cls: ClassId) => void): HTMLElement {
  return panel(title, h('div', { class: 'classes' }, CLASS_IDS.map((id, i) => {
    const el = button(CLASSES[id].name, { key: `class-${who}-${id}`, cls: 'rune', selected: id === current.cls, onClick: () => pick(id) });
    el.style.setProperty('--i', String(i));
    return el;
  })));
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
