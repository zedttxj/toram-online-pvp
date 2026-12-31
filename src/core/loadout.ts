import { AI_COMBOS } from '../data/aiCombos';
import { KNIFE_COMBAT } from '../data/ampr';
import { CLASSES } from '../data/classes';
import { COMPATIBLE_SUBS } from '../data/compatibility';
import { SKILLS, SUPPORT_SKILLS } from '../data/skills';
import { SUBS } from '../data/subweapons';
import { TAGS } from '../data/tags';
import { cpCost, hasRepeatedSkill, MAX_CP, withinBudget, withoutRepeats } from './combo';
import type { ClassId, Combo, ComboConfig, Loadout, SubId, TagId } from './types';

export const HOTBAR_SIZE = 10;
export const MAX_COMBOS = 6;

/** 'none' is valid only for a class that can't equip anything. */
export const canEquip = (cls: ClassId, sub: SubId): boolean =>
  sub === 'none' ? COMPATIBLE_SUBS[cls].length === 0 : COMPATIBLE_SUBS[cls].includes(sub);

/** `sub` if the class can use it, otherwise the class's fallback. */
const resolveSub = (cls: ClassId, sub: SubId): SubId => (canEquip(cls, sub) ? sub : COMPATIBLE_SUBS[cls][0] ?? 'none');

export const hasPoisonSynergy = (cls: ClassId, sub: SubId): boolean => cls === 'sword' && sub === 'arrows';

const KATANA_EXTRA = ['triple_thrust', 'tenryu', 'kasumisetsu', 'garyou'];

/** The I skill, after synergies. */
export const specialSkill = (cls: ClassId, sub: SubId): string =>
  hasPoisonSynergy(cls, sub) ? 'poison_reception'
    : cls === 'bowgun' ? (sub === 'daggers' ? 'hunt_dagger' : sub === 'shield' ? 'hunt_shield' : 'hunt_arrow') : CLASSES[cls].skillI;

export function skillPool(cls: ClassId, sub: SubId): string[] {
  const subSkill = SUBS[sub].skill;
  const extra = SUBS[sub].extraSkills ?? [];
  const katana = cls === 'katana';
  const ids = [
    CLASSES[cls].skillU, ...(CLASSES[cls].extraSkills ?? []), specialSkill(cls, sub), ...(katana ? KATANA_EXTRA : []), ...(CLASSES[cls].subSkills?.[sub] ?? []), ...(subSkill ? [subSkill] : []), ...extra,
    // Triple Thrust already repositions, and the Katana needs the hotbar slot.
    ...SUPPORT_SKILLS.filter((id) => ((!katana && cls !== 'knuckle') || id !== 'shadow_step') && (cls !== 'bowgun' || id !== 'focus')),
  ];
  return ids.filter((id) => id in SKILLS);
}

const kitKey = (loadout: Loadout): string => `${loadout.cls}+${loadout.sub}`;

/** Everything that may sit on the hotbar. Knife Combat is a mode, so it is never in a combo. */
export const hotbarChoices = (loadout: Loadout): string[] => [
  ...skillPool(loadout.cls, loadout.sub), ...(SUBS[loadout.sub].knifeCombat ? [KNIFE_COMBAT] : []),
];

/** The first ten choices, except that Knife Combat always makes the cut: it has no key of its own. */
function defaultHotbar(loadout: Loadout): string[] {
  const benched = CLASSES[loadout.cls].benched ?? [];
  const first = CLASSES[loadout.cls].hotbarFirst ?? [];
  const all = hotbarChoices(loadout).filter((id) => !benched.includes(id));
  const choices = [...first.filter((id) => all.includes(id)), ...all.filter((id) => !first.includes(id))];
  return SUBS[loadout.sub].knifeCombat && choices.length > HOTBAR_SIZE
    ? [...choices.slice(0, HOTBAR_SIZE - 1), KNIFE_COMBAT]
    : choices;
}

/** The AI enters Knife Combat without a slot, so it keeps all ten slots for skills. */
export function aiLoadout(loadout: Loadout): Loadout {
  const combos = aiCombos(loadout.cls, loadout.sub);
  // Openers go on the bar first, so every combo can be started.
  const bar = [...new Set([...combos.map(openerOf), ...hotbarChoices(loadout)])].slice(0, HOTBAR_SIZE);
  return { ...loadout, combos, hotbars: { [kitKey(loadout)]: bar } };
}

/** The AI presets this kit can actually run, under the same rules as a player's. */
export function aiCombos(cls: ClassId, sub: SubId): ComboConfig[] {
  const pool = skillPool(cls, sub);
  const taken = new Set<string>();
  const combos: ComboConfig[] = [];
  for (const preset of AI_COMBOS[cls]) {
    const slots = preset.slots
      .map((entry) => entry.split(':'))
      .map(([skill, tag]) => ({ skill: skill === 'SUB' ? SUBS[sub].skill ?? '' : skill, tag: (tag ?? 'none') as TagId }))
      .filter((slot) => pool.includes(slot.skill));
    // A single skill left over isn't a combo.
    if (slots.length < 2 || !canOpenCombo(slots[0].skill) || taken.has(slots[0].skill)) continue;
    taken.add(slots[0].skill);
    slots[0].tag = 'none';
    combos.push({ id: combos.length + 1, enabled: true, role: preset.role, slots: withinBudget(withoutRepeats(slots)) });
  }
  return combos.slice(0, MAX_COMBOS);
}

/** The combat hotbar: the player's layout for this kit, or the default one. */
export function hotbar(loadout: Loadout): (string | null)[] {
  const choices = hotbarChoices(loadout);
  const layout = loadout.hotbars?.[kitKey(loadout)] ?? defaultHotbar(loadout);
  return Array.from({ length: HOTBAR_SIZE }, (_, i) => {
    const id = layout[i];
    return id && choices.includes(id) && layout.indexOf(id) === i ? id : null;
  });
}

/** Puts `skill` in a slot (null empties it). A skill already on the bar swaps places. */
export function setHotbarSlot(loadout: Loadout, slot: number, skill: string | null): Loadout {
  const bar = hotbar(loadout);
  const from = skill ? bar.indexOf(skill) : -1;
  if (from >= 0) bar[from] = bar[slot];
  bar[slot] = skill;
  return { ...loadout, hotbars: { ...loadout.hotbars, [kitKey(loadout)]: bar } };
}

export function resetHotbar(loadout: Loadout): Loadout {
  const hotbars = { ...loadout.hotbars };
  delete hotbars[kitKey(loadout)];
  return { ...loadout, hotbars };
}

export function defaultCombos(cls: ClassId, sub: SubId): ComboConfig[] {
  // The order seen in the Toram footage: Slide in, Rush, Geyser Kick, Goliath Punch.
  if (cls === 'knuckle') {
    const chain = (...ids: string[]) => ids.map((skill) => ({ skill, tag: 'none' as const }));
    return [
      { id: 1, enabled: true, slots: chain('slide', 'rush', 'geyser_kick', 'goliath_punch') },
      { id: 2, enabled: true, slots: chain('shell_break', 'triple_kick') },
    ];
  }
  const u = CLASSES[cls].skillU;
  // A default combo shouldn't fire a half-charged Magic Cannon by itself.
  const special = cls === 'mage' ? 'magic_lances' : specialSkill(cls, sub);
  const subSkill = SUBS[sub].skill;
  const fallback = cls === 'katana' ? 'tenryu' : 'shadow_step';
  // The finisher: the sub-weapon's skill, or else another attack this kit has.
  const third = [subSkill, ...skillPool(cls, sub)].find((id) => id && id !== u && id !== special && SKILLS[id].damage > 0);
  return [
    {
      id: 1,
      enabled: true,
      slots: [{ skill: u, tag: 'none' }, { skill: special, tag: 'consecutive' }, { skill: third!, tag: 'smite' }],
    },
    { id: 2, enabled: true, slots: [{ skill: subSkill ?? fallback, tag: 'none' }, { skill: u, tag: 'bloodsucker' }] },
  ];
}

const openerOf = (combo: ComboConfig): string => combo.slots[0].skill;

/** The one opener rule. Combat and every combo edit go through it. */
export const canOpenCombo = (skill: string): boolean => SKILLS[skill]?.comboOpener === 'allowed';

/** True if a saved combo's opener is prohibited: it is kept as saved but never runs. */
export const openerBlocked = (combo: ComboConfig): boolean => !canOpenCombo(openerOf(combo));

/**
 * The combo that using `skill` runs, or null to use the skill on its own.
 * Independent of array order: the lowest id wins.
 */
export function activeCombo(loadout: Loadout, skill: string): ComboConfig | null {
  if (!canOpenCombo(skill) || !skillPool(loadout.cls, loadout.sub).includes(skill)) return null;
  return loadout.combos
    .filter((c) => c.enabled && c.slots.length > 0 && openerOf(c) === skill)
    .reduce<ComboConfig | null>((best, c) => (!best || c.id < best.id ? c : best), null);
}

/** Follow-up slots the current kit can't use are skipped, but stay saved. */
export function usableSlots(loadout: Loadout, combo: ComboConfig): Combo {
  const pool = skillPool(loadout.cls, loadout.sub);
  // Combat reads combos through here, so the rules hold even for one never sanitized.
  return withinBudget(withoutRepeats(combo.slots.filter((slot) => pool.includes(slot.skill))));
}

/** Enabling a combo disables every other combo with the same opener. */
export function setComboEnabled(loadout: Loadout, id: number, enabled: boolean): Loadout {
  const target = loadout.combos.find((c) => c.id === id);
  if (!target || (enabled && openerBlocked(target))) return loadout;
  const combos = loadout.combos.map((c) => {
    if (c.id === id) return { ...c, enabled };
    return enabled && openerOf(c) === openerOf(target) ? { ...c, enabled: false } : c;
  });
  return sanitize({ ...loadout, combos });
}

/**
 * Edits a combo's skills. If its opener moves onto one that another enabled combo
 * already owns, the edited combo is switched off, so editing never disables others.
 */
export function setComboSlots(loadout: Loadout, id: number, slots: Combo): Loadout {
  const target = loadout.combos.find((c) => c.id === id);
  if (!target || !slots.length || hasRepeatedSkill(slots) || cpCost(slots) > MAX_CP) return loadout;
  // A prohibited opener can't be chosen. One saved earlier may stay while follow-ups are edited.
  if (slots[0].skill !== openerOf(target) && !canOpenCombo(slots[0].skill)) return loadout;
  const taken = loadout.combos.some((c) => c.id !== id && c.enabled && openerOf(c) === slots[0].skill);
  const combos = loadout.combos.map((c) => (c.id === id ? { ...c, slots, enabled: c.enabled && !taken } : c));
  return sanitize({ ...loadout, combos });
}

/** New combos start disabled, so adding one never changes what a skill does. */
export function addCombo(loadout: Loadout): Loadout {
  const opener = skillPool(loadout.cls, loadout.sub).find(canOpenCombo);
  if (loadout.combos.length >= MAX_COMBOS || !opener) return loadout;
  const id = Math.max(0, ...loadout.combos.map((c) => c.id)) + 1;
  const combo: ComboConfig = { id, enabled: false, slots: [{ skill: opener, tag: 'none' }] };
  return sanitize({ ...loadout, combos: [...loadout.combos, combo] });
}

export const removeCombo = (loadout: Loadout, id: number): Loadout =>
  sanitize({ ...loadout, combos: loadout.combos.filter((c) => c.id !== id) });

/** Enforces every loadout rule. Run on each edit and again at match start. */
export function sanitize(input: Loadout): Loadout {
  const cls = input.cls;
  const sub = resolveSub(cls, input.sub);
  const combos = input.combos
    .filter((c) => c.slots.length > 0 && c.slots[0].skill in SKILLS)
    .slice(0, MAX_COMBOS)
    .map((c) => ({
      id: c.id,
      enabled: c.enabled,
      slots: withinBudget(withoutRepeats(c.slots.filter((slot) => slot.skill in SKILLS))
        .map((slot, i) => ({ skill: slot.skill, tag: i > 0 && slot.tag in TAGS ? slot.tag : ('none' as const) }))),
      ...(c.role ? { role: c.role } : {}),
    }));
  // One enabled combo per opener: the lowest id keeps it.
  const owned = new Set<string>();
  for (const c of [...combos].sort((a, b) => a.id - b.id)) {
    if (!c.enabled) continue;
    if (owned.has(openerOf(c))) c.enabled = false;
    else owned.add(openerOf(c));
  }
  return {
    cls, sub, combos, ...(input.hotbars ? { hotbars: input.hotbars } : {}), ...(input.equipment ? { equipment: input.equipment } : {}),
  };
}

/**
 * Switches class or sub-weapon. Edited or disabled combos are kept as saved;
 * untouched defaults are swapped, in place, for the new kit's defaults.
 */
export function changeKit(loadout: Loadout, patch: Partial<Pick<Loadout, 'cls' | 'sub'>>): Loadout {
  // Picking an incompatible sub-weapon keeps the current equipment.
  if (patch.sub && !canEquip(patch.cls ?? loadout.cls, patch.sub)) return loadout;
  const next = sanitize({ ...loadout, ...patch });
  if (next.cls === loadout.cls && next.sub === loadout.sub) return next;
  const oldDefaults = defaultCombos(loadout.cls, loadout.sub);
  const fresh = defaultCombos(next.cls, next.sub);
  const defaultIndex = (c: ComboConfig): number =>
    oldDefaults.findIndex((d) => c.enabled && JSON.stringify(c.slots) === JSON.stringify(d.slots));
  // The player's own enabled combos keep their openers.
  const owned = new Set(next.combos.filter((c) => c.enabled && defaultIndex(c) < 0).map(openerOf));
  const combos = next.combos.map((c) => {
    const i = defaultIndex(c);
    if (i < 0) return c;
    return { id: c.id, enabled: !owned.has(fresh[i].slots[0].skill), slots: fresh[i].slots };
  });
  return sanitize({ ...next, combos });
}

export const makeLoadout = (cls: ClassId, sub: SubId): Loadout =>
  sanitize({ cls, sub, combos: defaultCombos(cls, resolveSub(cls, sub)) });
