import * as Phaser from 'phaser';
import { DEFAULT_HOTBAR_KEYS, keyConflict, keyLabel } from '../core/keybindings';
import { hotbar } from '../core/loadout';
import { saveHotbarKeys, session } from '../core/session';
import { SKILLS } from '../data/skills';
import { button, label, openModal } from './widgets';

export function openKeysModal(scene: Phaser.Scene, onClose: () => void): void {
  const kb = scene.input.keyboard!;
  /** The slot waiting for a key press. */
  let waiting: number | null = null;
  let message = '';
  let refresh = () => {};

  const onKey = (e: KeyboardEvent) => {
    if (waiting === null) return;
    e.preventDefault();
    if (e.repeat) return;
    if (e.code !== 'Escape') {
      const conflict = keyConflict(session.hotbarKeys, waiting, e.code);
      if (conflict) {
        message = `${conflict} Press another key, or Esc to cancel.`;
        refresh();
        return;
      }
      saveHotbarKeys(session.hotbarKeys.map((k, i) => (i === waiting ? e.code : k)));
    }
    waiting = null;
    message = '';
    refresh();
  };
  kb.on('keydown', onKey);

  openModal(scene, 'KEY BINDINGS', (content, redraw) => {
    refresh = redraw;
    const skills = hotbar(session.player.cls, session.player.sub);
    label(scene, content, 40, 80, 'Click a slot, then press its new key.', 16, '#c9c2ea');
    session.hotbarKeys.forEach((code, i) => {
      const x = 270 + (i % 2) * 484;
      const y = 150 + Math.floor(i / 2) * 76;
      const skill = skills[i] ? SKILLS[skills[i]].name : 'empty';
      const key = waiting === i ? 'press a key...' : keyLabel(code);
      button(scene, content, x, y, 460, 60, `Slot ${i + 1} (${skill}):  ${key}`, () => {
        waiting = i;
        message = `Press a key for Slot ${i + 1}, or Esc to cancel.`;
        redraw();
      }, { selected: waiting === i });
    });
    label(scene, content, 40, 540, message, 18, '#ffd166', 940);
    button(scene, content, 180, 630, 280, 48, 'Restore defaults', () => {
      saveHotbarKeys(DEFAULT_HOTBAR_KEYS);
      waiting = null;
      message = 'Default keys restored.';
      redraw();
    });
    label(scene, content, 40, 690, 'Movement, jump, dodge, block and the other combat keys are fixed.', 14, '#aab2d5');
  }, () => {
    kb.off('keydown', onKey);
    onClose();
  });
}
