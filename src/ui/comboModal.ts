import * as Phaser from 'phaser';
import { sanitize, skillPool } from '../core/loadout';
import type { Loadout } from '../core/types';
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
    const commit = () => {
      set(sanitize(loadout));
      redraw();
    };
    loadout.combos.forEach((combo, c) => {
      const top = 110 + c * 270;
      label(scene, content, 40, top - 20, `COMBO ${c + 1}  (key ${c === 0 ? 'J' : 'K'})`, 20, '#9fe3ff');
      for (let i = 0; i < 3; i++) {
        const y = top + 34 + i * 62;
        const slot = combo[i];
        label(scene, content, 40, y - 10, `Slot ${i + 1}`);
        if (!slot) {
          button(scene, content, 260, y, 260, 44, '+ add skill', () => {
            combo.push({ skill: pool[0], tag: 'none' });
            commit();
          }, { disabled: i !== combo.length });
          continue;
        }
        button(scene, content, 260, y, 260, 44, SKILLS[slot.skill].name, () => {
          slot.skill = next(pool, slot.skill);
          commit();
        });
        button(scene, content, 500, y, 190, 44, i === 0 ? 'TAG LOCKED' : `TAG ${TAGS[slot.tag].label}`, () => {
          slot.tag = next(TAG_IDS, slot.tag);
          commit();
        }, { disabled: i === 0 });
        label(scene, content, 610, y - 18, i === 0 ? 'Openers cannot be tagged.' : TAGS[slot.tag].desc, 13, '#aab2d5', 300);
        button(scene, content, 955, y, 44, 44, 'X', () => {
          combo.splice(i, 1);
          commit();
        }, { disabled: combo.length === 1 });
      }
    });
    label(scene, content, 40, 660, 'Click a skill or tag to cycle it. Combos lock once the match starts.', 14, '#aab2d5');
  }, onClose);
}
