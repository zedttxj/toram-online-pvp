import * as Phaser from 'phaser';
import { canEquip, sanitize } from '../core/loadout';
import { session } from '../core/session';
import type { Loadout } from '../core/types';
import { CLASSES, CLASS_IDS } from '../data/classes';
import { SKILLS } from '../data/skills';
import { SUBS, SUB_IDS } from '../data/subweapons';
import { TAGS } from '../data/tags';
import { buildRig } from '../render/FighterView';
import { addArena, THEME_IDS, THEMES } from '../textures/backdrops';
import { openComboModal } from '../ui/comboModal';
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
  }

  private draw(): void {
    this.ui.removeAll(true);
    const { player, opponent } = session;
    panel(this, this.ui, 12, 8, 1000, 56);
    label(this, this.ui, 32, 20, 'Prepare for Battle', 26, '#ffd98a');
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
      const rig = buildRig(this, id);
      rig.weapon.setRotation(-0.6).setScale(0.6);
      rig.parts.setPosition(x - 14, 214).setScale(0.82);
      this.ui.add(rig.parts);
    });
    this.subRow(player, 286, 'player');

    panel(this, this.ui, 12, 328, 1000, 122);
    label(this, this.ui, 28, 336, 'AI OPPONENT', 18, '#8fe3ff');
    CLASS_IDS.forEach((id, i) =>
      button(this, this.ui, 102 + i * 164, 380, 154, 38, CLASSES[id].name, () => this.change('opponent', { cls: id }),
        { selected: opponent.cls === id, fontSize: 14 }));
    this.subRow(opponent, 424, 'opponent');

    this.comboMatrix(player);

    button(this, this.ui, 152, 708, 260, 54, 'Available Skills', () => {
      this.modalOpen = true;
      openSkillsModal(this, session.player, this.closeModal);
    });
    button(this, this.ui, 428, 708, 260, 54, 'Combo Manager', () => this.openCombos());
    button(this, this.ui, 806, 708, 408, 64, 'FIGHT  (Enter)', () => this.scene.start('Battle'), { primary: true, fontSize: 28 });
  }

  private subRow(current: Loadout, y: number, who: 'player' | 'opponent'): void {
    SUB_IDS.forEach((id, i) => {
      const ok = canEquip(current.cls, id);
      button(this, this.ui, 143 + i * 246, y, 236, who === 'player' ? 48 : 38, ok ? SUBS[id].name : 'Dual Sword (Sword only)',
        () => this.change(who, { sub: id }), { selected: current.sub === id, disabled: !ok, fontSize: 14 });
    });
  }

  /** Both combos at a glance; any cell opens the manager. */
  private comboMatrix(player: Loadout): void {
    panel(this, this.ui, 12, 458, 1000, 212);
    label(this, this.ui, 28, 466, 'COMBOS', 18, '#ffd98a');
    label(this, this.ui, 128, 468, 'Click any slot to edit. Slot 1 cannot be tagged.', 14, '#c9c2ea');
    player.combos.forEach((combo, c) => {
      const y = 528 + c * 92;
      label(this, this.ui, 32, y - 10, `Combo ${c + 1}  [${c === 0 ? 'J' : 'K'}]`, 16);
      for (let i = 0; i < 3; i++) {
        const slot = combo[i];
        const tag = slot && i > 0 && slot.tag !== 'none' ? TAGS[slot.tag].label : i === 0 ? 'opener' : 'no tag';
        const text = slot ? `${i + 1}. ${SKILLS[slot.skill].name}\n${tag}` : `${i + 1}. empty`;
        button(this, this.ui, 290 + i * 284, y, 270, 76, text, () => this.openCombos(), { fontSize: 15 });
      }
    });
  }

  private change(who: 'player' | 'opponent', patch: Partial<Loadout>): void {
    session[who] = sanitize({ ...session[who], ...patch });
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
