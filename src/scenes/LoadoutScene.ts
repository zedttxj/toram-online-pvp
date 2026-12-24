import * as Phaser from 'phaser';
import { WIDTH } from '../config';
import { canEquip, sanitize } from '../core/loadout';
import { session } from '../core/session';
import type { Loadout } from '../core/types';
import { CLASSES, CLASS_IDS } from '../data/classes';
import { SUBS, SUB_IDS } from '../data/subweapons';
import { openComboModal } from '../ui/comboModal';
import { openSkillsModal } from '../ui/skillsModal';
import { button, label } from '../ui/widgets';

export class LoadoutScene extends Phaser.Scene {
  private ui!: Phaser.GameObjects.Container;
  private modalOpen = false;

  constructor() {
    super('Loadout');
  }

  create(): void {
    this.modalOpen = false;
    this.add.image(0, 0, 'bg').setOrigin(0).setAlpha(0.35);
    this.ui = this.add.container(0, 0);
    this.draw();
    this.input.keyboard!.on('keydown-ENTER', () => {
      if (!this.modalOpen) this.scene.start('Battle');
    });
  }

  private draw(): void {
    this.ui.removeAll(true);
    label(this, this.ui, 40, 20, 'LOADOUT', 30, '#ffd166');
    this.side('YOU', session.player, 80, (l) => (session.player = l));
    this.side('AI OPPONENT', session.opponent, 370, (l) => (session.opponent = l));

    const close = () => {
      this.modalOpen = false;
      this.draw();
    };
    button(this, this.ui, 190, 690, 300, 56, 'AVAILABLE SKILLS', () => {
      this.modalOpen = true;
      openSkillsModal(this, session.player, close);
    });
    button(this, this.ui, 510, 690, 300, 56, 'COMBO MANAGER', () => {
      this.modalOpen = true;
      openComboModal(this, () => session.player, (l) => (session.player = l), close);
    });
    button(this, this.ui, 840, 690, 300, 56, 'FIGHT  (Enter)', () => this.scene.start('Battle'), { selected: true });
  }

  private side(title: string, current: Loadout, top: number, set: (l: Loadout) => void): void {
    const change = (patch: Partial<Loadout>) => {
      set(sanitize({ ...current, ...patch }));
      this.draw();
    };
    label(this, this.ui, 40, top, title, 20, '#9fe3ff');
    CLASS_IDS.forEach((id, i) =>
      button(this, this.ui, 120 + i * 157, top + 58, 148, 48, CLASSES[id].name, () => change({ cls: id }),
        { selected: current.cls === id, fontSize: 14 }));
    SUB_IDS.forEach((id, i) => {
      const ok = canEquip(current.cls, id);
      button(this, this.ui, 160 + i * 235, top + 122, 222, 48, ok ? SUBS[id].name : `${SUBS[id].name}\n(Sword only)`,
        () => change({ sub: id }), { selected: current.sub === id, disabled: !ok, fontSize: 14 });
    });
    label(this, this.ui, 40, top + 162, `${CLASSES[current.cls].blurb}\n${SUBS[current.sub].blurb}`, 14, '#c6cbe6', WIDTH - 80);
  }
}
