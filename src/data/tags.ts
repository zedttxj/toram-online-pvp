import type { TagId } from '../core/types';

export interface TagDef {
  id: TagId;
  label: string;
  color: string;
  desc: string;
}

/** Rules live in core/combo.ts; sources and differences from Toram in docs/combo-system.md. */
export const TAGS: Record<TagId, TagDef> = {
  none: { id: 'none', label: '-', color: '#ffffff', desc: 'No tag (costs no CP).' },
  consecutive: {
    id: 'consecutive', label: 'CONSECUTIVE', color: '#ffd166',
    desc: '-10 MP per place after the opener. -10% damage per Consecutive used so far.',
  },
  save: {
    id: 'save', label: 'SAVE', color: '#9fe3ff',
    desc: 'Banks its MP cost for later skills. -80% damage, then -60/-40/-20%. Leftover is charged to the last skill.',
  },
  smite: { id: 'smite', label: 'SMITE', color: '#ff5d5d', desc: '+50% damage; the next skill -50%. Works once per combo.' },
  swift: { id: 'swift', label: 'SWIFT', color: '#8cff9a', desc: '50% faster motion. Not cast time; not dashes, blinks or parries.' },
  mindseye: {
    id: 'mindseye', label: 'MIND EYE', color: '#c9a2ff',
    desc: 'Ignores Auto-Guard. Ends the combo if the foe is immune to the interrupt this skill causes.',
  },
  tenacity: { id: 'tenacity', label: 'TENACITY', color: '#ff9a3c', desc: 'Short of MP? Pay 10% max HP per 10 MP missing.' },
  invincible: {
    id: 'invincible', label: 'INVINCIBLE', color: '#fff3a0',
    desc: '10% per place: 2s invincibility after the skill. First one in a combo only.',
  },
  tough: { id: 'tough', label: 'TOUGH', color: '#b0b8ff', desc: '-30% damage taken during this skill and the next.' },
  bloodsucker: {
    id: 'bloodsucker', label: 'BLOODSUCKER', color: '#ff4d8d',
    desc: 'Heals (place-1)% of damage. Used again within 10s: pays HP for more damage.',
  },
};
export const TAG_IDS = Object.keys(TAGS) as TagId[];
