/** Which cue a combat event makes. Marksman and sidearm arrows are voiced where they are drawn. */
import type { ClassId, GameEvent } from '../core/types';
import { hitWeight, Weight } from '../data/weight';
import { asBow } from '../render/fx/bowLooks';
import { type Cue, play } from './sound';

type Voiced = Exclude<ClassId, 'bowgun' | 'marksman'>;

const SWING: Record<Voiced, Cue> = {
  katana: 'swingBlade', sword: 'swingBlade', twohand: 'swingHeavy', halberd: 'swingPole', knuckle: 'swingFist', mage: 'swingStaff',
};
const HIT: Record<Voiced, Cue> = {
  katana: 'hitBlade', sword: 'hitBlade', twohand: 'hitHeavy', halberd: 'hitPole', knuckle: 'hitFist', mage: 'hitMagic',
};

const voiced = (cls: ClassId): cls is Voiced => cls !== 'bowgun' && cls !== 'marksman';
const bend = () => 0.94 + Math.random() * 0.12;

/** The cues for one event, in the order they are played. */
export function cuesFor(e: GameEvent): Cue[] {
  if (e.type === 'block') return ['block'];
  if (e.type === 'deflect') return ['deflect'];
  if (e.type === 'break') return ['guardBreak'];
  if (e.type === 'slash') return voiced(e.src.cls) ? [SWING[e.src.cls]] : [];
  // A few sidearm skills are drawn, and voiced, as arrows.
  if (e.type !== 'hit' || e.src.cls === 'marksman' || asBow(e.src.cls, e.src.skill)) return [];
  const weight = hitWeight(e.src, e.more);
  // The Bowgun's bolts have no cue of their own where they are drawn.
  const cues: Cue[] = [e.src.cls === 'bowgun' ? 'arrowHit' : HIT[e.src.cls]];
  if (weight >= Weight.Heavy) cues.push('body');
  if (weight === Weight.Finisher) cues.push('tail');
  return cues;
}

export function combatSound(e: GameEvent): void {
  for (const cue of cuesFor(e)) play(cue, bend());
}
