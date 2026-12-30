import { DEFENSE } from '../data/defense';
import * as Phaser from 'phaser';
import { FPS, WIDTH } from '../config';
import type { Fighter } from '../core/Fighter';
import { type Match, MAX_STACKS } from '../core/Match';
import { session } from '../core/session';
import { SKILLS } from '../data/skills';
import { TAGS } from '../data/tags';
import { bevel, FONT, GOLD } from '../ui/widgets';

const PANEL_W = 440;
const BAR_W = 400;
const SLANT = 10;
const CHIP_W = 140;
const style = { fontFamily: FONT, fontSize: '14px', color: '#eee8ff' };

export class Hud {
  private readonly g: Phaser.GameObjects.Graphics;
  private readonly stats: Phaser.GameObjects.Text[];
  private readonly state: Phaser.GameObjects.Text[];
  private readonly chips: Phaser.GameObjects.Text[][];
  private readonly clock: Phaser.GameObjects.Text;
  private readonly ghost: number[];

  constructor(scene: Phaser.Scene, match: Match) {
    this.g = scene.add.graphics().setDepth(56);
    this.ghost = match.fighters.map((f) => f.hp);
    const text = (x: number, y: number, side: number, value = '') =>
      scene.add.text(x, y, value, style).setOrigin(side, 0).setDepth(57);
    match.fighters.forEach((f, i) =>
      text(i === 0 ? 24 : WIDTH - 24, 9, i, `${i === 0 ? 'P1' : f.dummy ? 'DUMMY' : 'AI'}  ${f.def.name}`).setColor('#ffd98a'));
    this.stats = match.fighters.map((_, i) => text(i === 0 ? 24 : WIDTH - 24, 87, i));
    this.state = match.fighters.map((_, i) => text(i === 0 ? 24 : WIDTH - 24, 105, i).setColor('#b9b3d6'));
    this.chips = match.fighters.map((_, i) =>
      [0, 1, 2].map((slot) => text(this.chipX(i, slot) + CHIP_W / 2, 132, 0.5).setFontSize(12)));
    this.clock = scene.add.text(WIDTH / 2, 42, '', { ...style, fontSize: '28px' }).setOrigin(0.5).setDepth(57);
  }

  update(match: Match): void {
    this.g.clear();
    bevel(this.g, WIDTH / 2 - 36, 16, 72, 52, 0x141226, 0.9, GOLD, 0.9, 18);
    match.fighters.forEach((f, i) => this.drawSide(match, f, i));
    this.clock.setText(match.rules.competitive ? String(Math.ceil(match.timeLeft / FPS)) : '∞');
  }

  private chipX(side: number, slot: number): number {
    return side === 0 ? 16 + slot * (CHIP_W + 6) : WIDTH - 16 - 3 * CHIP_W - 12 + slot * (CHIP_W + 6);
  }

  /** Slanted gauge that drains toward the screen edge on both sides. */
  private bar(side: number, y: number, h: number, ratio: number, color: number, offset = 0): void {
    const w = BAR_W * Phaser.Math.Clamp(ratio, 0, 1);
    if (w <= 0) return;
    const x = side === 0 ? 24 + offset : WIDTH - 24 - offset - w;
    const lean = side === 0 ? SLANT * (h / 20) : -SLANT * (h / 20);
    const pts = [[x + lean, y], [x + w + lean, y], [x + w, y + h], [x, y + h]]
      .map(([px, py]) => new Phaser.Math.Vector2(px, py));
    this.g.fillStyle(color).fillPoints(pts, true);
  }

  /** HP as separate cells that empty one after another. Draws the same ratio as one bar. */
  private segments(side: number, ratio: number, cells: number, color: number): void {
    const gap = 3;
    const width = (BAR_W - gap * (cells - 1)) / cells;
    for (let k = 0; k < cells; k++) {
      const fill = Phaser.Math.Clamp(ratio * cells - k, 0, 1) * width;
      if (fill > 0) this.bar(side, 29, 20, fill / BAR_W, color, k * (width + gap));
    }
  }

  private drawSide(match: Match, f: Fighter, i: number): void {
    bevel(this.g, i === 0 ? 10 : WIDTH - 10 - PANEL_W, 4, PANEL_W, 122, 0x141226, 0.82, GOLD, 0.55, 14);
    this.ghost[i] = f.hp >= this.ghost[i] ? f.hp : Math.max(f.hp, this.ghost[i] - f.def.hp * 0.004);
    const cells = f.def.hpSegments;
    this.segments(i, 1, cells, 0x35304d);
    this.segments(i, this.ghost[i] / f.def.hp, cells, 0xfff1d6);
    this.segments(i, f.hp / f.def.hp, cells, f.poison ? 0x6fcf4a : 0xd9465c);
    this.bar(i, 54, 10, 1, 0x282544);
    this.bar(i, 54, 10, f.mp / f.def.mp, 0x4a93ff);
    this.bar(i, 68, 7, 1, 0x282544);
    // Grey while locked after a break.
    if (f.defense.guard) this.bar(i, 68, 7, f.guard / DEFENSE.guard.max, f.guardLocked ? 0x8a6a7a : 0x9fe4ff);
    else if (f.def.autoGuard && !f.dummy) this.bar(i, 68, 7, f.armorBroken ? 0 : 1, 0x4f9a72);
    this.bar(i, 79, 5, 1, 0x282544);
    this.bar(i, 79, 5, f.posture / 100, 0xffa23c);

    const guard = f.dummy ? 'No guard'
      : f.defense.guard ? `Guard ${Math.floor(f.guard)}${f.guardLocked ? ' LOCKED' : ''}` : f.def.autoGuard ? 'Auto-Guard' : 'No guard';
    const dodges = '◆'.repeat(f.evasion) + '◇'.repeat(Math.max(0, f.defense.evasionCharges - f.evasion));
    this.stats[i].setText(`HP ${f.dummy?.infiniteHealth ? '∞' : Math.ceil(f.hp)}   MP ${Math.floor(f.mp)}   ${guard}   Dodge ${dodges}`);
    const flags = [f.chainOn ? 'Chain ON' : 'Chain OFF', i === 0 ? `Auto ${f.autoOn ? 'ON' : 'OFF'}` : '', f.knife ? 'Knife Combat' : '', f.aura.frames > 0 ? 'Saber Aura' : '', f.empower.frames > 0 ? 'Empowered' : '', f.armorBroken ? 'Armor Break' : ''];
    if (f.def.id === 'twohand' || f.def.id === 'halberd') flags.push(`Souls ${f.souls}/10`);
    if (f.cooldowns.phantom_slash > 0) flags.push(`Phantom ${Math.ceil(f.cooldowns.phantom_slash / FPS)}s`);
    if (f.nightmare.frames) flags.push(`Nightmare ${Math.ceil(f.nightmare.frames / FPS)}s`);
    if (f.wind) flags.push(`Wind ${f.wind}`);
    if (f.ward) flags.push(`Gladiate ${f.ward.charges}`);
    if (f.moonFrames) flags.push('Moon');
    for (const [kind, left] of Object.entries(f.immune)) {
      if (left > 0) flags.push(`${kind[0].toUpperCase()}${kind.slice(1)} immune ${Math.ceil(left / FPS)}s`);
    }
    if (f.charge !== null) flags.push(`Cannon ${Math.floor(f.charge)}%`);
    if (f.barrier) flags.push(`Barrier ${Math.ceil(f.barrier.hp)}`);
    if (f.halfMp) flags.push('Next MP ½');
    if (f.def.id === 'katana') {
      flags.push(`Garyou ${f.stacks}/${MAX_STACKS}`);
      if (f.ransei.frames) flags.push(`Ransei x${f.ransei.stacks} ${Math.ceil(f.ransei.frames / FPS)}s`);
    }
    this.state[i].setText(`${flags.filter(Boolean).join(' · ')}   Dmg ${Math.round(f.damageDealt)}  Def ${f.deflects}${match.rules.competitive ? `  Wins ${session.wins[i]}` : ''}`);
    this.drawCombo(f, i);
  }

  /** Shows the combo while it plays, with the live slot lit. */
  private drawCombo(f: Fighter, i: number): void {
    const chain = f.action?.chain ?? null;
    const combo = chain?.combo ?? [];
    // Long chains scroll, keeping the live skill in view.
    const first = Math.max(0, Math.min((chain?.step ?? 0) - 1, combo.length - 3));
    for (let slot = 0; slot < 3; slot++) {
      const index = first + slot;
      const entry = combo[index];
      const chip = this.chips[i][slot];
      chip.setText('');
      if (!entry) continue;
      const active = chain?.step === index;
      const off = !f.chainOn && index > 0;
      bevel(this.g, this.chipX(i, slot), 130, CHIP_W, 36, active ? 0x6a4a1e : 0x141226, off ? 0.4 : 0.85, GOLD, active ? 1 : 0.35, 8);
      const tag = index > 0 && entry.tag !== 'none' ? TAGS[entry.tag] : null;
      chip.setText(`${SKILLS[entry.skill].name.replace('Poison Death Reception', 'Poison Reception')}\n${index + 1}/${combo.length} ${tag?.label ?? (index === 0 ? 'opener' : '')}`)
        .setAlign('center').setColor(tag?.color ?? '#eee8ff').setAlpha(off ? 0.4 : 1);
    }
  }
}
