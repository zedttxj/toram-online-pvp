import * as Phaser from 'phaser';
import { addCombo, canOpenCombo, MAX_COMBOS, openerBlocked, removeCombo, setComboEnabled, setComboSlots, skillPool } from '../core/loadout';
import type { ComboSlot, Loadout } from '../core/types';
import { SKILLS } from '../data/skills';
import { TAGS, TAG_IDS } from '../data/tags';
import { button, label, openModal } from './widgets';

const next = <T>(list: T[], current: T): T => list[(list.indexOf(current) + 1) % list.length];

export function openComboModal(
  scene: Phaser.Scene, get: () => Loadout, set: (l: Loadout) => void, onClose: () => void,
): void {
  openModal(scene, 'COMBO MANAGER', (content, redraw) => {
    const loadout = get();
    const pool = skillPool(loadout.cls, loadout.sub);
    const openers = pool.filter(canOpenCombo);
    const commit = (l: Loadout) => {
      set(l);
      redraw();
    };
    loadout.combos.forEach((combo, c) => {
      const y = 120 + c * 90;
      const usable = pool.includes(combo.slots[0].skill);
      const blocked = openerBlocked(combo);
      // A blocked combo can be switched off, but not on.
      button(scene, content, 90, y, 100, 44, combo.enabled ? 'ON' : 'OFF',
        () => commit(setComboEnabled(loadout, combo.id, !combo.enabled)),
        { selected: combo.enabled && !blocked, disabled: blocked && !combo.enabled });
      if (blocked) label(scene, content, 40, y + 26, "can't open combos", 12, '#ff9a9a');
      else if (!usable) label(scene, content, 40, y + 26, 'opener unavailable', 12, '#ff9a9a');
      const edit = (slots: ComboSlot[]) => commit(setComboSlots(loadout, combo.id, slots));
      for (let i = 0; i < 3; i++) {
        const x = 265 + i * 260;
        const slot = combo.slots[i];
        if (!slot) {
          button(scene, content, x, y, 200, 40, '+ add skill',
            () => edit([...combo.slots, { skill: pool[0], tag: 'none' }]), { disabled: i !== combo.slots.length });
          continue;
        }
        const replace = (patch: Partial<ComboSlot>) =>
          edit(combo.slots.map((s, j) => (j === i ? { ...s, ...patch } : s)));
        const name = SKILLS[slot.skill].name + (pool.includes(slot.skill) ? '' : ' (n/a)');
        button(scene, content, x, y - 18, 200, 34, name, () => replace({ skill: next(i === 0 ? openers : pool, slot.skill) }),
          { fontSize: 14, disabled: i === 0 && !openers.length });
        button(scene, content, x, y + 20, 200, 30, i === 0 ? 'opener' : `TAG ${TAGS[slot.tag].label}`,
          () => replace({ tag: next(TAG_IDS, slot.tag) }), { disabled: i === 0, fontSize: 13 });
        if (i > 0) {
          button(scene, content, x + 119, y - 18, 30, 34, 'x', () => edit(combo.slots.filter((_, j) => j !== i)));
        }
      }
      button(scene, content, 955, y, 44, 44, 'X', () => commit(removeCombo(loadout, combo.id)));
    });
    button(scene, content, 140, 660, 200, 40, '+ new combo', () => commit(addCombo(loadout)),
      { disabled: loadout.combos.length >= MAX_COMBOS || !openers.length });
    const barred = pool.filter((id) => !canOpenCombo(id)).map((id) => SKILLS[id].name);
    if (barred.length) {
      label(scene, content, 260, 652, `Follow-up or solo only, can't open a combo: ${barred.join(', ')}`, 14, '#ff9a9a', 700);
    }
    label(scene, content, 40, 700, 'Using an opener runs its ON combo. One combo per opener can be ON.', 14, '#aab2d5');
    label(scene, content, 40, 722, 'Tags: ' + TAG_IDS.slice(1).map((t) => `${TAGS[t].label}: ${TAGS[t].desc}`).join('  '),
      11, '#aab2d5', 940);
  }, onClose);
}
