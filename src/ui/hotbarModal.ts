import * as Phaser from 'phaser';
import { hotbar, HOTBAR_SIZE, hotbarChoices, resetHotbar, setHotbarSlot } from '../core/loadout';
import type { Loadout } from '../core/types';
import { keyLabel } from '../core/keybindings';
import { session } from '../core/session';
import { SKILLS } from '../data/skills';
import { drawSkillIcon } from './skillIcon';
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
    const icon = (skill: string, x: number, y: number) => {
      const g = scene.add.graphics();
      drawSkillIcon(g, skill, x, y, 36);
      content.add(g);
    };
    label(scene, content, 40, 80, 'Click a slot, then click the skill to put in it.', 16, '#c9c2ea');
    for (let i = 0; i < HOTBAR_SIZE; i++) {
      const skill = bar[i];
      button(scene, content, 128 + (i % 5) * 192, 140 + Math.floor(i / 5) * 72, 180, 62,
        `${keyLabel(session.keys.hotbar[i])}\n${skill ? SKILLS[skill].name : 'empty'}`,
        () => {
          selected = i;
          redraw();
        }, { selected: selected === i, fontSize: 13, textX: 22 });
      if (skill) icon(skill, 62 + (i % 5) * 192, 140 + Math.floor(i / 5) * 72);
    }
    label(scene, content, 40, 270, 'ALL SKILLS FOR THIS KIT', 18, '#ffd98a');
    hotbarChoices(loadout).forEach((id, i) => {
      const slot = bar.indexOf(id);
      const x = 188 + (i % 3) * 324;
      const y = 326 + Math.floor(i / 3) * 56;
      button(scene, content, x, y, 308, 46,
        SKILLS[id].name + (slot < 0 ? '' : `  [${keyLabel(session.keys.hotbar[slot])}]`),
        () => commit(setHotbarSlot(loadout, selected, id)), { selected: slot === selected, fontSize: 14, textX: 18 });
      icon(id, x - 130, y);
    });
    button(scene, content, 180, 670, 260, 44, 'Empty this slot', () => commit(setHotbarSlot(loadout, selected, null)));
    button(scene, content, 460, 670, 260, 44, 'Restore defaults', () => commit(resetHotbar(loadout)));
  }, onClose);
}
