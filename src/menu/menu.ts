import { keyConflict } from '../core/keybindings';
import { motionCalm, saveKeys, session } from '../core/session';
import type { Menu, Screen, UiState, View } from './context';
import { button, h } from './dom';
import { navIcon } from './icons';
import { closePicker } from './picker';
import { fullscreenButton } from './fullscreen';
import { appearance } from './screens/appearance';
import { hex } from './screens/common';
import { battle, character, equipment, finishAppearance, hub, result } from './screens/main';
import { settings } from './screens/settings';
import { combos, skills } from './screens/skills';
import { CLASSES } from '../data/classes';
import { SUBS } from '../data/subweapons';

/** Short lockout so held attack keys don't skip the result screen. */
const RESULT_LOCK_MS = 600;
/** The sections along the side. They are siblings: Back from any of them returns home. */
const SECTIONS: [Screen, string, Parameters<typeof navIcon>[0]][] = [
  ['hub', 'Home', 'home'], ['character', 'Character', 'character'], ['equipment', 'Equipment', 'equipment'],
  ['skills', 'Skills', 'skills'], ['combos', 'Combos', 'combos'], ['settings', 'Settings', 'settings'],
];
/** How long a section takes to leave, and the gate to shut. */
const LEAVE_MS = 240;
const GATE_MS = 420;

export interface MenuHandle {
  open(screen: Screen): void;
  close(): void;
}

/** The HTML menus. `start` leaves them for a battle. */
export function createMenu(root: HTMLElement, start: (mode: 'Battle' | 'Practice') => void): MenuHandle {
  let screen: Screen = 'hub';
  /** Screens to go back through. */
  let trail: Screen[] = [];
  let ready = true;
  let lock = 0;
  let leaving = false;
  const ui: UiState = {
    skillsTab: 'list', skill: null, combo: 0, slot: 0, draft: null, lookTab: 'Body', react: undefined, perform: undefined,
    waiting: null, message: '', dialog: null,
  };

  const views: Record<Screen, (m: Menu) => View> = {
    hub, character, equipment, skills, combos, battle, settings, appearance, result: (m) => result(m, ready),
  };

  // The frame around the sections is kept, so its marker can slide and the header can stay put.
  const title = h('h1', {});
  const who = h('div', { class: 'who' });
  const blade = h('i', { class: 'blade', 'aria-hidden': 'true' });
  const nav = h('nav', { 'aria-label': 'Menu sections' }, blade, SECTIONS.map(([id, name, icon]) => button(name, {
    key: `top-${id}`, icon: navIcon(icon), onClick: () => { if (id !== screen) menu.go(id); },
  })));
  const header = h('header', { class: 'head' },
    button('Back', { key: 'back', icon: navIcon('back'), onClick: () => menu.back() }), title, who,
    fullscreenButton('btn', { 'data-k': 'fullscreen' }));
  const stage = h('main', {});
  const chrome = h('div', { class: 'chrome' }, header, nav, stage);
  let view: HTMLElement | null = null;

  const find = (key: string) => chrome.querySelector<HTMLElement>(`[data-k="${CSS.escape(key)}"]:not(.leaving *)`)
    ?? root.querySelector<HTMLElement>(`.shade [data-k="${CSS.escape(key)}"]`);
  const focusFirst = () => {
    (find('dialog-keep') ?? find('fight') ?? find('done') ?? view?.querySelector<HTMLElement>('button:not(:disabled)'))
      ?.focus({ preventScroll: true });
  };

  /** Moves the marker to the current section. */
  const mark = () => {
    let chosen: HTMLElement | null = null;
    for (const [id] of SECTIONS) {
      const item = find(`top-${id}`)!;
      const on = id === screen || (id === 'hub' && screen === 'battle');
      item.setAttribute('aria-current', on ? 'page' : 'false');
      if (on) chosen = item;
    }
    if (!chosen) return;
    blade.style.transform = `translate(${chosen.offsetLeft}px,${chosen.offsetTop}px)`;
    blade.style.width = `${chosen.offsetWidth}px`;
    blade.style.height = `${chosen.offsetHeight}px`;
  };

  const draw = (fresh = false) => {
    const focused = fresh ? null : (document.activeElement as HTMLElement | null)?.dataset?.k;
    const scrolled = new Map(fresh || !view ? [] : Array.from(view.querySelectorAll<HTMLElement>('[data-scroll]'))
      .map((el) => [el.dataset.scroll!, el.scrollTop]));
    root.querySelectorAll(':scope > .shade').forEach((el) => el.remove());
    closePicker(root);
    const next = views[screen](menu);
    const content = h('div', { class: `screen ${next.layout}` }, next.body);
    if (fresh || !view) {
      // The old section slides away under the new one.
      const old = view;
      if (old) {
        old.classList.add('leaving');
        old.setAttribute('inert', '');
        window.setTimeout(() => old.remove(), motionCalm() ? 0 : LEAVE_MS);
      }
      stage.append(content);
    } else {
      // A redraw of the same section doesn't replay its entrance.
      content.classList.add('still');
      view.replaceWith(content);
    }
    view = content;
    chrome.className = `chrome at-${screen}${motionCalm() ? ' calm' : ''}`;
    chrome.style.setProperty('--class', hex(CLASSES[session.player.cls].color));
    root.classList.toggle('calm', motionCalm());
    title.textContent = next.title;
    who.replaceChildren(h('b', {}, CLASSES[session.player.cls].name),
      h('span', {}, session.player.sub === 'none' ? 'No sub-weapon' : SUBS[session.player.sub].name));
    mark();
    const dialog = ui.dialog ? h('div', { class: 'shade' }, h('div', { class: 'dialog', role: 'alertdialog', 'aria-label': ui.dialog.text },
      h('p', {}, ui.dialog.text),
      h('div', { class: 'bar end' },
        button('Keep', { key: 'dialog-keep', onClick: () => dismiss() }),
        button(ui.dialog.confirm, {
          key: 'dialog-ok',
          onClick: () => {
            const { run } = ui.dialog!;
            ui.dialog = null;
            run();
          },
        })))) : null;
    // Nothing behind a dialog can be reached by keyboard or screen reader.
    chrome.toggleAttribute('inert', !!dialog);
    if (dialog) root.append(dialog);
    for (const el of Array.from(content.querySelectorAll<HTMLElement>('[data-scroll]'))) el.scrollTop = scrolled.get(el.dataset.scroll!) ?? 0;
    const again = focused ? find(focused) : null;
    if (again && !(again as HTMLButtonElement).disabled && !dialog) again.focus({ preventScroll: true });
    else focusFirst();
  };

  const dismiss = () => {
    ui.dialog = null;
    draw();
  };

  const enter = (next: Screen) => {
    screen = next;
    ui.waiting = null;
    ui.message = '';
    ui.dialog = null;
    // Don't replay the last move in the next section.
    ui.perform = undefined;
    ui.react = undefined;
    if (next === 'appearance') {
      ui.draft = session.look;
      ui.lookTab = 'Body';
    }
    draw(true);
  };

  const menu: Menu = {
    ui,
    go(next) {
      if (next === 'hub') trail = [];
      else if (SECTIONS.some(([id]) => id === next) && SECTIONS.some(([id]) => id === screen)) trail = ['hub'];
      else trail.push(screen);
      enter(next);
    },
    back: () => enter(trail.pop() ?? 'hub'),
    redraw: () => draw(),
    perform(...skills) {
      ui.perform = { skills, nonce: (ui.perform?.nonce ?? Date.now()) + 1 };
      draw();
    },
    fight(mode) {
      // Two shutters close over the menu and open on the arena.
      if (leaving) return;
      leaving = true;
      const gate = h('div', { class: 'gate' }, h('b', {}, mode === 'Battle' ? 'Battle' : 'Practice'));
      document.body.append(gate);
      const calm = motionCalm();
      window.setTimeout(() => {
        close();
        start(mode);
        gate.classList.add('open');
        window.setTimeout(() => gate.remove(), calm ? 0 : GATE_MS);
      }, calm ? 0 : GATE_MS);
    },
    confirm(text, confirm, run) {
      ui.dialog = { text, confirm, run };
      draw();
    },
  };

  /** Moves focus to the nearest control in the direction of the arrow. */
  const move = (code: string) => {
    const from = document.activeElement as HTMLElement | null;
    if (!from || !root.contains(from)) return focusFirst();
    const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[code]!;
    const centre = (el: Element) => {
      const r = el.getBoundingClientRect();
      return [r.x + r.width / 2, r.y + r.height / 2];
    };
    const [x, y] = centre(from);
    let best: HTMLElement | null = null;
    let score = Infinity;
    const scope = root.querySelector('.picker') ?? (ui.dialog ? root.querySelector('.dialog')! : root);
    for (const el of Array.from(scope.querySelectorAll<HTMLElement>('button:not(:disabled)'))) {
      if (el.closest('.leaving')) continue;
      if (el === from || !el.getClientRects().length) continue;
      const [ex, ey] = centre(el);
      const along = (ex - x) * dx + (ey - y) * dy;
      const across = Math.abs((ex - x) * dy) + Math.abs((ey - y) * dx);
      if (along > 4 && along + across * 3 < score) {
        score = along + across * 3;
        best = el;
      }
    }
    best?.focus();
  };

  const onKey = (e: KeyboardEvent) => {
    if (leaving) return e.preventDefault();
    if (ui.waiting !== null) {
      e.preventDefault();
      if (e.repeat) return;
      if (e.code !== 'Escape') {
        const conflict = keyConflict(session.keys, ui.waiting, e.code);
        if (conflict) {
          ui.message = `${conflict} Press another key, or Esc to cancel.`;
          return draw();
        }
        const target = ui.waiting;
        saveKeys(target === 'toggleAuto'
          ? { ...session.keys, toggleAuto: e.code }
          : { ...session.keys, hotbar: session.keys.hotbar.map((k, i) => (i === target ? e.code : k)) });
      }
      ui.waiting = null;
      ui.message = '';
      return draw();
    }
    // A held key must not press the next screen's button too.
    if (e.repeat && (e.code === 'Enter' || e.code === 'Space')) return e.preventDefault();
    const onControl = e.target instanceof HTMLButtonElement;
    const picking = !!root.querySelector('.picker');
    const section = SECTIONS.findIndex(([id]) => id === screen);
    if (picking && e.code === 'Escape') {
      closePicker(root);
      focusFirst();
    } else if (picking && !e.code.startsWith('Arrow')) {
      return;
    } else if ((e.code === 'KeyQ' || e.code === 'KeyE') && section >= 0 && !ui.dialog && !e.repeat) {
      menu.go(SECTIONS[(section + (e.code === 'KeyE' ? 1 : SECTIONS.length - 1)) % SECTIONS.length][0]);
    } else if (e.code === 'Escape') {
      if (ui.dialog) return dismiss();
      if (screen === 'appearance') return finishAppearance(menu, false);
      if (screen === 'result') {
        if (ready && !e.repeat) menu.go('hub');
      } else if (screen !== 'hub') menu.back();
    } else if (e.code.startsWith('Arrow')) {
      e.preventDefault();
      move(e.code);
    } else if (ui.dialog) {
      return;
    } else if (e.code === 'Enter' && screen === 'appearance' && !(e.target as HTMLElement).dataset?.k?.startsWith('look-cancel')) {
      // Enter confirms the look; Space presses the focused button.
      e.preventDefault();
      finishAppearance(menu, true);
    } else if (e.code === 'Enter' && !onControl && (screen === 'hub' || screen === 'battle' || (screen === 'result' && ready))) {
      menu.fight('Battle');
    } else if (e.code === 'KeyP' && (screen === 'hub' || screen === 'battle') && !e.repeat) {
      menu.fight('Practice');
    } else if (screen === 'result' && ready && !e.repeat) {
      if (e.code === 'KeyR') menu.fight('Battle');
      if (e.code === 'KeyM') menu.go('hub');
    }
  };

  /** A ring of light where a button is pressed, and light that follows the pointer across it. */
  root.addEventListener('pointerdown', (e) => {
    if (motionCalm() || !(e.target as Element).closest('button:not(:disabled)')) return;
    const ring = h('span', { class: 'ripple', style: `left:${e.clientX}px;top:${e.clientY}px` });
    document.body.append(ring);
    window.setTimeout(() => ring.remove(), 500);
  });
  root.addEventListener('pointermove', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button');
    if (!b) return;
    const r = b.getBoundingClientRect();
    b.style.setProperty('--x', `${e.clientX - r.x}px`);
    b.style.setProperty('--y', `${e.clientY - r.y}px`);
  });
  window.addEventListener('resize', () => { if (!root.hidden) mark(); });

  const close = () => {
    window.clearTimeout(lock);
    window.removeEventListener('keydown', onKey);
    root.hidden = true;
    root.replaceChildren();
    stage.replaceChildren();
    view = null;
  };

  return {
    open(next) {
      close();
      leaving = false;
      root.hidden = false;
      root.append(chrome);
      window.addEventListener('keydown', onKey);
      trail = [];
      ready = next !== 'result';
      enter(next);
      if (next === 'result') {
        lock = window.setTimeout(() => {
          ready = true;
          draw(true);
        }, RESULT_LOCK_MS);
      }
    },
    close,
  };
}
