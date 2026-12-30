import { cpCost, MAX_CP } from '../../core/combo';
import { keyLabel } from '../../core/keybindings';
import {
  addCombo, canOpenCombo, hasPoisonSynergy, hotbar, HOTBAR_SIZE, hotbarChoices, MAX_COMBOS, openerBlocked, removeCombo,
  resetHotbar, setComboEnabled, setComboSlots, setHotbarSlot, skillPool,
} from '../../core/loadout';
import { savePlayerHotbars, session } from '../../core/session';
import type { ComboSlot, Loadout, TagId } from '../../core/types';
import { CLASSES } from '../../data/classes';
import { SKILLS } from '../../data/skills';
import { SUBS } from '../../data/subweapons';
import { TAGS, TAG_IDS } from '../../data/tags';
import type { Menu, View } from '../context';
import { button, h, panel, row } from '../dom';
import { skillIcon } from '../icons';
import { pick } from '../picker';
import { playerStage } from './main';

/** Knife Combat is a hotbar entry without a skill definition of its own. */
const skillName = (id: string): string => SKILLS[id]?.name ?? 'Knife Combat';

function list(m: Menu): [Node, Node] {
  const loadout = session.player;
  const cls = CLASSES[loadout.cls];
  const pool = skillPool(loadout.cls, loadout.sub);
  const id = m.ui.skill && pool.includes(m.ui.skill) ? m.ui.skill : pool[0];
  const s = SKILLS[id];
  const grid = panel(`${cls.name} + ${SUBS[loadout.sub].name}`, h('div', { class: 'gems' }, pool.map((skill, i) => {
    const el = button(SKILLS[skill].name, {
      key: `skill-${skill}`, cls: 'gem', icon: skillIcon(skill), selected: skill === id,
      label: `${SKILLS[skill].name}, ${SKILLS[skill].spendsAll ? 'all' : SKILLS[skill].mp} MP`,
      onClick: () => {
        m.ui.skill = skill;
        // The character shows the move.
        m.perform(skill);
      },
    });
    el.style.setProperty('--i', String(i));
    return el;
  })));
  const detail = panel(s.name,
    h('div', { class: 'chip' }, skillIcon(id), h('span', { class: 'tag' }, s.spendsAll ? `All MP (min ${s.mp})` : `${s.mp} MP`),
      h('span', { class: 'tag' }, canOpenCombo(id) ? 'OPENER OK' : 'NOT A COMBO OPENER')),
    h('p', {}, s.desc),
    h('div', { class: 'frames' },
      row('Damage', s.damage ? `${s.damage} × ${s.projectile?.count ?? s.hits}${s.echo ? ` + ${s.echo.damage}` : ''}` : 'support'),
      row('Range', s.range), row('Frames', `${s.startup} / ${s.active} / ${s.recovery}`),
      s.invulnerableUntil ? row('Invincible', `f${(s.invulnerableFrom ?? 0) + 1}-${s.invulnerableUntil}`) : null,
      s.deflect ? row('Deflect', `f${s.deflect.from + 1}-${s.deflect.to}`) : null,
      s.teleportAt !== undefined ? row('Teleport', `f${s.teleportAt}`) : null),
    button('Show the move', { key: 'show', onClick: () => m.perform(id) }),
    h('h2', { class: 'later' }, 'Synergies and guard rules'),
    h('p', { class: 'note' }, `Dual Sword: Sword class + Sub Sword only.${loadout.sub === 'dualsword' ? ' (ACTIVE)' : ''}`),
    h('p', { class: 'note' }, `Poison Death Reception: Sword + Arrows replaces Arcane Cross on I.${hasPoisonSynergy(loadout.cls, loadout.sub) ? ' (ACTIVE)' : ''}`),
    h('p', { class: 'note' }, 'Zantei Settetsu: Katana only, nullifies one hit in its first 0.5s and counters with Armor Break.'),
    h('p', { class: 'note' }, `Block: ${cls.guard ? `hold B, ${Math.round(cls.guard.reduction * 100)}% less damage, spends the Guard gauge.` : 'this class cannot.'} Auto-Guard: ${
      cls.autoGuard ? `${Math.round(cls.autoGuard.chance * 100)}% chance, -${Math.round(cls.autoGuard.reduction * 100)}%` : 'none'}.`));
  return [grid, detail];
}

function manager(m: Menu): [Node, Node] {
  const loadout = session.player;
  const pool = skillPool(loadout.cls, loadout.sub);
  const openers = pool.filter(canOpenCombo);
  const commit = (l: Loadout) => {
    session.player = l;
    m.redraw();
  };
  m.ui.combo = Math.max(0, Math.min(m.ui.combo, loadout.combos.length - 1));
  const tabs = h('div', { class: 'presets' }, Array.from({ length: MAX_COMBOS }, (_, i) => {
    const preset = loadout.combos[i];
    return button(preset ? `${i + 1}. ${preset.enabled && !openerBlocked(preset) ? 'ON' : 'OFF'}` : i === loadout.combos.length ? '+ New' : 'Empty', {
      key: `preset-${i}`, sub: preset ? SKILLS[preset.slots[0].skill].name : undefined,
      selected: !!preset && i === m.ui.combo, disabled: !preset && (i !== loadout.combos.length || !openers.length),
      onClick: () => {
        m.ui.combo = i;
        if (preset) m.redraw();
        else commit(addCombo(loadout));
      },
    });
  }));
  const combo = loadout.combos[m.ui.combo];
  const editor: Node[] = [tabs];
  if (combo) {
    const used = cpCost(combo.slots);
    const blocked = openerBlocked(combo);
    const edit = (slots: ComboSlot[]) => commit(setComboSlots(loadout, combo.id, slots));
    editor.push(h('div', { class: 'bar' },
      button(combo.enabled ? 'ON' : 'OFF', {
        key: 'combo-on', selected: combo.enabled && !blocked, disabled: blocked && !combo.enabled,
        onClick: () => commit(setComboEnabled(loadout, combo.id, !combo.enabled)),
      }),
      button('Delete combo', {
        key: 'combo-delete',
        onClick: () => m.confirm(`Delete Combo ${m.ui.combo + 1}?`, 'Delete', () => commit(removeCombo(session.player, combo.id))),
      }),
      h('b', { class: used >= MAX_CP ? 'cp full' : 'cp' }, `CP ${used} / ${MAX_CP}`)));
    if (blocked) editor.push(h('p', { class: 'warn' }, "This skill can't open a combo."));
    else if (!pool.includes(combo.slots[0].skill)) editor.push(h('p', { class: 'warn' }, 'Opener unavailable to this kit.'));
    // Each skill once per combo, so only unused ones are offered.
    const unused = pool.filter((id) => !combo.slots.some((s) => s.skill === id));
    editor.push(h('ol', { class: 'links' }, combo.slots.map((slot, i) => {
      const replace = (patch: Partial<ComboSlot>) => edit(combo.slots.map((s, j) => (j === i ? { ...s, ...patch } : s)));
      const choices = (i === 0 ? openers : pool).filter((id) => id === slot.skill || unused.includes(id));
      // A saved skill the kit can't use stays listed, marked, until it is changed.
      const skills = [...(choices.includes(slot.skill) ? [] : [slot.skill]), ...choices];
      // With no point left for a new tag, an untagged entry can't gain one.
      const full = slot.tag === 'none' && used >= MAX_CP;
      const node = button(SKILLS[slot.skill].name + (pool.includes(slot.skill) ? '' : ' (n/a)'), {
        key: `slot-skill-${i}`, cls: 'node', icon: skillIcon(slot.skill), label: `Skill ${i + 1}: ${SKILLS[slot.skill].name}, change`,
        onClick: () => pick(node, `Skill ${i + 1}`, skills.map((id) => ({
          text: SKILLS[id].name, icon: skillIcon(id), selected: id === slot.skill, run: () => replace({ skill: id }),
        }))),
      });
      const tag: HTMLElement = i === 0 ? h('small', { class: 'opener' }, 'Opener') : button(slot.tag === 'none' ? 'Add tag' : TAGS[slot.tag].label, {
        key: `slot-tag-${i}`, cls: 'chip-tag', label: `Tag ${i + 1}`,
        onClick: () => pick(tag, `Tag ${i + 1}`, TAG_IDS.map((t: TagId) => ({
          text: t === 'none' ? 'No tag' : TAGS[t].label, selected: t === slot.tag, disabled: full && t !== 'none', run: () => replace({ tag: t }),
        }))),
      });
      if (i > 0 && slot.tag !== 'none') tag.style.setProperty('--tag', TAGS[slot.tag].color);
      const item = h('li', {}, node, tag,
        i > 0 ? button('✕', { key: `slot-remove-${i}`, cls: 'unlink', label: `Remove skill ${i + 1}`, onClick: () => edit(combo.slots.filter((_, j) => j !== i)) }) : null);
      item.style.setProperty('--i', String(i));
      return item;
    })));
    editor.push(button('Play combo', { key: 'combo-play', onClick: () => m.perform(...combo.slots.map((s) => s.skill)) }));
    if (used < MAX_CP) {
      editor.push(button(unused.length ? '+ Add skill (1 CP)' : 'Every skill is used', {
        key: 'slot-add', disabled: !unused.length, onClick: () => edit([...combo.slots, { skill: unused[0], tag: 'none' }]),
      }));
    }
  }
  const legend = panel('Tags (1 CP each)',
    h('p', { class: 'note' }, 'Each skill once per combo. Using an opener runs its ON combo; one per opener.'),
    TAG_IDS.slice(1).map((id) => h('p', {}, h('b', { style: `color:${TAGS[id].color}` }, TAGS[id].label), ` ${TAGS[id].desc}`)));
  return [panel('Combos', editor), legend];
}

export function combos(m: Menu): View {
  const [editor, legend] = manager(m);
  return {
    title: 'Combo manager',
    layout: 'combos',
    body: [
      h('div', { class: 'm' }, playerStage(m)),
      h('div', { class: 'r', 'data-scroll': 'r' }, editor, legend),
    ],
  };
}

function bars(m: Menu): [Node, Node] {
  const loadout = session.player;
  const bar = hotbar(loadout);
  const commit = (l: Loadout) => {
    savePlayerHotbars(l);
    m.redraw();
  };
  const key = (i: number) => keyLabel(session.keys.hotbar[i]);
  const slots = panel('Hotbar: pick a slot', h('div', { class: 'keys' }, Array.from({ length: HOTBAR_SIZE }, (_, i) => {
    const skill = bar[i];
    return button(key(i), {
      key: `bar-${i}`, cls: 'card', icon: skill ? skillIcon(skill) : undefined, sub: skill ? skillName(skill) : 'empty',
      selected: m.ui.slot === i,
      onClick: () => {
        m.ui.slot = i;
        m.redraw();
      },
    });
  })));
  const choices = panel(`Put in slot ${m.ui.slot + 1}`, h('div', { class: 'grid' }, hotbarChoices(loadout).map((id) => {
    const at = bar.indexOf(id);
    return button(skillName(id), {
      key: `choice-${id}`, cls: 'card', icon: skillIcon(id), sub: at < 0 ? undefined : `on key ${key(at)}`,
      selected: at === m.ui.slot, onClick: () => commit(setHotbarSlot(loadout, m.ui.slot, id)),
    });
  })), h('div', { class: 'bar' },
    button('Empty this slot', { key: 'bar-empty', onClick: () => commit(setHotbarSlot(loadout, m.ui.slot, null)) }),
    button('Restore defaults', {
      key: 'bar-reset', onClick: () => m.confirm('Restore the default hotbar?', 'Restore', () => commit(resetHotbar(session.player))),
    })));
  return [slots, choices];
}

export function skills(m: Menu): View {
  const tab = (id: 'list' | 'hotbar', name: string) => button(name, {
    key: `tab-${id}`, selected: m.ui.skillsTab === id,
    onClick: () => {
      m.ui.skillsTab = id;
      m.redraw();
    },
  });
  const [main, side] = m.ui.skillsTab === 'list' ? list(m) : bars(m);
  return {
    title: 'Skills',
    layout: `three skills tab-${m.ui.skillsTab}`,
    body: [
      h('div', { class: 'l', 'data-scroll': `l-${m.ui.skillsTab}` },
        h('div', { class: 'bar' }, tab('list', 'Skill list'), tab('hotbar', `Hotbar (${HOTBAR_SIZE})`)), main),
      h('div', { class: 'm' }, playerStage(m)),
      h('div', { class: 'r', 'data-scroll': `r-${m.ui.skillsTab}` }, side),
    ],
  };
}
