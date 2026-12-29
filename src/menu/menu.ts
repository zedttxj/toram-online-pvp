import { keyConflict } from '../core/keybindings';
import { saveKeys, session } from '../core/session';
import type { Menu, Screen, UiState, View } from './context';
import { button, h } from './dom';
import { navIcon } from './icons';
import { appearance } from './screens/appearance';
import { hex } from './screens/common';
import { battle, character, equipment, finishAppearance, hub, result } from './screens/main';
import { settings } from './screens/settings';
import { skills } from './screens/skills';
import { CLASSES } from '../data/classes';

/** Short lockout so held attack keys don't skip the result screen. */
const RESULT_LOCK_MS = 600;
const TABS: [Screen, string][] = [['character', 'Character'], ['equipment', 'Equipment'], ['skills', 'Skills'], ['settings', 'Settings']];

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
  const ui: UiState = {
    skillsTab: 'list', skill: null, combo: 0, slot: 0, draft: null, lookTab: 'Body', react: undefined,
    waiting: null, message: '', dialog: null,
  };

  const views: Record<Screen, (m: Menu) => View> = {
    hub, character, equipment, skills, battle, settings, appearance, result: (m) => result(m, ready),
  };

  const find = (key: string) => root.querySelector<HTMLElement>(`[data-k="${CSS.escape(key)}"]`);
  const focusFirst = () => {
    (find('dialog-keep') ?? find('fight') ?? find('done') ?? root.querySelector<HTMLElement>('button:not(:disabled)'))
      ?.focus({ preventScroll: true });
  };

  const draw = (fresh = false) => {
    const focused = fresh ? null : (document.activeElement as HTMLElement | null)?.dataset?.k;
    const scrolled = new Map(fresh ? [] : Array.from(root.querySelectorAll<HTMLElement>('[data-scroll]'))
      .map((el) => [el.dataset.scroll!, el.scrollTop]));
    const view = views[screen](menu);
    const inner = screen !== 'hub' && screen !== 'result';
    const header = inner ? h('header', {},
      button('Back', { key: 'back', icon: navIcon('back'), onClick: () => menu.back() }),
      h('h1', {}, view.title),
      screen === 'appearance' ? null : h('nav', { class: 'tabs' }, TABS.map(([id, name]) => button(name, {
        key: `top-${id}`, selected: id === screen, onClick: () => { if (id !== screen) menu.go(id); },
      })))) : null;
    const content = h('div', { class: `screen ${view.layout}`, style: `--accent:${hex(CLASSES[session.player.cls].color)}` },
      header, view.body);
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
    if (dialog) content.setAttribute('inert', '');
    root.replaceChildren(content, ...(dialog ? [dialog] : []));
    for (const el of Array.from(root.querySelectorAll<HTMLElement>('[data-scroll]'))) el.scrollTop = scrolled.get(el.dataset.scroll!) ?? 0;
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
    if (next === 'appearance') {
      ui.draft = session.look;
      ui.lookTab = 'Body';
      ui.react = undefined;
    }
    draw(true);
  };

  const menu: Menu = {
    ui,
    go(next) {
      // The top tabs are siblings: Back from any of them returns to the hub.
      if (next === 'hub') trail = [];
      else if (TABS.some(([id]) => id === next) && TABS.some(([id]) => id === screen)) trail = ['hub'];
      else trail.push(screen);
      enter(next);
    },
    back: () => enter(trail.pop() ?? 'hub'),
    redraw: () => draw(),
    fight(mode) {
      close();
      start(mode);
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
    const scope = ui.dialog ? root.querySelector('.dialog')! : root;
    for (const el of Array.from(scope.querySelectorAll<HTMLElement>('button:not(:disabled), select:not(:disabled)'))) {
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
    const inSelect = e.target instanceof HTMLSelectElement;
    const onControl = inSelect || e.target instanceof HTMLButtonElement;
    if (e.code === 'Escape') {
      if (ui.dialog) return dismiss();
      if (screen === 'appearance') return finishAppearance(menu, false);
      if (screen === 'result') {
        if (ready && !e.repeat) menu.go('hub');
      } else if (screen !== 'hub') menu.back();
    } else if (e.code.startsWith('Arrow') && !inSelect) {
      e.preventDefault();
      move(e.code);
    } else if (ui.dialog) {
      return;
    } else if (e.code === 'Enter' && screen === 'appearance' && !inSelect && !(e.target as HTMLElement).dataset?.k?.startsWith('look-cancel')) {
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

  const close = () => {
    window.clearTimeout(lock);
    window.removeEventListener('keydown', onKey);
    root.hidden = true;
    root.replaceChildren();
  };

  return {
    open(next) {
      close();
      root.hidden = false;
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
