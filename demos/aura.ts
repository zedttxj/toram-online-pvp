/** Prototype for issue #58. Run `npm run dev`, then open /demos/aura.html. Not part of the build. */
import * as Phaser from 'phaser';
import { FLOOR_Y, HEIGHT, WIDTH } from '../src/config';
import { Fighter } from '../src/core/Fighter';
import { makeLoadout } from '../src/core/loadout';
import type { ClassId } from '../src/core/types';
import { AURA_STYLE } from '../src/data/auras';
import { CLASSES } from '../src/data/classes';
import { SKILLS } from '../src/data/skills';
import { FighterView } from '../src/render/FighterView';
import { LightField } from '../src/render/lighting/LightField';
import { BootScene } from '../src/scenes/BootScene';
import { addArena } from '../src/textures/backdrops';

/** A big skill for each class, so every release is visible. */
const SKILL: Record<ClassId, string> = {
  katana: 'garyou', sword: 'arcane_cross', twohand: 'meteor_breaker', halberd: 'soul_hunter_hb',
  mage: 'magic_cannon', marksman: 'snipe', bowgun: 'parabola_cannon', knuckle: 'goliath_punch',
};
/** Frames of the loop: rest, then a windup, then the skill going off, then settling. */
const CAST = 90, WINDUP = 75, ACTIVE = 16, LOOP = 300;

const SIDE = new URLSearchParams(location.search).get('side') === '1' ? 1 : 0;

/** Stands in for the title screen that BootScene starts. */
class AuraDemo extends Phaser.Scene {
  private cast: { fighter: Fighter; view: FighterView }[] = [];
  private caption!: Phaser.GameObjects.Text;
  private frame = 0;

  constructor() {
    super('Title');
  }

  create(): void {
    addArena(this, 'shrine');
    const lights = new LightField(this);
    const classes = Object.keys(AURA_STYLE) as ClassId[];
    this.cast = classes.map((cls, i) => {
      const fighter = new Fighter(SIDE, makeLoadout(cls, 'none'));
      fighter.x = 76 + i * 125;
      fighter.y = FLOOR_Y;
      fighter.facing = 1;
      this.add.text(fighter.x, FLOOR_Y + 46, CLASSES[cls].name, { fontSize: '13px', color: '#e8ecff' }).setOrigin(0.5).setDepth(20);
      return { fighter, view: new FighterView(this, fighter, lights) };
    });
    this.caption = this.add.text(WIDTH / 2, 300, '', { fontSize: '22px', color: '#ffffff' }).setOrigin(0.5).setDepth(20);
  }

  update(): void {
    const t = this.frame++ % LOOP;
    const skill = t - CAST;
    const casting = skill >= 0 && skill < WINDUP + ACTIVE;
    this.caption.setText(
      casting ? (skill < WINDUP ? 'Anticipation: resonance' : 'Release: dissonance')
      : skill >= 0 && skill < WINDUP + ACTIVE + 60 ? 'Recovery: resonance' : 'Rest',
    );
    for (const { fighter, view } of this.cast) {
      if (!casting) fighter.action = null;
      else {
        const def = { ...SKILLS[SKILL[fighter.def.id]], startup: WINDUP, active: ACTIVE };
        // Only what the views read; no match is running.
        fighter.action ??= { def, frame: 0, hitsDone: 0, plan: [{ at: WINDUP + 2, damage: 1 }], mods: {}, chain: null, shotsFired: 0, charge: 0 } as unknown as Fighter['action'];
        fighter.action!.frame = skill;
      }
      view.sync(fighter, this.frame, fighter);
    }
  }
}

new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', width: WIDTH, height: HEIGHT, backgroundColor: '#0d1020', scene: [BootScene, AuraDemo],
});
