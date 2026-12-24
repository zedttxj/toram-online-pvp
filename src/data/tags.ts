import type { TagId } from '../core/types';

export interface TagMods {
  damage: number;
  mp: number;
  lifesteal: number;
  invincible: boolean;
  /** Extra recovery frames if the skill whiffs or is blocked. */
  punishFrames: number;
}
export interface TagDef {
  id: TagId;
  label: string;
  color: string;
  desc: string;
  /** index is the 0-based combo position (1 = Slot 2). */
  mods: (index: number) => TagMods;
}

const plain: TagMods = { damage: 1, mp: 1, lifesteal: 0, invincible: false, punishFrames: 0 };

export const TAGS: Record<TagId, TagDef> = {
  none: { id: 'none', label: '-', color: '#ffffff', desc: 'No modifier.', mods: () => plain },
  save: {
    id: 'save', label: 'SAVE', color: '#9fe3ff', desc: '0 MP. Slot 2 deals 0%, Slot 3 deals 10%.',
    mods: (i) => ({ ...plain, mp: 0, damage: i <= 1 ? 0 : 0.1 }),
  },
  consecutive: {
    id: 'consecutive', label: 'CONSECUTIVE', color: '#ffd166',
    desc: 'Per depth: -10% damage, -25% MP (Slot 3: -20% / -50%).',
    mods: (i) => ({ ...plain, damage: Math.max(0.5, 1 - 0.1 * i), mp: Math.max(0.2, 1 - 0.25 * i) }),
  },
  smite: {
    id: 'smite', label: 'SMITE!', color: '#ff5d5d', desc: '+50% damage, +50% MP. +24f endlag on whiff/block.',
    mods: () => ({ ...plain, damage: 1.5, mp: 1.5, punishFrames: 24 }),
  },
  blood: {
    id: 'blood', label: 'BLOOD', color: '#ff4d8d', desc: 'Heal 35% of this skill\'s direct damage.',
    mods: () => ({ ...plain, lifesteal: 0.35 }),
  },
  invincible: {
    id: 'invincible', label: 'INVINCIBLE', color: '#fff3a0', desc: 'I-frames for the whole skill.',
    mods: () => ({ ...plain, invincible: true }),
  },
};
export const TAG_IDS = Object.keys(TAGS) as TagId[];
