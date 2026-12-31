/** The battle HUD as HTML over the game canvas. No Phaser, so it can be tried on its own. */
import { type Control, type KeyConfig, keyLabel } from '../core/keybindings';
import { h } from '../menu/dom';
import { fullscreenButton } from '../menu/fullscreen';
import { skillIcon } from '../menu/icons';
import type { Layout } from './layout';
import type { Cooldown, HudModel, SideModel, SlotModel } from './model';

export interface HudHandlers {
  press(source: string, control: Control): void;
  release(source: string): void;
  /** Battle only: stop and offer to leave. */
  leave?: () => void;
  /** Practice only. */
  reset?: () => void;
  exit?: () => void;
}

export interface HudView {
  update(model: HudModel): void;
  /** Where each side's portrait goes, in CSS pixels. */
  emblems(): DOMRect[];
  destroy(): void;
}

const GLYPH = {
  attack: 'M20 4 9 15M20 4h-5M20 4v5M6 12l6 6M7 17l-3 3', dodge: 'm5 6 6 6-6 6M13 6l6 6-6 6',
  block: 'M12 3 4 6v6c0 5 4 8 8 9 4-1 8-4 8-9V6z', jump: 'm6 12 6-6 6 6M6 19l6-6 6 6',
  left: 'm15 5-8 7 8 7', right: 'm9 5 8 7-8 7',
  auto: 'M4 12a8 8 0 0 1 14-5M20 12a8 8 0 0 1-14 5M18 3v4h-4M6 21v-4h4',
  pause: 'M9 6v12M15 6v12',
  chain: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
};

function glyph(name: keyof typeof GLYPH): SVGSVGElement {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', GLYPH[name]);
  svg.append(path);
  return svg;
}

const place = (el: HTMLElement, x: number, y: number, w: number, height = w): HTMLElement => {
  el.style.cssText += `left:${x}px;top:${y}px;width:${w}px;height:${height}px`;
  return el;
};

/** Writes to the page only when a value changes: this runs every frame. */
const last = new WeakMap<object, Map<string, string>>();
function changed(el: object, key: string, value: string): boolean {
  let seen = last.get(el);
  if (!seen) last.set(el, (seen = new Map()));
  if (seen.get(key) === value) return false;
  seen.set(key, value);
  return true;
}
const text = (el: HTMLElement, value: string): void => {
  if (changed(el, 'text', value)) el.textContent = value;
};
const style = (el: HTMLElement, name: string, value: string): void => {
  if (changed(el, name, value)) el.style.setProperty(name, value);
};
const cls = (el: HTMLElement, name: string, on: boolean): void => {
  if (changed(el, name, String(on))) el.classList.toggle(name, on);
};
const percent = (ratio: number): string => `${(Math.max(0, Math.min(1, ratio)) * 100).toFixed(1)}%`;

/**
 * Makes `el` hold `control` while touched. Sliding off lets go; sliding from one
 * movement button to the other switches direction. Returns a function that lets
 * go of every touch that began on `el`.
 */
function hold(el: HTMLElement, control: Control, handlers: HudHandlers): () => void {
  const sources = new Map<number, HTMLElement>();
  const source = (id: number) => `hud-${control}-${id}`;
  const letGo = (id: number) => {
    const held = sources.get(id);
    if (!held) return;
    sources.delete(id);
    held.classList.remove('down');
    handlers.release(source(id));
  };
  const take = (target: HTMLElement, id: number) => {
    sources.set(id, target);
    target.classList.add('down');
    handlers.press(source(id), target.dataset.control as Control);
  };
  el.dataset.control = control;
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    take(el, e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    // Touches stay with the button they began on, so look for what is under the finger now.
    const current = sources.get(e.pointerId);
    const moving = control === 'left' || control === 'right';
    if (!current && !(moving && e.buttons)) return;
    const under = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-control]') ?? null;
    if (under === (current ?? null)) return;
    const other = moving && (under?.dataset.control === 'left' || under?.dataset.control === 'right');
    letGo(e.pointerId);
    if (other) take(under!, e.pointerId);
  });
  for (const type of ['pointerup', 'pointercancel']) el.addEventListener(type, (e) => letGo((e as PointerEvent).pointerId));
  // A mouse has no implicit capture: leaving the button lets go.
  el.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') letGo(e.pointerId);
  });
  return () => Array.from(sources.keys()).forEach(letGo);
}

interface Act {
  el: HTMLElement;
  label: HTMLElement;
  sweep: HTMLElement;
}

interface Tile {
  el: HTMLElement;
  fill: HTMLElement;
  need: HTMLElement;
  gem: HTMLElement;
  cost: HTMLElement;
  link: HTMLElement;
  count: HTMLElement;
}

interface Plate {
  el: HTMLElement;
  emblem: HTMLElement;
  who: HTMLElement;
  cells: HTMLElement;
  hp: HTMLElement;
  mp: HTMLElement;
  mpText: HTMLElement;
  guardRow: HTMLElement;
  guard: HTMLElement;
  guardText: HTMLElement;
  posture: HTMLElement;
  chips: HTMLElement;
  steps: HTMLElement;
}

export function createHud(
  layout: Layout,
  first: HudModel,
  keys: KeyConfig,
  handlers: HudHandlers,
): HudView {
  const { mode, w, h: height, u } = layout;
  const desktop = mode === 'desktop';
  const stage = h('div', { class: 'hstage', style: `width:${w}px;height:${height}px;transform:scale(${u})` });
  const root = h('div', { id: 'hud', class: `hud-${mode}` }, stage);
  root.addEventListener('contextmenu', (e) => e.preventDefault());

  const releases: (() => void)[] = [];

  const bar = (kind: string) => {
    const fill = h('i');
    const label = h('span', { class: 'val' });
    return { el: h('div', { class: `slant ${kind}` }, fill, label), fill, label };
  };

  const plate = (side: number, x: number, y: number, width: number): Plate => {
    const emblem = h('div', { class: 'emblem' }, h('i'));
    const who = h('div', { class: 'who' });
    const cells = h('div', { class: 'cells' }, Array.from({ length: first.sides[side].cells }, () => h('span', {}, h('b'), h('i'))));
    const hp = h('span', { class: 'val' });
    const mp = bar('mana');
    const guard = bar('guard');
    const posture = bar('posture');
    const chips = h('div', { class: 'pips' });
    const steps = h('div', { class: 'steps' });
    const el = h('div', { class: `status ${side ? 'right' : ''}`, style: `left:${x}px;top:${y}px;width:${width}px` },
      emblem, h('div', { class: 'bars' }, who, h('div', { class: 'slant life' }, cells, hp), mp.el, guard.el, posture.el, chips,
        side ? steps : null));
    stage.append(el);
    return {
      el, emblem, who, cells, hp, mp: mp.fill, mpText: mp.label, guardRow: guard.el, guard: guard.fill,
      guardText: guard.label, posture: posture.fill, chips, steps,
    };
  };

  const timer = h('b');
  const timerBox = h('div', { class: 'timer' }, timer);
  stage.append(timerBox);

  const act = (x: number, y: number, d: number, icon: keyof typeof GLYPH, control: Control, label: string, key: string, extra = ''): Act => {
    const name = h('span', { class: 'lbl' }, label);
    const sweep = h('span', { class: 'sweep' });
    sweep.hidden = true;
    const el = place(h('div', { class: `act ${extra}`, role: 'button', 'aria-label': label || control },
      desktop ? h('span', { class: 'key' }, key) : null, glyph(icon), label ? name : null, sweep), x, y, d);
    releases.push(hold(el, control, handlers));
    stage.append(el);
    return { el, label: name, sweep };
  };

  const tile = (i: number, x: number, y: number, d: number, named: boolean): Tile => {
    const skill = first.slots[i].skill;
    const fill = h('span', { class: 'fill' });
    const need = h('span', { class: 'need' });
    const cost = h('b');
    const gem = h('span', { class: 'gem' }, cost);
    const count = h('span');
    const link = h('span', { class: 'link' }, glyph('chain'), count);
    const key = keyLabel(keys.hotbar[i]);
    // U and I also use a slot's skill; say so on the slot.
    const el = place(h('div', { class: `slot ${skill ? '' : 'none'}`, role: 'button', 'aria-label': first.slots[i].name || `Slot ${i + 1}, empty` },
      h('div', { class: 'art' }, skill ? skillIcon(skill) : null, fill, need),
      desktop ? h('span', { class: 'key' }, key) : null, link, gem,
      named && skill ? h('span', { class: 'sname' }, first.slots[i].name) : null), x, y, d);
    releases.push(hold(el, `slot${i}`, handlers));
    stage.append(el);
    return { el, fill, need, gem, cost, link, count };
  };

  const plates: Plate[] = [];
  const tiles: Tile[] = [];
  let mpBar: { fill: HTMLElement; text: HTMLElement } | null = null;
  let attack: Act;
  let dodge: Act;
  let block: Act | null = null;
  let auto: Act;
  let chain: Act;
  const mine = h('div', { class: 'steps mine' });

  const mana = (x: number, y: number, width: number) => {
    const fill = h('i');
    const label = h('b');
    stage.append(place(h('div', { class: 'mp' }, fill, label), x, y, width, 14));
    mpBar = { fill, text: label };
  };
  const stepsAt = (x: number, y: number, width: number) => {
    mine.style.cssText = `left:${x}px;top:${y}px;width:${width}px`;
    stage.append(mine);
  };
  const toggle = (x: number, y: number, d: number, name: 'auto' | 'chain') =>
    act(x, y, d, name, name === 'auto' ? 'toggleAuto' : 'toggleChain', name === 'auto' ? 'Auto' : 'Chain',
      name === 'auto' ? keyLabel(keys.toggleAuto) : 'Tab', 'toggle');
  const blocking = (x: number, y: number, d: number) => (first.block ? act(x, y, d, 'block', 'block', 'Block', 'B') : null);

  if (desktop) {
    const d = 66, gap = 9, mid = 26, width = 2 * (5 * d + 4 * gap) + mid, x0 = (w - width) / 2, y = height - 92;
    plates.push(plate(0, 16, 14, 400), plate(1, w - 416, 14, 400));
    place(timerBox, w / 2 - 40, 10, 80);
    mana(x0, y - 32, width);
    stepsAt(x0, height - 147, width);
    first.slots.forEach((_, i) => tiles.push(tile(i, x0 + i * (d + gap) + (i > 4 ? mid - gap : 0), y, d, true)));
    attack = act(x0 - 224, y - 2, 70, 'attack', 'auto', 'Attack', 'V', 'main');
    dodge = act(x0 - 138, y + 5, 56, 'dodge', 'dodge', 'Dodge', 'Shift');
    block = blocking(x0 - 72, y + 5, 56);
    auto = toggle(x0 + width + 22, y + 5, 56, 'auto');
    chain = toggle(x0 + width + 92, y + 5, 56, 'chain');
  } else if (mode === 'landscape') {
    const d = 54, gap = 10, big = 86, small = 52, move = 68, tg = 54;
    const ax = w - big - 12, sx = ax - small - 16 - (5 * d + 4 * gap), top = height - 2 * d - gap - 12;
    plates.push(plate(0, 8, 6, 262), plate(1, w - 270, 6, 262));
    place(timerBox, w / 2 - 26, 4, 52);
    stepsAt(sx, height - 147, 5 * d + 4 * gap);
    first.slots.forEach((_, i) => tiles.push(tile(i, sx + (i % 5) * (d + gap), top + Math.floor(i / 5) * (d + gap), d, false)));
    attack = act(ax, height - big - 12, big, 'attack', 'auto', 'Attack', 'V', 'main');
    dodge = act(ax - small - 8, height - small - 12, small, 'dodge', 'dodge', 'Dodge', 'Shift');
    block = blocking(ax - small - 8, height - 2 * small - 20, small);
    act(12, height - move - 10, move, 'left', 'left', '', 'A');
    act(20 + move, height - move - 10, move, 'right', 'right', '', 'D');
    act(16 + move / 2, height - move - small - 14, small, 'jump', 'jump', 'Jump', 'W');
    const tx = 2 * move + 34;
    auto = toggle(tx, height - 2 * tg - 22, tg, 'auto');
    chain = toggle(tx, height - tg - 12, tg, 'chain');
  } else {
    const pw = (w - 56) / 2, d = Math.min(62, (w - 56) / 5), gap = (w - 5 * d - 32) / 4;
    plates.push(plate(0, 4, 8, pw), plate(1, w - 4 - pw, 8, pw));
    place(timerBox, w / 2 - 24, 20, 48);
    // Controls hang from the bottom; the skills follow the arena.
    stage.prepend(place(h('div', { class: 'deck' }), 0, 422, w, height - 422));
    mana(16, 434, w - 32);
    stepsAt(16, 392, w - 32);
    first.slots.forEach((_, i) => tiles.push(tile(i, 16 + (i % 5) * (d + gap), 462 + Math.floor(i / 5) * 90, d, true)));
    auto = toggle(16, height - 196, 58, 'auto');
    chain = toggle(86, height - 196, 58, 'chain');
    act(12, height - 100, 84, 'left', 'left', '', 'A');
    act(104, height - 100, 84, 'right', 'right', '', 'D');
    act(160, height - 172, 62, 'jump', 'jump', 'Jump', 'W');
    attack = act(w - 116, height - 116, 100, 'attack', 'auto', 'Attack', 'V', 'main');
    dodge = act(w - 184, height - 80, 60, 'dodge', 'dodge', 'Dodge', 'Shift');
    block = blocking(w - 92, height - 188, 60);
  }

  // Under the timer, where neither side's status reaches. Kept out of Tab order so keys stay with the fight.
  const tools: HTMLElement[] = [];
  if (handlers.leave) {
    const leave = handlers.leave;
    tools.push(h('button', { type: 'button', tabindex: '-1', class: 'tool', 'aria-label': 'Pause or leave (Esc)', title: 'Pause or leave (Esc)', click: leave }, glyph('pause')));
  }
  const full = fullscreenButton('tool', { tabindex: '-1' });
  if (full) tools.push(full);
  tools.forEach((tool, i) => {
    tool.style.cssText = `left:${w / 2 + (i - (tools.length - 1) / 2) * 40}px;top:${desktop ? 96 : mode === 'portrait' ? 74 : 60}px`;
    stage.append(tool);
  });

  if (handlers.exit) {
    const small = (label: string, run: () => void) => h('button', { type: 'button', tabindex: '-1', click: run }, label);
    stage.append(h('div', { class: 'practice', style: `left:${w / 2}px;top:${mode === 'portrait' ? 118 : mode === 'desktop' ? 140 : 104}px` },
      small('Reset (Bksp)', handlers.reset!), small('Exit (Esc)', handlers.exit)));
  }

  document.body.append(root);
  /** Read once: asking every frame makes the browser lay the page out again mid-frame. */
  let frames: DOMRect[] | null = null;

  const charges = h('span', { class: 'charges' });
  dodge!.el.append(charges);

  const cooldown = (button: Act, value: Cooldown | null): void => {
    cls(button.el, 'cooling', !!value);
    if (changed(button.sweep, 'hidden', String(!value))) button.sweep.hidden = !value;
    if (!value) return;
    style(button.sweep, '--a', `${Math.round(value.left * 360)}deg`);
    text(button.sweep, value.seconds.toFixed(1));
  };

  const drawSteps = (el: HTMLElement, side: SideModel): void => {
    if (!changed(el, 'steps', JSON.stringify(side.steps))) return;
    el.replaceChildren(...side.steps.map((s) => h('div', {
      class: ['step', s.active && 'active', s.off && 'off'].filter(Boolean).join(' '), style: s.color ? `color:${s.color}` : null,
    }, h('b', {}, s.label), h('small', {}, s.note))));
  };

  const drawPlate = (p: Plate, side: SideModel): void => {
    text(p.who, side.name);
    const life = side.infinite ? 1 : side.hp / side.hpMax;
    const ghost = side.infinite ? 1 : side.ghost / side.hpMax;
    Array.from(p.cells.children).forEach((cell, k) => {
      const [drain, fill] = Array.from(cell.children) as HTMLElement[];
      style(drain, 'width', percent(ghost * side.cells - k));
      style(fill, 'width', percent(life * side.cells - k));
    });
    cls(p.el, 'poisoned', side.poisoned);
    text(p.hp, `HP ${side.infinite ? '∞' : Math.ceil(side.hp)}`);
    style(p.mp, 'width', percent(side.mp / side.mpMax));
    text(p.mpText, `MP ${Math.floor(side.mp)}`);
    cls(p.guardRow, 'gone', !side.guard);
    if (side.guard) {
      style(p.guard, 'width', percent(side.guard.ratio));
      text(p.guardText, side.guard.label);
    }
    style(p.posture, 'width', percent(side.posture));
    if (changed(p.chips, 'chips', side.chips.join('|'))) p.chips.replaceChildren(...side.chips.map((c) => h('span', {}, c)));
  };

  const drawTile = (t: Tile, slot: SlotModel): void => {
    for (const state of ['poor', 'busy', 'on'] as const) cls(t.el, state === 'on' ? 'playing' : state, slot.state === state);
    style(t.fill, 'height', percent(slot.state === 'poor' ? slot.have : 0));
    text(t.need, slot.note);
    cls(t.el, 'locked', slot.state === 'locked');
    cls(t.gem, 'gone', !slot.cost);
    text(t.cost, String(slot.cost));
    cls(t.link, 'gone', !slot.combo);
    text(t.count, String(slot.combo));
  };

  return {
    update(model) {
      text(timer, model.timer);
      model.sides.forEach((side, i) => drawPlate(plates[i], side));
      model.slots.forEach((slot, i) => drawTile(tiles[i], slot));
      const me = model.sides[0];
      if (mpBar) {
        style(mpBar.fill, 'width', percent(me.mp / me.mpMax));
        text(mpBar.text, `MP ${Math.floor(me.mp)} / ${me.mpMax}`);
      }
      drawSteps(mine, me);
      drawSteps(plates[1].steps, model.sides[1]);
      cooldown(dodge, model.dodge);
      text(charges, '◆'.repeat(model.evasion.have) + '◇'.repeat(Math.max(0, model.evasion.max - model.evasion.have)));
      cls(dodge.el, 'spent', model.evasion.have === 0);
      cooldown(attack, model.attack);
      if (block) cls(block.el, 'spent', !!model.block && !model.block.ready);
      for (const [button, on] of [[auto, model.auto], [chain, model.chain]] as const) {
        cls(button.el, 'lit', on);
        text(button.label, `${button === auto ? 'Auto' : 'Chain'} ${on ? 'on' : 'off'}`);
      }
    },
    emblems: () => (frames ??= plates.map((p) => p.emblem.getBoundingClientRect())),
    destroy() {
      // Anything still held would otherwise stay held.
      releases.forEach((release) => release());
      root.remove();
    },
  };
}
