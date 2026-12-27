import * as Phaser from 'phaser';
import { canOpenCombo, hasPoisonSynergy, skillPool } from '../core/loadout';
import type { Loadout } from '../core/types';
import { CLASSES } from '../data/classes';
import { SKILLS } from '../data/skills';
import { SUBS } from '../data/subweapons';
import { addSkillIcon } from './skillIcon';
import { label, openModal } from './widgets';

export function openSkillsModal(scene: Phaser.Scene, loadout: Loadout, onClose: () => void): void {
  openModal(scene, 'AVAILABLE SKILLS', (content) => {
    const cls = CLASSES[loadout.cls];
    let y = 76;
    const line = (text: string, color = '#e8ecff', size = 14) => {
      y += label(scene, content, 40, y, text, size, color, 940).height + 6;
    };
    line(`${cls.name} + ${SUBS[loadout.sub].name}`, '#9fe3ff', 18);
    // Two columns, so a kit with many skills still fits.
    const top = y;
    let bottom = y;
    let column = 0;
    const pool = skillPool(loadout.cls, loadout.sub);
    for (const [index, id] of pool.entries()) {
      if (index === Math.ceil(pool.length / 2)) {
        y = top;
        column = 1;
      }
      const s = SKILLS[id];
      const notes = [
        s.spendsAll ? `MP all (min ${s.mp})` : `MP ${s.mp}`, `frames ${s.startup}/${s.active}/${s.recovery}`,
        s.damage ? `dmg ${s.damage}x${s.projectile?.count ?? s.hits}${s.echo ? `+${s.echo.damage}` : ''}` : 'support',
        s.invulnerableUntil ? `I-FRAMES f${(s.invulnerableFrom ?? 0) + 1}-${s.invulnerableUntil}` : '',
        s.deflect ? `DEFLECT f${s.deflect.from + 1}-${s.deflect.to}` : '',
        s.teleportAt !== undefined ? `TELEPORT f${s.teleportAt}` : '',
        canOpenCombo(id) ? '' : 'NOT A COMBO OPENER',
      ].filter(Boolean).join(' | ');
      const x = 40 + column * 480;
      content.add(addSkillIcon(scene, id, x + 15, y + 17, 30));
      y += Math.max(32, label(scene, content, x + 38, y, `${s.name}  [${notes}]\n${s.desc}`, 12, '#e8ecff', 422).height) + 6;
      bottom = Math.max(bottom, y);
    }
    y = bottom + 8;
    line('SYNERGIES AND GUARD RULES', '#ffd166', 17);
    line('Dual Sword: Sword class + Sub Sword only.' + (loadout.sub === 'dualsword' ? '  (ACTIVE)' : ''));
    line('Poison Death Reception: Sword + Arrows replaces Arcane Cross on I.' +
      (hasPoisonSynergy(loadout.cls, loadout.sub) ? '  (ACTIVE)' : ''));
    line('Zantei Settetsu: Katana only, nullifies one hit in its first 0.5s and counters with Armor Break.');
    line(`Block: ${cls.shield ? 'B spends Shield HP (90% negate, MP refund).' : 'this class has no shield.'}  Auto-Guard: ${
      cls.autoGuard ? `${cls.autoGuard.chance * 100}% chance, -${cls.autoGuard.reduction * 100}%` : 'none'}.`);
  }, onClose);
}
