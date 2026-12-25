import * as Phaser from 'phaser';
import { STEP_MS } from '../config';
import { Match } from '../core/Match';
import { recordResult, session } from '../core/session';
import { AIController } from '../input/AIController';
import type { Controller } from '../input/Controller';
import { type Control, HumanController } from '../input/HumanController';
import { Effects } from '../render/effects';
import { FighterView } from '../render/FighterView';
import { ClassFx } from '../render/fx/ClassFx';
import { ProjectileViews } from '../render/ProjectileViews';
import { Hud } from '../render/Hud';
import { addArena } from '../textures/backdrops';
import { bevel, FONT } from '../ui/widgets';

const BUTTONS: [string, Control, number, number][] = [
  ['<', 'left', 60, 690], ['>', 'right', 150, 690], ['JUMP\nW', 'jump', 105, 610], ['DODGE\nShift', 'dodge', 245, 690],
  ['BLOCK\nB', 'block', 335, 690], ['CHAIN\nTab', 'toggleChain', 470, 690], ['COMBO1\nJ', 'combo1', 610, 690],
  ['COMBO2\nK', 'combo2', 700, 690], ['SUB\nL', 'sub', 790, 690], ['SKILL\nU', 'skill', 880, 690], ['ARCANE\nI', 'special', 970, 690],
];

export class BattleScene extends Phaser.Scene {
  private match!: Match;
  private controllers!: [Controller, Controller];
  private views!: FighterView[];
  private hud!: Hud;
  private effects!: Effects;
  private shots!: ProjectileViews;
  private accumulator = 0;
  private frame = 0;
  private ending = false;

  constructor() {
    super('Battle');
  }

  create(): void {
    // Scene instances are reused, so reset all per-match state.
    this.accumulator = 0;
    this.frame = 0;
    this.ending = false;
    addArena(this, session.theme);
    this.match = new Match(session.player, session.opponent, Date.now());
    const human = new HumanController(this);
    this.controllers = [human, new AIController()];
    this.views = this.match.fighters.map((f) => new FighterView(this, f));
    this.hud = new Hud(this, this.match);
    const fx = new ClassFx(this);
    this.effects = new Effects(this, fx);
    this.shots = new ProjectileViews(this, fx);
    this.createTouchButtons(human);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.controllers.forEach((c) => c.destroy()));
  }

  update(_time: number, delta: number): void {
    this.accumulator += Math.min(delta, 100);
    while (this.accumulator >= STEP_MS) {
      this.accumulator -= STEP_MS;
      this.tick();
    }
    this.render();
  }

  private tick(): void {
    if (this.ending) return;
    this.frame++;
    const m = this.match;
    m.step([this.controllers[0].read(m, 0), this.controllers[1].read(m, 1)]);
    for (const e of m.events.splice(0)) {
      this.effects.play(e);
      // Every Katana hit flashes; other classes only on heavy ones.
      if (e.type === 'hit' && (e.heavy || e.src.cls === 'katana')) this.views[e.target].flash();
    }
    if (m.winner !== null) {
      this.ending = true;
      const [a, b] = m.fighters;
      recordResult({ winner: m.winner, damage: [a.damageDealt, b.damageDealt], deflects: [a.deflects, b.deflects] });
      this.time.delayedCall(1200, () => this.scene.start('Result'));
    }
  }

  private render(): void {
    this.views.forEach((v, i) => v.sync(this.match.fighters[i], this.frame));
    this.shots.sync(this.match, this.frame);
    this.hud.update(this.match);
  }

  private createTouchButtons(human: HumanController): void {
    this.input.addPointer(3);
    for (const [text, control, x, y] of BUTTONS) {
      const id = `touch-${control}`;
      bevel(this.add.graphics().setDepth(59), x - 41, y - 34, 82, 68, 0x141226, 0.8, 0xd9b56a, 0.6, 14);
      const box = this.add.rectangle(x, y, 82, 68, 0xffffff, 0.001).setDepth(60).setInteractive();
      this.add.text(x, y, text, { fontFamily: FONT, fontSize: '14px', color: '#ffffff', align: 'center' })
        .setOrigin(0.5).setDepth(61);
      box.on('pointerdown', () => human.press(id, control));
      box.on('pointerup', () => human.release(id));
      box.on('pointerout', () => human.release(id));
    }
  }
}
