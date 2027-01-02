/**
 * The Bow's release, impact and ground effects and their sounds. Each skill has its own
 * palette and shape (bowLooks); in-flight trails are in bowTrails.
 */
import { camShake } from '../camera';
import { type Cue, play } from '../../audio/sound';
import type * as Phaser from 'phaser';
import { FLOOR_Y } from '../../config';
import type { GameEvent } from '../../core/types';
import { burr, chevron, type Look, lookOf, polygon, type Shape, shape, spike } from './bowLooks';
import type { FxKit } from './FxKit';

type Of<T extends GameEvent['type']> = Extract<GameEvent, { type: T }>;

const RELEASE: Record<string, Cue> = {
  pierce_shot: 'pierce', retrograde_shot: 'retrograde', bow_cross_fire_release: 'crossFire', snipe: 'snipe', volley: 'rain',
  satellite_arrow: 'launch', vertical_air: 'arrow', arrow_shot: 'arrow',
};

type G = Phaser.GameObjects.Graphics;

interface Stamp {
  life: number;
  /** End scale. */
  grow?: number;
  from?: number;
  /** Degrees turned over its life. */
  spin?: number;
  dark?: boolean;
}

/** Line art drawn once at (x, y), then scaled, turned and faded out. */
function stamp(kit: FxKit, x: number, y: number, draw: (g: G) => void, { life, grow = 1.4, from = 0.6, spin = 0, dark }: Stamp): void {
  const g = kit.scene.add.graphics().setPosition(x, y).setDepth(dark ? 28 : 29).setScale(from);
  if (!dark) g.setBlendMode('ADD');
  draw(g);
  kit.scene.tweens.add({
    targets: g, scale: grow, angle: spin, alpha: { from: 1, to: 0 }, duration: life, ease: 'Quad.out', onComplete: () => g.destroy(),
  });
}

/** A dark disc under an effect, so its colours don't wash into the arena. */
function backing(kit: FxKit, x: number, y: number, look: Look, radius: number, life: number): void {
  stamp(kit, x, y, (g) => g.fillStyle(look.shade, 0.55).fillCircle(0, 0, radius), { life, grow: 1.25, from: 0.8, dark: true });
}

interface Fly {
  kind: Shape;
  color: number;
  angle: number;
  reach: number;
  size: number;
  life: number;
  fall?: number;
  spin?: number;
}

/** One particle thrown out, slowing as it goes. */
function fly(kit: FxKit, x: number, y: number, { kind, color, angle, reach, size, life, fall = 0, spin = 0 }: Fly): void {
  const g = kit.scene.add.graphics().setDepth(29);
  shape(g, kind, 0, 0, 0, size + 2, lookOf(null).shade, 0.55);
  shape(g, kind, 0, 0, 0, size, color);
  const place = (t: number) => {
    const eased = 1 - (1 - t) ** 3;
    g.setPosition(x + Math.cos(angle) * reach * eased, y + Math.sin(angle) * reach * eased + fall * t * t)
      .setRotation(angle + spin * eased).setAlpha(1 - t * t).setScale(1 - t * 0.4);
  };
  place(0);
  kit.scene.tweens.addCounter({
    from: 0, to: 1, duration: life, onUpdate: (tween) => place(tween.getValue() ?? 1), onComplete: () => g.destroy(),
  });
}

/**
 * Resonance and dissonance together. An even fan in the skill's colour travels with the
 * shot; fewer, uneven pieces in the clashing colours break away the other way.
 */
function duet(kit: FxKit, x: number, y: number, heading: number, look: Look, count: number, reach: number, life = 340): void {
  for (let i = 0; i < count; i++) {
    const u = count > 1 ? i / (count - 1) - 0.5 : 0;
    fly(kit, x, y, { kind: look.mote, color: i % 2 ? look.core : look.edge, angle: heading + u * 1.7, reach: reach * (1 - Math.abs(u) * 0.5), size: 10, life });
  }
  for (let i = 0; i < Math.ceil(count * 0.7); i++) {
    const wild = ((i * 37) % 23) / 23;
    fly(kit, x, y, {
      kind: look.jag, color: i % 2 ? look.spark : look.accent, angle: heading + Math.PI + (wild - 0.5) * 2.8,
      reach: reach * (0.35 + wild * 0.8), size: 6 + ((i * 5) % 9), life: life * (0.7 + wild * 0.7), fall: 14 + wild * 30,
      spin: (i % 2 ? -1 : 1) * (2 + wild * 4),
    });
  }
}

/** A ring seen side on, standing across the line of flight, pushed forward. */
function wake(kit: FxKit, x: number, y: number, dir: number, color: number, height: number, ahead: number, life = 220): void {
  stamp(kit, x + dir * ahead, y, (g) => g.lineStyle(3, color, 1).strokeEllipse(0, 0, height * 0.3, height), { life, grow: 1.5, from: 0.4 });
}

/** Slices of a broken signal, lilac against acid green, where a decoy appears. */
export function bowDecoy(kit: FxKit, x: number, y: number): void {
  const look = lookOf('decoy_shot');
  play('decoy');
  backing(kit, x, y - 55, look, 44, 260);
  for (const [color, shift] of [[look.edge, -9], [look.accent, 9]]) {
    stamp(kit, x + shift, y - 55, (g) => {
      for (let i = 0; i < 9; i++) {
        const wide = 14 + ((i * 11) % 23);
        g.fillStyle(color, 0.8).fillRect(-wide + ((i * 7) % 13) - 6, -50 + i * 12, wide * 2, 3);
      }
    }, { life: 300, from: 1, grow: 1.15 });
  }
  stamp(kit, x, y - 55, (g) => { g.lineStyle(2, look.core, 1); polygon(g, 0, 0, 40, 6, 0, 1.5); }, { life: 280, grow: 1.35, spin: 20 });
}

export function bowCast(kit: FxKit, e: Of<'cast'>): void {
  const { x, y, dir } = e;
  const skill = e.src.skill;
  const look = lookOf(skill);
  const { edge, core, accent, spark } = look;
  const ahead = dir > 0 ? 0 : Math.PI;
  play((skill && RELEASE[skill]) || 'arrow');
  switch (skill) {
    case 'bow_cross_fire_release':
      backing(kit, x, y, look, 62, 260);
      // A four-point star in the skill's colour, with off-axis spikes clashing behind it.
      stamp(kit, x, y, (g) => {
        for (let i = 0; i < 4; i++) spike(g, 0, 0, (i * Math.PI) / 2, i % 2 ? 90 : 130, 9, edge);
        for (let i = 0; i < 4; i++) spike(g, 0, 0, (i * Math.PI) / 2, i % 2 ? 50 : 76, 4, core);
      }, { life: 280, grow: 1.3 });
      stamp(kit, x, y, (g) => {
        for (const a of [0.6, 2.35, 3.7, 5.5]) spike(g, 0, 0, a, 74 + a * 6, 5, accent);
      }, { life: 240, grow: 1.5, spin: -25 * dir });
      for (const [step, height] of [[30, 110], [70, 84], [116, 60]]) wake(kit, x, y, dir, step === 70 ? accent : edge, height, step, 200 + step);
      kit.flare(x, y, core, 1.8);
      kit.burst('sparks', x, y, dir, spark, 16);
      duet(kit, x, y, ahead, look, 11, 140, 420);
      camShake(kit.scene, 120, 0.005);
      break;
    case 'snipe':
      backing(kit, x, y, look, 30, 220);
      stamp(kit, x, y, (g) => {
        g.lineStyle(2, core, 1).strokeCircle(0, 0, 22);
        for (let i = 0; i < 4; i++) spike(g, 0, 0, (i * Math.PI) / 2, i % 2 ? 46 : 20, 2, core);
        g.lineStyle(2, accent, 1);
        burr(g, 0, 0, 26, 7, 0.3);
      }, { life: 200, grow: 1.6 });
      for (const step of [40, 100]) wake(kit, x, y, dir, core, 52, step, 180);
      duet(kit, x, y, ahead, look, 5, 90, 300);
      break;
    case 'pierce_shot':
      backing(kit, x, y, look, 26, 180);
      wake(kit, x, y, dir, edge, 70, 18);
      wake(kit, x, y, dir, accent, 46, 46, 180);
      for (const angle of [-18, 18]) kit.streak(x + dir * 16, y, dir, edge, 1.2, 0.8, angle, 140);
      kit.flare(x, y, core, 0.8);
      duet(kit, x + dir * 10, y, ahead, look, 7, 90);
      break;
    case 'retrograde_shot':
      backing(kit, x, y, look, 24, 180);
      // Force goes both ways: the arrow forward, the shooter back.
      stamp(kit, x - dir * 26, y, (g) => {
        g.lineStyle(4, accent, 1);
        for (const off of [0, -16, -32]) chevron(g, off * dir, 0, Math.PI - ahead, 18);
      }, { life: 260, grow: 1.3, from: 0.9 });
      wake(kit, x, y, dir, edge, 56, 14);
      duet(kit, x - dir * 16, y, ahead + Math.PI, look, 6, 80);
      kit.burst('puff', x - dir * 40, FLOOR_Y - 4, -dir, 0xb8a68a, 8);
      break;
    case 'volley':
      backing(kit, x, y - 34, look, 30, 200);
      stamp(kit, x, y - 40, (g) => {
        for (const [i, off] of [-22, 0, 22].entries()) {
          spike(g, off, 8, -Math.PI / 2 + off / 90, 70 - i * 6, 5, i === 1 ? core : edge);
          g.lineStyle(2, accent, 1);
          chevron(g, off * 1.4, -44 - i * 7, -Math.PI / 2 + off / 90, 12);
        }
      }, { life: 280, grow: 1.35 });
      duet(kit, x, y - 40, -Math.PI / 2, look, 7, 80, 420);
      break;
    case 'satellite_arrow':
      backing(kit, x, y - 40, look, 30, 240);
      kit.streak(x, y - 70, 1, edge, 3.6, 1.1, -90, 340);
      kit.streak(x, y - 50, 1, core, 2.4, 0.6, -90, 300);
      for (const [up, color] of [[24, edge], [62, accent], [104, edge]]) {
        stamp(kit, x, y - up, (g) => g.lineStyle(3, color, 1).strokeEllipse(0, 0, 54 - up / 4, 13), { life: 240 + up, grow: 1.6 });
      }
      kit.flare(x, y - 20, edge, 1.2);
      duet(kit, x, y - 60, -Math.PI / 2, look, 5, 100, 480);
      break;
    case 'vertical_air':
      stamp(kit, x, y, (g) => {
        g.lineStyle(3, edge, 1);
        polygon(g, 0, 0, 16, 3, ahead + 0.5);
        g.lineStyle(2, accent, 1);
        polygon(g, 0, 0, 22, 3, ahead);
      }, { life: 160, grow: 1.5, spin: 40 * dir });
      duet(kit, x, y, Math.atan2(0.5, dir), look, 4, 56, 260);
      break;
    default:
      stamp(kit, x, y, (g) => {
        g.lineStyle(2, edge, 1).strokeCircle(0, 0, 9);
        for (const a of [-0.5, 0.5]) spike(g, 0, 0, ahead + a, 24, 2, core);
      }, { life: 140 });
  }
}

/** Particles and their reach on impact. */
const IMPACT: Record<string, [number, number]> = {
  bow_cross_fire_release: [13, 150], snipe: [9, 120], pierce_shot: [9, 96], retrograde_shot: [8, 80],
  satellite_arrow: [7, 76], volley: [5, 52], vertical_air: [5, 56],
};

export function bowHit(kit: FxKit, e: Of<'hit'>): void {
  const { x, y, dir } = e;
  const look = lookOf(e.src.skill);
  const { edge, core, accent, spark } = look;
  const ahead = dir > 0 ? 0 : Math.PI;
  play('arrowHit');
  // Every arrow lands in the same two voices, sized to the shot.
  const [count, reach] = IMPACT[e.src.skill ?? ''] ?? [4, 40];
  duet(kit, x, y, ahead, look, count, reach, 300 + reach);
  switch (e.src.skill) {
    case 'pierce_shot':
      // Punches through: cones out of the far side, shards thrown back.
      backing(kit, x, y, look, 30, 200);
      stamp(kit, x, y, (g) => {
        g.lineStyle(4, edge, 1);
        for (const off of [20, 44, 68]) chevron(g, dir * off, 0, ahead, 30 - off / 5);
        for (const a of [-0.7, 0.7]) spike(g, 0, 0, ahead + Math.PI + a, 40, 4, accent);
      }, { life: 260, grow: 1.35 });
      kit.streak(x + dir * 30, y, dir, core, 2.4, 0.8, 0, 160);
      kit.burst('sparks', x + dir * 16, y, dir, edge, 10);
      break;
    case 'retrograde_shot':
      // The mark is stamped on: two diamonds turning against each other.
      backing(kit, x, y, look, 34, 260);
      stamp(kit, x, y, (g) => { g.lineStyle(4, edge, 1); polygon(g, 0, 0, 30, 4, 0); }, { life: 340, from: 1.7, grow: 0.8, spin: 90 });
      stamp(kit, x, y, (g) => { g.lineStyle(3, accent, 1); polygon(g, 0, 0, 40, 4, Math.PI / 4); }, { life: 300, spin: -90 });
      kit.burst('magic', x, y, dir, edge, 8);
      break;
    case 'bow_cross_fire_release':
      backing(kit, x, y, look, 72, 320);
      stamp(kit, x, y, (g) => {
        for (let i = 0; i < 4; i++) spike(g, 0, 0, Math.PI / 4 + (i * Math.PI) / 2, 140, 11, edge);
        for (let i = 0; i < 4; i++) spike(g, 0, 0, Math.PI / 4 + (i * Math.PI) / 2, 80, 4, core);
        g.lineStyle(3, edge, 1);
        polygon(g, 0, 0, 46, 4, 0);
      }, { life: 360, grow: 1.3, spin: 12 * dir });
      stamp(kit, x, y, (g) => { g.lineStyle(4, accent, 1); burr(g, 0, 0, 56, 9, 0.2); }, { life: 300, grow: 1.5, spin: -35 * dir });
      kit.burst('sparks', x, y, dir, spark, 20);
      kit.flare(x, y, core, 2);
      break;
    case 'snipe':
      // A lock closes, then cracks.
      backing(kit, x, y, look, 40, 280);
      stamp(kit, x, y, (g) => {
        g.lineStyle(2, core, 1).strokeCircle(0, 0, 30);
        for (let i = 0; i < 4; i++) spike(g, 0, 0, (i * Math.PI) / 2, 58, 2, core);
      }, { life: 260, from: 2, grow: 0.5, spin: 45 });
      stamp(kit, x, y, (g) => { g.lineStyle(3, accent, 1); burr(g, 0, 0, 40, 8, 0.1); }, { life: 320, grow: 1.6, from: 0.3 });
      kit.burst('debris', x, y, dir, 0x8fa0c0, 10);
      break;
    case 'satellite_arrow':
      stamp(kit, x, y, (g) => {
        g.lineStyle(3, edge, 1);
        polygon(g, 0, 0, 30, 6, 0);
        g.lineStyle(2, accent, 1);
        polygon(g, 0, 0, 40, 6, Math.PI / 6);
      }, { life: 260, spin: 30 });
      kit.burst('magic', x, y, dir, core, 6);
      break;
    case 'volley':
      stamp(kit, x, y - 16, (g) => {
        g.lineStyle(3, edge, 1);
        chevron(g, 0, 8, Math.PI / 2, 22);
        g.lineStyle(2, accent, 1);
        chevron(g, 0, -10, Math.PI / 2, 16);
      }, { life: 200 });
      kit.burst('splinters', x, y - 20, dir, core, 6);
      break;
    case 'vertical_air':
      backing(kit, x, y, look, 18, 160);
      stamp(kit, x, y, (g) => {
        for (let i = 0; i < 6; i++) spike(g, 0, 0, (i * Math.PI) / 3, 30, 4, i % 2 ? accent : edge);
      }, { life: 200, spin: 60 * dir });
      break;
    default:
      stamp(kit, x, y, (g) => {
        spike(g, 0, 0, ahead + 0.7, 28, 3, edge);
        spike(g, 0, 0, ahead - 0.7, 28, 3, edge);
        spike(g, 0, 0, ahead + Math.PI, 20, 2, accent);
      }, { life: 180 });
      kit.burst('splinters', x, y, dir, core, 5);
  }
}

/** A hit from above reaches the ground, whether or not anyone was there. */
export function bowDrop(kit: FxKit, e: Of<'drop'>): void {
  const look = lookOf(e.src.skill);
  const { edge, core, accent } = look;
  duet(kit, e.x, FLOOR_Y - 10, -Math.PI / 2, look, e.src.skill === 'satellite_arrow' ? 7 : 4, e.src.skill === 'satellite_arrow' ? 96 : 52, 420);
  if (e.src.skill === 'satellite_arrow') {
    play('starfall');
    // Blue shade, gold shaft, white core: the pillar stands out against the sky.
    // A narrow blue fringe either side keeps the shaft gold.
    for (const side of [-11, 11]) kit.streak(e.x + side, e.y - 190, 1, accent, 7.2, 1.4, 90, 280);
    kit.streak(e.x, e.y - 190, 1, edge, 7, 4, 90, 260);
    kit.streak(e.x, e.y - 190, 1, core, 6.4, 0.8, 90, 180);
    for (const [up, wide] of [[8, 1], [70, 0.6], [140, 0.4]]) {
      stamp(kit, e.x, e.y - up, (g) => {
        g.lineStyle(3, up === 70 ? accent : edge, 1).strokeEllipse(0, 0, e.radius * 2 * wide, e.radius * 0.5 * wide);
      }, { life: 260 + up, grow: 1.7 });
    }
    stamp(kit, e.x, e.y - 8, (g) => {
      for (let i = 0; i < 7; i++) spike(g, 0, 0, Math.PI + (i * Math.PI) / 6, i % 2 ? 40 : 70, 4, i % 2 ? core : edge);
    }, { life: 240 });
    kit.burst('magic', e.x, e.y - 12, 1, core, 10);
    return;
  }
  play('rainLand');
  stamp(kit, e.x, FLOOR_Y - 2, (g) => {
    g.lineStyle(3, accent, 1).strokeEllipse(0, 0, e.radius * 1.5, 22);
    for (const off of [-0.5, 0, 0.5]) spike(g, e.radius * off, 0, -Math.PI / 2 + off, 26, 3, edge);
  }, { life: 220, grow: 1.3 });
  for (const off of [-0.7, -0.2, 0.3, 0.75]) {
    kit.burst('puff', e.x + e.radius * off, FLOOR_Y - 4, 1, 0xb8a68a, 2);
    // Arrows stick in the ground for a moment.
    const arrow = kit.image(e.x + e.radius * off, FLOOR_Y - 14, 'arrow', edge, false).setDepth(9).setAngle(84 + off * 8).setScale(0.7);
    kit.fade(arrow, 500, { ease: 'Cubic.in' });
  }
}
