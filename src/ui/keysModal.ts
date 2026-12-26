import * as Phaser from 'phaser';
import { CONTROL_NAMES, type Control, DEFAULT_KEYS, FIXED_BINDINGS, keyConflict, type KeyTarget, keyLabel } from '../core/keybindings';
import { hotbar } from '../core/loadout';
import { saveKeys, session } from '../core/session';
import { SKILLS } from '../data/skills';
import { button, label, openModal } from './widgets';

export function openKeysModal(scene: Phaser.Scene, onClose: () => void): void {
  const kb = scene.input.keyboard!;
  /** The slot or action waiting for a key press. */
  let waiting: KeyTarget | null = null;
  let message = '';
  let refresh = () => {};

  const name = (target: KeyTarget) => (target === 'toggleAuto' ? 'Toggle Auto Attack' : `Slot ${target + 1}`);
  const listen = (target: KeyTarget) => {
    waiting = target;
    message = `Press a key for ${name(target)}, or Esc to cancel.`;
    refresh();
  };
  // Fixed controls, with every key that drives each one.
  const fixed = new Map<Control, Set<string>>();
  for (const [code, control] of Object.entries(FIXED_BINDINGS)) {
    fixed.set(control, (fixed.get(control) ?? new Set<string>()).add(keyLabel(code)));
  }

  const onKey = (e: KeyboardEvent) => {
    if (waiting === null) return;
    e.preventDefault();
    if (e.repeat) return;
    if (e.code !== 'Escape') {
      const conflict = keyConflict(session.keys, waiting, e.code);
      if (conflict) {
        message = `${conflict} Press another key, or Esc to cancel.`;
        refresh();
        return;
      }
      saveKeys(waiting === 'toggleAuto'
        ? { ...session.keys, toggleAuto: e.code }
        : { ...session.keys, hotbar: session.keys.hotbar.map((k, i) => (i === waiting ? e.code : k)) });
    }
    waiting = null;
    message = '';
    refresh();
  };
  kb.on('keydown', onKey);

  openModal(scene, 'CONTROLS', (content, redraw) => {
    refresh = redraw;
    const skills = hotbar(session.player);
    label(scene, content, 40, 80, 'Click a slot or action, then press its new key.', 16, '#c9c2ea');
    session.keys.hotbar.forEach((code, i) => {
      const x = 270 + (i % 2) * 484;
      const y = 138 + Math.floor(i / 2) * 60;
      const skill = skills[i] ? SKILLS[skills[i]].name : 'empty';
      const key = waiting === i ? 'press a key...' : keyLabel(code);
      button(scene, content, x, y, 460, 50, `Slot ${i + 1} (${skill}):  ${key}`, () => listen(i), { selected: waiting === i });
    });
    const toggle = waiting === 'toggleAuto' ? 'press a key...' : keyLabel(session.keys.toggleAuto);
    button(scene, content, 270, 444, 460, 50, `Toggle Auto Attack:  ${toggle}`, () => listen('toggleAuto'),
      { selected: waiting === 'toggleAuto' });
    label(scene, content, 40, 488, 'FIXED CONTROLS', 16, '#ffd98a');
    [...fixed].forEach(([control, keys], i) => {
      label(scene, content, 40 + (i % 3) * 324, 518 + Math.floor(i / 3) * 26,
        `${CONTROL_NAMES[control]}:  ${[...keys].join(' / ')}`, 15, '#aab2d5', 310);
    });
    label(scene, content, 40, 620, message, 18, '#ffd166', 940);
    button(scene, content, 180, 690, 280, 48, 'Restore defaults', () => {
      saveKeys(DEFAULT_KEYS);
      waiting = null;
      message = 'Default keys restored.';
      redraw();
    });
  }, () => {
    kb.off('keydown', onKey);
    onClose();
  });
}
