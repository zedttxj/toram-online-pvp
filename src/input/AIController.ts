import { activeCombo, hotbar } from '../core/loadout';
import { DIVINE_STACKS, type Match } from '../core/Match';
import { SKILLS } from '../data/skills';
import type { Action, ComboRole, InputFrame } from '../core/types';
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

    // Start the combo made for this moment, when its opener can be used.
    const combo = !me.action && me.stun === 0 ? this.pickCombo(match, self, dist, threatened) : null;
    if (combo) {
      press(combo);
      this.plan = plan;
      return plan;
    }

    if (me.loadout.sub === 'daggers' && !me.knife && me.mp < me.def.mp * 0.45) press('sub');

    if (threatened && roll < 0.5) {
      // Block and dodge are limited: keep a quarter of the gauge, and the last charge for big hits.
      const def = foe.action?.def;
      const heavy = (!!def && (def.damage * def.hits >= 100 || def.startup >= 24)) || foe.autoWait > 0;
      if (me.defense.guard && !me.guardLocked && me.guard > 25) plan.block = true;
      else if (roll < 0.2) press('skill');
      else if (me.evasion > 1 || (me.evasion === 1 && (heavy || me.defense.evasionCharges === 1))) press('dodge');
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
        id && (id !== 'garyou' || me.stacks >= 3) && !(me.cooldowns[id] > 0) && (id !== 'magic_cannon' || me.charge === null || me.charge >= 60)
          && (SKILLS[id].damage > 0 || (SKILLS[id].barrier && (!me.barrier || Math.abs(me.x - me.barrier.x) > 300)) || (SKILLS[id].restoreMp && me.mp < me.def.mp * 0.4) || (SKILLS[id].ward && !me.ward) || activeCombo(me.loadout, id) || (id === 'saber_aura' && me.aura.frames === 0 && me.hp > me.def.hp * 0.5)) ? [`slot${i}` as const] : []);
      press(options[Math.floor(this.rng() * options.length)]);
    }
    this.plan = plan;
    return plan;
  }

  private pickCombo(match: Match, self: 0 | 1, dist: number, threatened: boolean): Action | null {
    const me = match.fighters[self];
    const foe = match.fighters[1 - self];
    const combos = me.loadout.combos.filter((c) => c.enabled && c.role);
    if (!combos.length || !me.chainOn) return null;
    const role: ComboRole = foe.stun > 0 ? 'punish' : threatened ? 'defense'
      : dist > me.def.autoRange * 1.6 ? 'gapClose' : me.mp < me.def.mp * 0.35 ? 'resource' : 'damage';
    // A chain can't be dodged out of, so start one mostly on an opening: a foe
    // stunned or recovering. Now and then it takes the risk anyway.
    const open = foe.stun > 12 || (!!foe.action && foe.action.frame >= foe.action.def.startup + foe.action.def.active);
    if (!open && this.rng() > 0.2) return null;
    const bar = hotbar(me.loadout);
    for (const c of combos) {
      const def = SKILLS[c.slots[0].skill];
      const slot = bar.indexOf(def.id);
      if (c.role !== role || slot < 0 || me.mp < def.mp || me.cooldowns[def.id] > 0) continue;
      const reaches = def.damage === 0 || !!def.projectile || role === 'gapClose' || dist <= def.range;
      if (reaches) return `slot${slot}`;
    }
    return null;
  }

  destroy(): void {}
}
