import * as Phaser from 'phaser';
import { HEIGHT, STEP_MS, WIDTH } from '../config';
import { aiLoadout } from '../core/loadout';
import { Match } from '../core/Match';
import { recordResult, saveAutoAttack, session } from '../core/session';
import { AIController } from '../input/AIController';
import type { Controller } from '../input/Controller';
import { HumanController } from '../input/HumanController';
import { bindingsFor } from '../core/keybindings';
import { Effects } from '../render/effects';
import type { ClassId } from '../core/types';
import { combatSound } from '../audio/combat';
import { toggleMute } from '../audio/sound';
import { hitWeight, Weight } from '../data/weight';
import { CameraKick } from '../render/camera';
import { BowViews } from '../render/BowViews';
import type { GameEvent } from '../core/types';
import { FighterView } from '../render/FighterView';
import { LightField } from '../render/lighting/LightField';
import { ClassFx } from '../render/fx/ClassFx';
import { BowgunFx } from '../render/fx/bowgunFx';
import { MageFx } from '../render/fx/mageFx';
import { ProjectileViews } from '../render/ProjectileViews';
import { type Layout, layoutFor, type Shot, shotFor } from '../hud/layout';
import { hudModel } from '../hud/model';
import { openPause } from '../hud/pause';
import { Quality, renderDensity } from '../hud/quality';
import { Portraits } from '../hud/portraits';
import { createHud, type HudHandlers, type HudView } from '../hud/view';
import { addArena, cropFront, THEMES } from '../textures/backdrops';

/** Kept between fights, so a slow device is only measured once. */
const quality = new Quality();
/** Classes whose blows land through the weapon or the body. */
const MELEE = new Set<ClassId>(['katana', 'sword', 'twohand', 'halberd', 'knuckle']);

/** True when this blow comes from the swing being made, not from a wave, echo or falling strike. */
function byHand(striker: Match['fighters'][number], skill: string | null): boolean {
  if (!skill) return striker.autoSwing > 0;
  const def = striker.action?.def;
  return def?.id === skill && !def.projectile && !def.drops;
}

export class BattleScene extends Phaser.Scene {
  private kick = new CameraKick();
  protected match!: Match;
  private controllers!: [Controller, Controller];
  protected views!: FighterView[];
  private hud?: HudView;
  private portraits!: Portraits;
  private human!: HumanController;
  private layout!: Layout;
  private shot: Shot | null = null;
  /** HP still draining on each status panel. */
  private ghost: number[] = [];
  private touch = window.matchMedia('(pointer: coarse)').matches;
  private effects!: Effects;
  private lightField!: LightField;
  private shots!: ProjectileViews;
  private mageFx!: MageFx;
  private bowgunFx!: BowgunFx;
  private bow!: BowViews;
  private accumulator = 0;
  private frame = 0;
  private ending = false;
  /** Closes the pause box; set only while the fight is stopped. */
  private unpause?: () => void;
  private readonly phone = window.matchMedia('(pointer: coarse)').matches;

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
    this.kick = new CameraKick();
    // Scene instances are reused, so reset all per-match state.
    this.accumulator = 0;
    this.frame = 0;
    this.ending = false;
    this.ghost = [];
    this.unpause = undefined;
    this.time.paused = false;
    quality.restart();
    addArena(this, session.theme, true);
    this.extendArena();
    this.match = this.createMatch();
    this.match.fighters[0].autoOn = session.autoAttack;
    this.human = new HumanController(this, bindingsFor(session.keys));
    this.controllers = [this.human, this.createOpponent()];
    this.lightField = new LightField(this);
    this.views = this.match.fighters.map((f) => new FighterView(this, f, this.lightField));
    this.portraits = new Portraits(this, this.match.fighters);
    const fx = new ClassFx(this);
    this.effects = new Effects(this, fx);
    this.shots = new ProjectileViews(this, fx);
    this.mageFx = new MageFx(this);
    this.bowgunFx = new BowgunFx(this);
    this.bow = new BowViews(this);
    // M mutes, unless the player has put M to another use.
    if (![...session.keys.hotbar, session.keys.toggleAuto].includes('KeyM')) this.input.keyboard?.on('keydown-M', toggleMute);
    this.createHud();
    this.listenForScreen();
    this.steadyShake();
    this.bindEscape();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unpause?.();
      this.controllers.forEach((c) => c.destroy());
    });
  }

  /** Escape stops a battle and asks before leaving. */
  protected bindEscape(): void {
    this.input.keyboard?.on('keydown-ESC', (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (this.unpause) this.resume();
      else this.pause();
    });
  }

  private pause(): void {
    // A fight already decided goes on to its result.
    if (this.unpause || this.ending) return;
    this.human.reset();
    this.tweens.pauseAll();
    this.time.paused = true;
    this.unpause = openPause({ resume: () => this.resume(), leave: () => this.scene.start('Menu', { screen: 'hub' }) });
  }

  private resume(): void {
    this.unpause?.();
    this.unpause = undefined;
    // Nothing pressed while stopped should fire now.
    this.human.reset();
    this.tweens.resumeAll();
    this.time.paused = false;
  }

  update(_time: number, delta: number): void {
    if (!this.unpause && quality.sample(this.game.loop.rawDelta)) this.applyResolution();
    if (!this.unpause) this.accumulator += Math.min(delta, 100);
    while (this.accumulator >= STEP_MS) {
      this.accumulator -= STEP_MS;
      this.tick();
    }
    this.frameArena(delta);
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
      combatSound(e);
      if (e.type === 'hitstop') for (const id of e.who) this.views[id].hitStop.trigger(e.frames);
      if (e.type === 'hit' && !e.resisted) this.views[e.target].react('hit', hitWeight(e.src, e.more));
      if (e.type === 'block') this.views[e.target].bump('brace');
      if (e.type === 'knockdown' || (e.type === 'break' && e.kind === 'posture')) this.views[e.target].react('knockDown');
      if (e.type === 'hit') {
        const weight = hitWeight(e.src, e.more);
        // Light blows don't flash; a medium one blinks.
        if (weight) this.views[e.target].flash(weight >= Weight.Heavy ? 5 : 3);
        // A heavy blow struck by hand jars the weapon. The pause stays the match's own.
        const striker = m.fighters[e.src.id];
        if (weight >= Weight.Heavy && MELEE.has(e.src.cls) && byHand(striker, e.src.skill) && Math.abs(striker.x - m.fighters[e.target].x) < 200) this.views[e.src.id].bump('rebound');
        // The Katana keeps its stillness except on its two great cuts.
        if (weight >= (e.src.cls === 'katana' ? Weight.Finisher : Weight.Heavy)) this.kick.push(weight === Weight.Finisher, e.dir);
      }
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
    this.bow.sync(this.match, this.frame);
    this.hud?.update(hudModel(this.match, this.ghost));
    if (this.hud) this.portraits.sync(this.cameras.main, this.hud.emblems(), this.density);
  }

  protected createHud(): void {
    this.hud?.destroy();
    const layout = layoutFor(window.innerWidth, window.innerHeight, this.touch);
    this.layout = layout;
    this.hud = createHud(layout, hudModel(this.match, this.ghost), session.keys, {
      press: (source, control) => this.human.press(source, control),
      release: (source) => this.human.release(source),
      ...this.hudExtras(),
    });
    this.applyResolution();
    this.shot = null;
  }

  private applyResolution(): void {
    const density = this.density;
    const { x, y, width, height } = this.layout.view;
    this.scale.setGameSize(Math.round(window.innerWidth * density), Math.round(window.innerHeight * density));
    this.cameras.main.setViewport(x * density, y * density, width * density, height * density);
  }

  /** Buttons only some modes have. */
  protected hudExtras(): Pick<HudHandlers, 'reset' | 'exit' | 'leave'> {
    return { leave: () => this.pause() };
  }

  /** Canvas pixels per CSS pixel. */
  private get density(): number {
    return renderDensity(window.innerWidth, window.innerHeight, window.devicePixelRatio, this.phone, quality.level);
  }

  /** Aims the camera so the fighters' floor sits just above the controls. */
  private frameArena(delta: number): void {
    const [a, b] = this.match.fighters;
    const goal = shotFor(this.layout, [a.x, b.x]);
    // Only the portrait camera moves; it eases so it doesn't jerk with every step.
    const t = this.shot ? 1 - Math.exp(-delta / 120) : 1;
    const last = this.shot ?? goal;
    const shot = {
      zoom: last.zoom + (goal.zoom - last.zoom) * t,
      x: last.x + (goal.x - last.x) * t,
      y: last.y + (goal.y - last.y) * t,
    };
    this.shot = shot;
    const { view } = this.layout;
    const camera = this.cameras.main;
    camera.setZoom(shot.zoom * this.density);
    this.kick.step(delta);
    camera.centerOn((view.x + view.width / 2 - shot.x) / shot.zoom + this.kick.offset(), (view.y + view.height / 2 - shot.y) / shot.zoom);
  }

  /**
   * Phaser scales a shake by the screen size and twice by the zoom, which throws
   * a full-window arena around. This keeps each shake the size it is on the
   * 1024x768 arena, whatever the window.
   */
  private steadyShake(): void {
    const camera = this.cameras.main;
    camera.on(Phaser.Cameras.Scene2D.Events.SHAKE_START,
      (_c: unknown, shake: Phaser.Cameras.Scene2D.Effects.Shake, _d: number, power: number) => {
        shake.intensity.set((power * WIDTH) / (camera.width * camera.zoom), (power * HEIGHT) / (camera.height * camera.zoom));
      });
  }

  /** Continues the backdrop past the arena, for screens that see further than its edges. */
  private extendArena(): void {
    const { skyTop, groundDark } = THEMES[session.theme];
    this.add.rectangle(WIDTH / 2, 0, WIDTH * 5, 1600, skyTop).setOrigin(0.5, 1).setDepth(-12);
    this.add.rectangle(WIDTH / 2, HEIGHT, WIDTH * 5, 1600, groundDark).setOrigin(0.5, 0).setDepth(-12);
    for (const x of [-WIDTH, WIDTH]) {
      this.add.image(x, 0, `flat-${session.theme}`).setOrigin(0).setFlipX(true).setDepth(-11);
      cropFront(this.add.image(x, 0, `fg-${session.theme}`)).setOrigin(0).setFlipX(true).setDepth(55);
    }
  }

  private listenForScreen(): void {
    const redraw = () => this.createHud();
    const use = (touch: boolean) => {
      this.touch = touch;
      // Rebuild only when the layout itself changes, so no press is lost otherwise.
      if (layoutFor(window.innerWidth, window.innerHeight, touch).mode !== this.layout.mode) redraw();
    };
    // Follow whatever was used last.
    const onPointer = (e: PointerEvent) => use(e.pointerType !== 'mouse');
    const onKey = () => use(false);
    window.addEventListener('resize', redraw);
    window.addEventListener('pointerdown', onPointer, true);
    window.addEventListener('keydown', onKey);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('resize', redraw);
      window.removeEventListener('pointerdown', onPointer, true);
      window.removeEventListener('keydown', onKey);
      this.hud?.destroy();
      this.hud = undefined;
      this.scale.setGameSize(WIDTH, HEIGHT);
    });
  }
}
