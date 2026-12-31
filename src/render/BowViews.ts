/**
 * What the Bow leaves in the arena: warning markers, falling arrows, aim lines, charge
 * pips, the mark on a foe and the decoy. Drawn from match state every frame, so hit-stop
 * freezes it and an interrupt removes it. Outlines only, so fighters stay visible.
 */
import { asBow } from './fx/bowLooks';
import * as Phaser from 'phaser';
import { play } from '../audio/sound';
import { FLOOR_Y } from '../config';
import type { ActiveSkill } from '../core/Fighter';
import { chargeLevel, type Decoy, type Match } from '../core/Match';
import { SKILLS } from '../data/skills';
import { lookFor } from '../core/session';
import { themeFor } from '../data/fx';
import { paint } from '../textures/paint';
import { readyPose } from './animation';
import { autoAttack } from './bow';
import { chevron, lookOf, polygon, shape, spike } from './fx/bowLooks';
import { BowTrails } from './fx/bowTrails';
import { buildRig, type Rig } from './rig';

export class BowViews {
  private readonly ground: Phaser.GameObjects.Graphics;
  private readonly over: Phaser.GameObjects.Graphics;
  private readonly decoys = new Map<Decoy, Rig>();
  private readonly seen: (ActiveSkill | null)[] = [null, null];
  private shots = new WeakSet<object>();
  private readonly trails: BowTrails;

  constructor(private readonly scene: Phaser.Scene) {
    this.ground = scene.add.graphics().setDepth(9);
    this.over = scene.add.graphics().setDepth(14);
    this.trails = new BowTrails(scene);
  }

  sync(match: Match, frame: number): void {
    const ground = this.ground.clear();
    const over = this.over.clear();
    this.syncDecoys(match, frame);
    this.trails.sync(match, frame);
    for (const f of match.fighters) {
      const borrowed = asBow(f.def.id, f.action?.def.id) ?? asBow(f.def.id, f.charging?.id);
      if (f.def.id !== 'marksman' && !borrowed) continue;
      const a = f.action;
      const id = a ? (asBow(f.def.id, a.def.id) ?? a.def.id) : '';
      if (a !== this.seen[f.id]) {
        this.seen[f.id] = a;
        if (a) this.anticipate(id);
      }
      if (f.hp <= 0) continue;
      const hand = { x: f.x + f.facing * 30, y: f.y - 62 };
      if (a) this.aim({ ...a, def: { ...a.def, id } } as typeof a, f.x, f.y, f.facing, hand, frame);
      const load = f.charging && (f.def.id === 'marksman' || asBow(f.def.id, f.charging.id)) ? f.charging : null;
      if (load) {
        const levels = SKILLS[load.id].charged!.levels;
        const level = chargeLevel(f);
        const { edge, core } = themeFor('marksman', f.id, 'bow_cross_fire');
        // One pip per level over the head; the next one fills as it charges. Grey once stopped.
        for (let i = 0; i < levels.length; i++) {
          const x = f.x - 16 + i * 16;
          const y = f.y - 138;
          over.lineStyle(2, load.stopped ? 0x99a0a8 : edge, 0.9).strokeCircle(x, y, 5);
          if (i < level) over.fillStyle(load.stopped ? 0x99a0a8 : core, 1).fillCircle(x, y, 4);
          else if (i === level && !load.stopped) {
            const from = i ? levels[i - 1] : 0;
            over.fillStyle(edge, 0.6).fillCircle(x, y, 4 * ((load.frames - from) / (levels[i] - from)));
          }
        }
        // One arc per level round the bow hand, neighbours turning against each other.
        const { accent } = lookOf('bow_cross_fire');
        for (let i = 0; i < level; i++) {
          const turn = (frame / 14) * (i % 2 ? -1 : 1) + i;
          over.lineStyle(3, load.stopped ? 0x99a0a8 : i % 2 ? accent : edge, 0.9);
          for (const half of [0, Math.PI]) over.beginPath().arc(hand.x, hand.y, 11 + i * 6, turn + half, turn + half + 1.9).strokePath();
        }
        // Ground rings, one per level.
        for (let i = 0; i <= level && !load.stopped; i++) {
          ground.lineStyle(2, edge, 0.55 - i * 0.1).strokeEllipse(f.x, FLOOR_Y, 56 + i * 24 + Math.sin(frame / 8 + i) * 3, 12 + i * 4);
        }
      }
    }
    for (const f of match.fighters) {
      if (f.marked <= 0 || f.hp <= 0) continue;
      // Retrograde's mark: a diamond that blinks out in its last second.
      if (f.marked < 60 && frame % 10 < 5) continue;
      const [x, y] = [f.x, f.y - 152];
      over.lineStyle(2, 0xd8ff6a, 0.95).strokePoints([
        { x, y: y - 9 }, { x: x + 7, y }, { x, y: y + 9 }, { x: x - 7, y }, { x, y: y - 9 },
      ] as Phaser.Math.Vector2[]);
      over.fillStyle(0xd8ff6a, 0.95).fillCircle(x, y, 2);
    }
    this.drawDrops(match, frame);
    for (const p of match.projectiles) {
      if (!p.light || this.shots.has(p)) continue;
      this.shots.add(p);
      play('decoyShot');
    }
  }

  /** The sound of getting ready. */
  private anticipate(skill: string): void {
    if (skill === 'snipe') play('heartbeat');
    else if (skill === 'bow_cross_fire_release') play('longDraw');
    else if (skill === 'vertical_air') play('leap');
    else if (skill === 'bow_arrow' || skill === 'pierce_shot' || skill === 'retrograde_shot' || skill === 'volley'
      || skill === 'satellite_arrow') play('draw');
  }

  /** What shows during a startup, so the foe can read it: energy gathering, one shape per skill. */
  private aim(a: ActiveSkill, x: number, y: number, facing: number, hand: { x: number; y: number }, frame: number): void {
    const t = a.frame / Math.max(1, a.def.startup);
    if (t >= 1) return;
    const g = this.over;
    const { edge, core, accent, shade, spark, mote, jag } = lookOf(a.def.id);
    const ahead = facing > 0 ? 0 : Math.PI;
    const tip = { x: hand.x + facing * 16, y: hand.y };
    /**
     * Energy pulled in to a point. The skill's own motes arrive in step on an even spiral;
     * a few jagged ones in the clashing colours jitter in against the turn.
     */
    const gather = (cx: number, cy: number, reach: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const phase = 1 - ((frame * 0.05 + i / count) % 1);
        const angle = (i * Math.PI * 2) / count + phase * 1.6;
        const r = reach * phase + 6;
        shape(g, mote, cx + Math.cos(angle) * r, cy + Math.sin(angle) * r, angle + Math.PI, 3.5 + 4 * phase, i % 2 ? edge : core, 0.4 + 0.6 * t);
      }
      for (let i = 0; i < Math.ceil(count / 2); i++) {
        const step = (frame >> 2) * 7 + i * 13;
        const angle = -frame * 0.04 + i * 2.6 + (step % 5) * 0.18;
        const r = reach * (0.55 + (step % 9) / 14);
        shape(g, jag, cx + Math.cos(angle) * r, cy + Math.sin(angle) * r, angle + (step % 7), 4 + (step % 5), i % 2 ? spark : accent, 0.35 + 0.65 * t);
      }
    };
    switch (a.def.id) {
      case 'pierce_shot':
        gather(tip.x, tip.y, 46, 9);
        g.lineStyle(3, core, t);
        chevron(g, tip.x + facing * 16, tip.y, ahead, 8 + 14 * t);
        break;
      case 'retrograde_shot':
        // Arrows of force already pointing the way the body will go.
        g.lineStyle(3, accent, 0.4 + 0.6 * t);
        for (let i = 0; i < 3; i++) chevron(g, x - facing * (30 + i * 14 + ((frame % 8) * 14) / 8), FLOOR_Y - 14, ahead + Math.PI, 10);
        gather(tip.x, tip.y, 34, 7);
        break;
      case 'snipe': {
        g.lineStyle(3, shade, 0.5).lineBetween(tip.x, tip.y, facing > 0 ? 1024 : 0, tip.y);
        g.lineStyle(1, accent, 0.35 + 0.65 * t).lineBetween(tip.x, tip.y, facing > 0 ? 1024 : 0, tip.y);
        const [dx, r] = [x + facing * (60 + 320 * t), 18 - 10 * t];
        g.lineStyle(2, accent, 0.95).strokeCircle(dx, tip.y, r);
        for (let i = 0; i < 4; i++) spike(g, dx, tip.y, frame / 12 + (i * Math.PI) / 2, r + 8, 2, core);
        break;
      }
      case 'volley':
        g.lineStyle(3, edge, 0.4 + 0.6 * t);
        for (let i = 0; i < 3; i++) chevron(g, x, y - 118 - i * 15 - (frame % 10), -Math.PI / 2, 8 + 7 * t - i);
        gather(x + facing * 16, y - 96, 44, 8);
        break;
      case 'satellite_arrow': {
        const [cx, cy] = [x + facing * 6, y - 108];
        for (const [i, color] of [edge, accent].entries()) {
          g.lineStyle(2, color, 0.9).strokeEllipse(cx, cy - i * 14, (48 - i * 12) * (0.5 + t), 12);
          const turn = frame / 7 + i * Math.PI;
          g.fillStyle(core, 1).fillCircle(cx + Math.cos(turn) * (24 - i * 6) * (0.5 + t), cy - i * 14 + Math.sin(turn) * 6, 3);
        }
        break;
      }
      case 'decoy_shot':
        // Scan lines building a body where the decoy will stand.
        for (let i = 0; i < 12 * t; i++) {
          const jitter = ((i * 7 + (frame >> 2)) % 5) * 4 - 8;
          g.lineStyle(3, i % 4 === 0 ? accent : edge, 0.8).lineBetween(x + facing * 60 - 18 + jitter, FLOOR_Y - i * 9, x + facing * 60 + 18 + jitter, FLOOR_Y - i * 9);
        }
        break;
      case 'vertical_air':
        for (let i = 0; i < 3; i++) {
          g.lineStyle(3, i === 1 ? accent : edge, 0.9).strokeEllipse(x, FLOOR_Y - i * 16 * t, 64 - i * 16, 14 - i * 3);
        }
        break;
      case 'bow_cross_fire_release': {
        g.lineStyle(8, shade, 0.5 * t).lineBetween(tip.x, tip.y, facing > 0 ? 1024 : 0, tip.y);
        g.lineStyle(2, edge, 0.2 + 0.6 * t).lineBetween(tip.x, tip.y, facing > 0 ? 1024 : 0, tip.y);
        // Behind the bow: a dark plate, a mint glyph ring turning one way, a red square the other.
        const [cx, cy, r] = [x - facing * 8, y - 62, 32 + 26 * t];
        g.fillStyle(shade, 0.4).fillCircle(cx, cy, r);
        g.lineStyle(3, edge, 0.95).strokeCircle(cx, cy, r);
        g.lineStyle(1, core, 0.7).strokeCircle(cx, cy, r * 0.68);
        g.lineStyle(2, accent, 0.95);
        polygon(g, cx, cy, r * 1.22, 4, -frame / 16);
        for (let i = 0; i < 8; i++) {
          const turn = frame / 20 + (i * Math.PI) / 4;
          const [px, py] = [cx + Math.cos(turn) * r, cy + Math.sin(turn) * r];
          g.lineStyle(2, core, 0.9).strokeRect(px - 4, py - 4, 8, 8);
        }
        gather(tip.x, tip.y, 56, 11);
        break;
      }
    }
  }

  private drawDrops(match: Match, frame: number): void {
    const g = this.ground;
    const rain = new Set<string>();
    for (const drop of match.drops) {
      const { edge } = themeFor('marksman', drop.owner, drop.def.id);
      const soon = drop.delay <= drop.warn;
      if (drop.def.id === 'satellite_arrow') {
        if (!soon) continue;
        const locked = drop.delay <= drop.lock;
        const size = drop.radius * (1 + Math.max(0, drop.delay - drop.lock) / 30);
        g.lineStyle(locked ? 4 : 2, locked ? 0xffffff : edge, 0.9).strokeEllipse(drop.x, FLOOR_Y, size * 2, size * 0.5);
        g.lineStyle(2, edge, 0.9).lineBetween(drop.x - size - 8, FLOOR_Y, drop.x - size + 8, FLOOR_Y)
          .lineBetween(drop.x + size - 8, FLOOR_Y, drop.x + size + 8, FLOOR_Y);
        if (locked) g.lineStyle(2, edge, 0.35).lineBetween(drop.x, 150, drop.x, FLOOR_Y);
        continue;
      }
      // Arrow Rain: one circle for the whole cast, then arrows on their way down.
      const key = `${drop.owner}:${drop.x}`;
      if (!rain.has(key)) {
        rain.add(key);
        g.fillStyle(edge, 0.08).fillEllipse(drop.x, FLOOR_Y, drop.radius * 2, 30);
        g.lineStyle(2, edge, 0.55 + 0.35 * Math.sin(frame / 4)).strokeEllipse(drop.x, FLOOR_Y, drop.radius * 2, 30);
      }
      if (drop.delay > 10) continue;
      for (const off of [-0.75, -0.3, 0.15, 0.6]) {
        const x = drop.x + drop.radius * off;
        const tip = FLOOR_Y - drop.delay * 30 - Math.abs(off) * 20;
        const { accent, shade } = lookOf(drop.def.id);
        this.over.lineStyle(7, shade, 0.55).lineBetween(x - 9, tip - 52, x, tip);
        this.over.lineStyle(2, accent, 0.9).lineBetween(x - 15, tip - 70, x - 8, tip - 40);
        this.over.lineStyle(3, edge, 0.95).lineBetween(x - 8, tip - 44, x, tip);
        this.over.fillStyle(0xffffff, 0.95).fillTriangle(x - 4, tip - 7, x + 2, tip - 8, x + 1, tip + 3);
      }
    }
  }

  private syncDecoys(match: Match, frame: number): void {
    const live = new Set(match.decoys);
    for (const [decoy, rig] of this.decoys) {
      if (live.has(decoy)) continue;
      rig.parts.destroy(true);
      this.decoys.delete(decoy);
    }
    for (const decoy of match.decoys) {
      let rig = this.decoys.get(decoy);
      if (!rig) {
        rig = buildRig(this.scene, 'marksman', lookFor(decoy.owner, 'marksman'));
        const { edge } = themeFor('marksman', decoy.owner, 'decoy_shot');
        for (const [img, , key] of rig.tinted) paint(img, key, edge, true);
        rig.parts.setDepth(9);
        this.decoys.set(decoy, rig);
      }
      // It draws as its next shot nears, and holds the release just after.
      const since = decoy.def.decoy!.interval - decoy.cooldown;
      const t = decoy.cooldown <= 14 ? 14 - decoy.cooldown : since + 14;
      rig.apply(autoAttack(t, 14, readyPose('marksman')).pose, frame);
      const fading = decoy.frames < 90 && frame % 10 < 5;
      rig.parts.setPosition(decoy.x, FLOOR_Y).setScale(decoy.facing, 1).setAlpha(fading ? 0.25 : 0.6);
      const { edge } = themeFor('marksman', decoy.owner, 'decoy_shot');
      // Scan lines crawling up it, with now and then a slice torn sideways.
      const { accent, shade } = lookOf('decoy_shot');
      this.ground.fillStyle(shade, 0.4).fillEllipse(decoy.x, FLOOR_Y, 62, 16);
      for (let i = 0; i < 4; i++) {
        const y = FLOOR_Y - ((frame + i * 24) % 96) - 4;
        this.over.lineStyle(2, i % 2 ? accent : edge, fading ? 0.3 : 0.75).lineBetween(decoy.x - 16, y, decoy.x + 16, y);
      }
      if (frame % 47 < 5) this.over.fillStyle(accent, 0.8).fillRect(decoy.x - 26 + (frame % 5) * 7, FLOOR_Y - 30 - (frame % 3) * 22, 30, 4);
      this.ground.lineStyle(2, edge, 0.7).strokeEllipse(decoy.x, FLOOR_Y, 56, 14);
      this.ground.lineStyle(3, edge, 0.9).lineBetween(decoy.x - 20, FLOOR_Y + 10, decoy.x - 20 + 40 * (decoy.frames / decoy.def.decoy!.frames), FLOOR_Y + 10);
    }
  }
}
