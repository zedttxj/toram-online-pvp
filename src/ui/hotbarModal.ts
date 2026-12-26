import * as Phaser from 'phaser';
import { hotbar, HOTBAR_SIZE, hotbarChoices, resetHotbar, setHotbarSlot } from '../core/loadout';
import type { Loadout } from '../core/types';
import { keyLabel } from '../core/keybindings';
import { session } from '../core/session';
import { SKILLS } from '../data/skills';
import { button, label, openModal } from './widgets';

/** Pick a slot, then the skill that goes in it. */
export function openHotbarModal(
  scene: Phaser.Scene, get: () => Loadout, set: (l: Loadout) => void, onClose: () => void,
): void {
  let selected = 0;
  openModal(scene, 'HOTBAR', (content, redraw) => {
    const loadout = get();
    const bar = hotbar(loadout);
    const commit = (l: Loadout) => {
      set(l);
      redraw();
    };
    label(scene, content, 40, 80, 'Click a slot, then click the skill to put in it.', 16, '#c9c2ea');
    for (let i = 0; i < HOTBAR_SIZE; i++) {
      const skill = bar[i];
      button(scene, content, 128 + (i % 5) * 192, 140 + Math.floor(i / 5) * 72, 180, 62,
        `${keyLabel(session.keys.hotbar[i])}\n${skill ? SKILLS[skill].name : 'empty'}`,
        () => {
          selected = i;
          redraw();
        }, { selected: selected === i, fontSize: 14 });
    }
    label(scene, content, 40, 270, 'ALL SKILLS FOR THIS KIT', 18, '#ffd98a');
    hotbarChoices(loadout).forEach((id, i) => {
      const slot = bar.indexOf(id);
      button(scene, content, 188 + (i % 3) * 324, 326 + Math.floor(i / 3) * 56, 308, 46,
        SKILLS[id].name + (slot < 0 ? '' : `  [${keyLabel(session.keys.hotbar[slot])}]`),
        () => commit(setHotbarSlot(loadout, selected, id)), { selected: slot === selected, fontSize: 14 });
    });
    button(scene, content, 180, 670, 260, 44, 'Empty this slot', () => commit(setHotbarSlot(loadout, selected, null)));
    button(scene, content, 460, 670, 260, 44, 'Restore defaults', () => commit(resetHotbar(loadout)));
  }, onClose);
}
