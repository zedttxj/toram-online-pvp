import { activeCombo, hotbar } from '../core/loadout';
import { DIVINE_STACKS, type Match } from '../core/Match';
import { SKILLS } from '../data/skills';
import type { Action, InputFrame } from '../core/types';
import type { Controller } from './Controller';

export class AIController implements Controller {
  private think = 0;
  private plan: InputFrame = { left: false, right: false, block: false, pressed: [] };

  constructor(private readonly rng: () => number = Math.random) {}

  read(match: Match, self: 0 | 1): InputFrame {
    const me = match.fighters[self];
    const foe = match.fighters[1 - self];
    // Finish Shadowless Slash with Divine Slash when the stacks are there.
    const divine = me.action?.def.id === 'shadowless' && !me.action.follow && me.stacks >= DIVINE_STACKS;
    const garyou = hotbar(me.loadout).indexOf('garyou');
    if (divine && garyou >= 0) return { ...this.plan, pressed: [`slot${garyou}`] };
    // Ask for follow-ups with a fresh press: let go for a few frames, then push.
    const a = me.action;
    const chain = a?.def.followUp;
    if (a && chain && !a.next && a.frame < a.def.startup + a.def.active && a.frame >= a.def.startup - 4) {
      const want = chain.press === 'forward' ? me.facing : -me.facing;
      const push = a.frame >= a.def.startup && this.rng() < 0.15;
      return { left: push && want < 0, right: push && want > 0, block: false, pressed: [] };
    }
    if (this.think-- > 0) return { ...this.plan, pressed: [] };
    this.think = 10 + Math.floor(this.rng() * 10);

    const dx = foe.x - me.x;
    const dist = Math.abs(dx);
    const toward = dx > 0 ? 'right' : 'left';
    const away = dx > 0 ? 'left' : 'right';
    const plan: InputFrame = { left: false, right: false, block: false, pressed: [] };
    const press = (a: Action) => plan.pressed.push(a);
    const ranged = me.def.id === 'mage' || me.def.id === 'marksman';
    const threatened = (!!foe.action && foe.action.def.damage > 0 && dist < 220) || match.projectiles.some((p) => p.owner !== self);
    const roll = this.rng();

    if (me.loadout.sub === 'daggers' && !me.knife && me.mp < me.def.mp * 0.45) press('sub');

    if (threatened && roll < 0.5) {
      if (me.shieldDef && me.shield > 60) plan.block = true;
      else if (roll < 0.2) press('skill');
      else press('dodge');
    } else if (dist > (ranged ? 420 : me.def.autoRange)) {
      plan[toward] = true;
      if (ranged && roll < 0.5) press(roll < 0.25 ? 'skill' : 'special');
      else if (roll < 0.08) press('jump');
    } else if (ranged && dist < 160 && roll < 0.5) {
      plan[away] = true;
    } else if (roll < 0.55) {
      // Hotbar skills that attack, or that open an enabled combo.
      const options: Action[] = hotbar(me.loadout).flatMap((id, i) =>
        // Don't throw away Garyou Tensei on too few stacks.
        id && (id !== 'garyou' || me.stacks >= 3) && (id !== 'magic_cannon' || me.charge === null || me.charge >= 60)
          && (SKILLS[id].damage > 0 || (SKILLS[id].barrier && !me.barrier) || (SKILLS[id].restoreMp && me.mp < me.def.mp * 0.4) || (SKILLS[id].ward && !me.ward) || activeCombo(me.loadout, id) || (id === 'saber_aura' && me.aura.frames === 0 && me.hp > me.def.hp * 0.5)) ? [`slot${i}` as const] : []);
      press(options[Math.floor(this.rng() * options.length)]);
    }
    this.plan = plan;
    return plan;
  }

  destroy(): void {}
}
