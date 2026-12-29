import * as Phaser from 'phaser';
import { STEP_MS } from '../config';
import { aiLoadout, hotbar } from '../core/loadout';
import { Match } from '../core/Match';
import { recordResult, saveAutoAttack, session } from '../core/session';
import { AIController } from '../input/AIController';
import type { Controller } from '../input/Controller';
import { HumanController } from '../input/HumanController';
import { bindingsFor, type Control, keyLabel } from '../core/keybindings';
import { Effects } from '../render/effects';
import { SKILLS } from '../data/skills';
import type { GameEvent } from '../core/types';
import { FighterView } from '../render/FighterView';
import { LightField } from '../render/lighting/LightField';
import { ClassFx } from '../render/fx/ClassFx';
import { BowgunFx } from '../render/fx/bowgunFx';
import { MageFx } from '../render/fx/mageFx';
import { ProjectileViews } from '../render/ProjectileViews';
import { Hud } from '../render/Hud';
import { addArena } from '../textures/backdrops';
import { addSkillIcon } from '../ui/skillIcon';
import { bevel, FONT } from '../ui/widgets';

const BUTTONS: [string, Control, number, number][] = [
  ['<', 'left', 60, 670], ['>', 'right', 150, 670], ['JUMP\nW', 'jump', 105, 596], ['DODGE\nShift', 'dodge', 245, 670],
  ['BLOCK\nB', 'block', 335, 670], ['CHAIN\nTab', 'toggleChain', 470, 670], ['ATTACK\nV', 'auto', 560, 670],
];

export class BattleScene extends Phaser.Scene {
  protected match!: Match;
  private controllers!: [Controller, Controller];
  protected views!: FighterView[];
  private hud!: Hud;
  private effects!: Effects;
  private lightField!: LightField;
  private shots!: ProjectileViews;
  private mageFx!: MageFx;
  private bowgunFx!: BowgunFx;
  private accumulator = 0;
  private frame = 0;
  private ending = false;

  constructor(key = 'Battle') {
    super(key);
  }

  protected createMatch(): Match {
    return new Match(session.player, aiLoadout(session.opponent), Date.now());
  }

  protected createOpponent(): Controller {
    return new AIController();
  }

  create(): void {
    // Scene instances are reused, so reset all per-match state.
    this.accumulator = 0;
    this.frame = 0;
    this.ending = false;
    addArena(this, session.theme);
    this.match = this.createMatch();
    this.match.fighters[0].autoOn = session.autoAttack;
    const human = new HumanController(this, bindingsFor(session.keys));
    this.controllers = [human, this.createOpponent()];
    this.lightField = new LightField(this);
    this.views = this.match.fighters.map((f) => new FighterView(this, f, this.lightField));
    this.hud = new Hud(this, this.match);
    const fx = new ClassFx(this);
    this.effects = new Effects(this, fx);
    this.shots = new ProjectileViews(this, fx);
    this.mageFx = new MageFx(this);
    this.bowgunFx = new BowgunFx(this);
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

  protected tick(): void {
    if (this.ending) return;
    this.frame++;
    const m = this.match;
    m.step([this.controllers[0].read(m, 0), this.controllers[1].read(m, 1)]);
    // Remember the player's choice for the next match.
    if (m.fighters[0].autoOn !== session.autoAttack) saveAutoAttack(m.fighters[0].autoOn);
    // The match never stops for hit-stop, so the effect clock always advances.
    this.mageFx.tick(false);
    for (const e of m.events.splice(0)) {
      this.mageFx.play(e);
      this.bowgunFx.play(e);
      this.effects.play(e);
      this.lightField.play(e);
      this.onEvent(e);
      if (e.type === 'hitstop') for (const id of e.who) this.views[id].hitStop.trigger(e.frames);
      if (e.type === 'hit' && !e.resisted) this.views[e.target].react('hit');
      if (e.type === 'knockdown' || (e.type === 'break' && e.kind === 'posture')) this.views[e.target].react('knockDown');
      // Every Katana hit flashes; other classes only on heavy ones.
      if (e.type === 'hit' && (e.heavy || e.src.cls === 'katana')) this.views[e.target].flash();
    }
    if (m.winner !== null) {
      this.ending = true;
      const [a, b] = m.fighters;
      recordResult({ winner: m.winner, damage: [a.damageDealt, b.damageDealt], deflects: [a.deflects, b.deflects] });
      this.time.delayedCall(1200, () => this.scene.start('Menu', { screen: 'result' }));
    }
  }

  /** For modes that show more than the normal effects. */
  protected onEvent(_e: GameEvent): void {}

  private render(): void {
    this.lightField.collect(this.match);
    this.views.forEach((v, i) => v.sync(this.match.fighters[i], this.frame, this.match.fighters[1 - i]));
    this.shots.sync(this.match, this.frame);
    this.mageFx.sync(this.match);
    this.bowgunFx.sync(this.match);
    this.hud.update(this.match);
  }

  private createTouchButtons(human: HumanController): void {
    this.input.addPointer(3);
    const buttons = BUTTONS.map(([text, control, x, y]) => ({ text, control, x, y, w: 82, h: 68 }));
    buttons.push({ text: `AUTO\n${keyLabel(session.keys.toggleAuto)}`, control: 'toggleAuto', x: 650, y: 670, w: 82, h: 68 });
    hotbar(this.match.fighters[0].loadout).forEach((skill, i) => buttons.push({
      text: `${keyLabel(session.keys.hotbar[i])}\n${skill ? SKILLS[skill].name.replace('Poison Death Reception', 'Poison Reception') : ''}`,
      control: `slot${i}`, x: 53 + i * 102, y: 736, w: 98, h: 56,
    }));
    for (const { text, control, x, y, w, h } of buttons) {
      const id = `touch-${control}`;
      bevel(this.add.graphics().setDepth(59), x - w / 2, y - h / 2, w, h, 0x141226, 0.8, 0xd9b56a, 0.6, 14);
      const box = this.add.rectangle(x, y, w, h, 0xffffff, 0.001).setDepth(60).setInteractive();
      const slot = control.startsWith('slot') ? Number(control.slice(4)) : -1;
      const skill = slot < 0 ? null : hotbar(this.match.fighters[0].loadout)[slot];
      // Hotbar buttons: key in the corner, icon above the skill name.
      const [key, name = ''] = skill ? text.split('\n') : [];
      if (skill) {
        addSkillIcon(this, skill, x, y - 10, 30).setDepth(61);
        this.add.text(x - w / 2 + 8, y - h / 2 + 4, key, { fontFamily: FONT, fontSize: '12px', color: '#ffd98a' }).setDepth(61);
      }
      this.add.text(x, skill ? y + 17 : y, skill ? name : text, {
        fontFamily: FONT, fontSize: skill ? '10px' : h < 68 ? '12px' : '14px', color: '#ffffff', align: 'center', wordWrap: { width: w - 4 },
      })
        .setOrigin(0.5).setDepth(61);
      box.on('pointerdown', () => human.press(id, control));
      box.on('pointerup', () => human.release(id));
      box.on('pointerout', () => human.release(id));
    }
  }
}
