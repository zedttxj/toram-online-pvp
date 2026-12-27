import * as Phaser from 'phaser';
import { cpCost, MAX_CP } from '../core/combo';
import { addCombo, canOpenCombo, MAX_COMBOS, openerBlocked, removeCombo, setComboEnabled, setComboSlots, skillPool } from '../core/loadout';
import type { ComboSlot, Loadout } from '../core/types';
import { SKILLS } from '../data/skills';
import { TAGS, TAG_IDS } from '../data/tags';
import { button, label, openModal } from './widgets';

const next = <T>(list: T[], current: T): T => list[(list.indexOf(current) + 1) % list.length];
/** Entries per column; a full 20 CP chain fills two. */
const ROWS = 10;

export function openComboModal(
  scene: Phaser.Scene, get: () => Loadout, set: (l: Loadout) => void, onClose: () => void,
): void {
  let shown = 0;
  openModal(scene, 'COMBO MANAGER', (content, redraw) => {
    const loadout = get();
    const pool = skillPool(loadout.cls, loadout.sub);
    const openers = pool.filter(canOpenCombo);
    const commit = (l: Loadout) => {
      set(l);
      redraw();
    };
    shown = Math.max(0, Math.min(shown, loadout.combos.length - 1));

    // One tab per preset.
    for (let i = 0; i < MAX_COMBOS; i++) {
      const preset = loadout.combos[i];
      const text = preset
        ? `${i + 1}. ${preset.enabled && !openerBlocked(preset) ? 'ON' : 'OFF'}\n${SKILLS[preset.slots[0].skill].name}`
        : i === loadout.combos.length ? '+ new combo' : 'empty';
      button(scene, content, 110 + i * 161, 94, 154, 46, text, () => {
        shown = i;
        if (preset) redraw();
        else commit(addCombo(loadout));
      }, { fontSize: 12, selected: i === shown && !!preset, disabled: !preset && (i !== loadout.combos.length || !openers.length) });
    }

    const combo = loadout.combos[shown];
    if (combo) {
      const used = cpCost(combo.slots);
      const blocked = openerBlocked(combo);
      button(scene, content, 90, 144, 100, 34, combo.enabled ? 'ON' : 'OFF',
        () => commit(setComboEnabled(loadout, combo.id, !combo.enabled)),
        { selected: combo.enabled && !blocked, disabled: blocked && !combo.enabled });
      button(scene, content, 220, 144, 140, 34, 'Delete combo', () => commit(removeCombo(loadout, combo.id)), { fontSize: 13 });
      label(scene, content, 320, 133, `CP ${used} / ${MAX_CP}   (${MAX_CP - used} left)`, 20, used >= MAX_CP ? '#ff9a3c' : '#ffd98a');
      if (blocked) label(scene, content, 640, 136, "This skill can't open a combo", 14, '#ff9a9a');
      else if (!pool.includes(combo.slots[0].skill)) label(scene, content, 640, 136, 'Opener unavailable to this kit', 14, '#ff9a9a');

      const edit = (slots: ComboSlot[]) => commit(setComboSlots(loadout, combo.id, slots));
      const cells = combo.slots.length + 1;
      for (let i = 0; i < Math.min(cells, ROWS * 2); i++) {
        const left = 40 + Math.floor(i / ROWS) * 490;
        const y = 186 + (i % ROWS) * 39;
        const slot = combo.slots[i];
        if (!slot) {
          if (used < MAX_CP) {
            button(scene, content, left + 140, y, 240, 32, '+ add skill (1 CP)',
              () => edit([...combo.slots, { skill: pool[0], tag: 'none' }]), { fontSize: 13 });
          }
          continue;
        }
        const replace = (patch: Partial<ComboSlot>) => edit(combo.slots.map((s, j) => (j === i ? { ...s, ...patch } : s)));
        label(scene, content, left, y - 9, `${i + 1}`, 14, '#aab2d5');
        const name = SKILLS[slot.skill].name + (pool.includes(slot.skill) ? '' : ' (n/a)');
        button(scene, content, left + 140, y, 220, 32, name, () => replace({ skill: next(i === 0 ? openers : pool, slot.skill) }),
          { fontSize: 13, disabled: i === 0 && !openers.length });
        // With no point left for a new tag, an untagged entry can't gain one.
        const full = slot.tag === 'none' && used >= MAX_CP;
        button(scene, content, left + 330, y, 150, 32, i === 0 ? 'opener' : slot.tag === 'none' ? 'no tag' : TAGS[slot.tag].label,
          () => replace({ tag: next(TAG_IDS, slot.tag) }), { disabled: i === 0 || full, fontSize: 12 });
        if (i > 0) button(scene, content, left + 428, y, 32, 32, 'x', () => edit(combo.slots.filter((_, j) => j !== i)));
      }
    }

    label(scene, content, 40, 578, 'Tags (1 CP each). Using an opener runs its ON combo; one per opener. Click a name or tag to change it.', 13, '#ffd98a');
    TAG_IDS.slice(1).forEach((id, i) => {
      label(scene, content, 40 + Math.floor(i / 5) * 480, 600 + (i % 5) * 27, `${TAGS[id].label}: ${TAGS[id].desc}`, 11, TAGS[id].color, 460);
    });
  }, onClose);
}
