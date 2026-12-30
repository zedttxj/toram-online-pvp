import { button, h, type Child } from './dom';

export interface Choice {
  text: string;
  icon?: Node;
  disabled?: boolean;
  selected?: boolean;
  run: () => void;
}

/** A fan of choices that unfolds from the control that was pressed, in place of a drop-down list. */
export function pick(from: HTMLElement, label: string, choices: Choice[]): void {
  const root = from.closest<HTMLElement>('#menu')!;
  closePicker(root);
  const close = () => {
    closePicker(root);
    from.focus({ preventScroll: true });
  };
  const items: Child[] = choices.map((c, i) => {
    const el = button(c.text, {
      key: `pick-${i}`, icon: c.icon?.cloneNode(true), disabled: c.disabled, selected: c.selected,
      onClick: () => {
        closePicker(root);
        c.run();
      },
    });
    el.style.setProperty('--i', String(i));
    return el;
  });
  const list = h('div', { class: 'picker', role: 'dialog', 'aria-label': label }, items);
  root.append(h('div', { class: 'veil', click: close }), list);
  // Layout sizes: the on-screen box is still unfolding.
  const at = from.getBoundingClientRect();
  const { offsetWidth: w, offsetHeight: tall } = list;
  list.style.left = `${Math.max(8, Math.min(window.innerWidth - w - 8, at.x + at.width / 2 - w / 2))}px`;
  list.style.top = `${Math.max(8, Math.min(window.innerHeight - tall - 8, at.bottom + 8))}px`;
  (list.querySelector<HTMLElement>('.sel') ?? list.querySelector<HTMLElement>('button:not(:disabled)'))?.focus({ preventScroll: true });
}

/** Returns whether a picker was open. */
export function closePicker(root: HTMLElement): boolean {
  const open = root.querySelectorAll('.picker, .veil');
  open.forEach((el) => el.remove());
  return open.length > 0;
}
