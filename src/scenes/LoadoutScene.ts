import * as Phaser from 'phaser';
import { canEquip, changeKit, MAX_COMBOS, openerBlocked } from '../core/loadout';
import { lookFor, savePlayerHotbars, session } from '../core/session';
import type { Loadout } from '../core/types';
import { CLASSES, CLASS_IDS } from '../data/classes';
import { SKILLS } from '../data/skills';
import { SUBS, SUB_IDS } from '../data/subweapons';
import { cpCost } from '../core/combo';
import { TAGS } from '../data/tags';
import { buildRig } from '../render/rig';
import { lightRig } from '../render/lighting/LitRig';
import { addArena, THEME_IDS, THEMES } from '../textures/backdrops';
import { openComboModal } from '../ui/comboModal';
import { openHotbarModal } from '../ui/hotbarModal';
import { openKeysModal } from '../ui/keysModal';
import { openSkillsModal } from '../ui/skillsModal';
import { button, label, panel } from '../ui/widgets';

export class LoadoutScene extends Phaser.Scene {
  private ui!: Phaser.GameObjects.Container;
  private modalOpen = false;

  constructor() {
    super('Loadout');
  }

  create(): void {
    this.modalOpen = false;
    addArena(this, session.theme);
    this.ui = this.add.container(0, 0).setDepth(60);
    this.draw();
    this.input.keyboard!.on('keydown-ENTER', () => {
      if (!this.modalOpen) this.scene.start('Battle');
    });
    this.input.keyboard!.on('keydown-P', () => {
      if (!this.modalOpen) this.scene.start('Practice');
    });
  }

  private draw(): void {
    this.ui.removeAll(true);
    const { player, opponent } = session;
    panel(this, this.ui, 12, 8, 1000, 56);
    label(this, this.ui, 32, 20, 'Prepare for Battle', 26, '#ffd98a');
    button(this, this.ui, 440, 36, 180, 38, 'Controls', () => {
      this.modalOpen = true;
      openKeysModal(this, this.closeModal);
    });
    button(this, this.ui, 640, 36, 180, 38, 'Appearance', () => this.scene.start('Customize'));
    button(this, this.ui, 872, 36, 260, 38, `Arena: ${THEMES[session.theme].name}  ▸`, () => {
      session.theme = THEME_IDS[(THEME_IDS.indexOf(session.theme) + 1) % THEME_IDS.length];
      // Restarting swaps the backdrop layers and their tweens together.
      this.scene.restart();
    });

    panel(this, this.ui, 12, 72, 1000, 248);
    label(this, this.ui, 28, 80, 'YOU', 18, '#ffd98a');
    label(this, this.ui, 84, 82, `${CLASSES[player.cls].blurb}  ${SUBS[player.sub].blurb}`, 14, '#c9c2ea');
    CLASS_IDS.forEach((id, i) => {
      const x = 102 + i * 164;
      button(this, this.ui, x, 180, 154, 146, CLASSES[id].name, () => this.change('player', { cls: id }),
        { selected: player.cls === id, fontSize: 15, textY: 58 });
      const rig = buildRig(this, id, lookFor(0, id), undefined, id === player.cls ? player.sub : 'none');
      rig.weapon.setScale(0.6);
      rig.offhand?.setScale(0.6);
      rig.parts.setPosition(x - 14, 214).setScale(0.82);
      const lit = lightRig(this, rig);
      lit.render();
      this.ui.add(lit.view);
    });
    this.subRow(player, 286, 'player');

    panel(this, this.ui, 12, 328, 1000, 122);
    label(this, this.ui, 28, 336, 'AI OPPONENT', 18, '#8fe3ff');
    CLASS_IDS.forEach((id, i) =>
      button(this, this.ui, 102 + i * 164, 380, 154, 38, CLASSES[id].name, () => this.change('opponent', { cls: id }),
        { selected: opponent.cls === id, fontSize: 14 }));
    this.subRow(opponent, 424, 'opponent');

    this.comboMatrix(player);

    button(this, this.ui, 104, 708, 180, 54, 'Available Skills', () => {
      this.modalOpen = true;
      openSkillsModal(this, session.player, this.closeModal);
    });
    button(this, this.ui, 296, 708, 180, 54, 'Combo Manager', () => this.openCombos());
    button(this, this.ui, 488, 708, 180, 54, 'Hotbar', () => {
      this.modalOpen = true;
      openHotbarModal(this, () => session.player, savePlayerHotbars, this.closeModal);
    });
    button(this, this.ui, 686, 708, 190, 54, 'Practice  (P)', () => this.scene.start('Practice'));
    button(this, this.ui, 908, 708, 200, 64, 'FIGHT  (Enter)', () => this.scene.start('Battle'), { primary: true, fontSize: 22 });
  }

  private subRow(current: Loadout, y: number, who: 'player' | 'opponent'): void {
    const height = who === 'player' ? 48 : 38;
    if (current.sub === 'none') {
      button(this, this.ui, 512, y, 974, height, `No sub-weapon: ${CLASSES[current.cls].name} uses both hands`,
        () => {}, { disabled: true, fontSize: 14 });
      return;
    }
    SUB_IDS.forEach((id, i) => {
      const ok = canEquip(current.cls, id);
      const text = ok ? SUBS[id].name : id === 'dualsword' ? 'Dual Sword (Sword only)' : `${SUBS[id].name} (can't equip)`;
      button(this, this.ui, 143 + i * 246, y, 236, height, text,
        () => this.change(who, { sub: id }), { selected: current.sub === id, disabled: !ok, fontSize: 14 });
    });
  }

  /** Every combo at a glance; any cell opens the manager. */
  private comboMatrix(player: Loadout): void {
    panel(this, this.ui, 12, 458, 1000, 212);
    label(this, this.ui, 28, 466, 'COMBOS', 18, '#ffd98a');
    label(this, this.ui, 128, 468, 'Using an ON combo\'s opener runs it. Click to edit.', 14, '#c9c2ea');
    for (let c = 0; c < MAX_COMBOS; c++) {
      const combo = player.combos[c];
      const x = 264 + (c % 2) * 496;
      const y = 522 + Math.floor(c / 2) * 54;
      const text = combo
        ? `${openerBlocked(combo) ? "BLOCKED (can't open)" : combo.enabled ? 'ON' : 'OFF'} ${cpCost(combo.slots)}CP: ` + combo.slots.slice(0, 3).map((slot, i) =>
          SKILLS[slot.skill].name + (i > 0 && slot.tag !== 'none' ? ` [${TAGS[slot.tag].label}]` : '')).join(' → ')
          + (combo.slots.length > 3 ? ` +${combo.slots.length - 3} more` : '')
        : 'empty';
      button(this, this.ui, x, y, 484, 48, text, () => this.openCombos(), { fontSize: 13, selected: !!combo && combo.enabled && !openerBlocked(combo) });
    }
  }

  private change(who: 'player' | 'opponent', patch: Partial<Pick<Loadout, 'cls' | 'sub'>>): void {
    session[who] = changeKit(session[who], patch);
    this.draw();
  }

  private openCombos(): void {
    this.modalOpen = true;
    openComboModal(this, () => session.player, (l) => (session.player = l), this.closeModal);
  }

  private closeModal = (): void => {
    this.modalOpen = false;
    this.draw();
  };
}
