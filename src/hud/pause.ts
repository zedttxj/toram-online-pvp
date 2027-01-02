/** The box that stops a fight and offers the way out. Separate from the HUD, which is rebuilt on resize. */
import { h } from '../menu/dom';
import { setShakeEnabled, shakeEnabled } from '../render/camera';

function icon(d: string): SVGSVGElement {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', d);
  svg.append(path);
  return svg;
}

export function openPause(handlers: { resume: () => void; leave: () => void }): () => void {
  const resume = h('button', { type: 'button', class: 'go', click: handlers.resume }, icon('M7 5l12 7-12 7z'), h('span', {}, 'Keep fighting'));
  const leave = h('button', { type: 'button', class: 'quit', click: handlers.leave },
    icon('M13 4H5v16h8M10 12h10M16 8l4 4-4 4'), h('span', {}, 'Leave battle'));
  const label = () => `Camera shake: ${shakeEnabled() ? 'on' : 'off'}`;
  const text = h('span', {}, label());
  const shake = h('button', { type: 'button', class: 'quit', click: () => { setShakeEnabled(!shakeEnabled()); text.textContent = label(); } }, text);
  const root = h('div', { id: 'pause', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Battle paused' },
    h('div', {}, h('h2', {}, 'Paused'), h('p', {}, 'Leaving now does not count as a win or a loss.'), resume, shake, leave));
  root.addEventListener('keydown', (e) => {
    // The fight's own keys stay quiet while this is open.
    e.stopPropagation();
    if (e.code === 'Escape' && !e.repeat) handlers.resume();
    else if (e.code.startsWith('Arrow')) {
      const order = [resume, shake, leave];
      const step = e.code === 'ArrowUp' || e.code === 'ArrowLeft' ? 2 : 1;
      order[(order.indexOf(document.activeElement as HTMLButtonElement) + step) % 3].focus();
    }
  });
  document.body.append(root);
  resume.focus();
  return () => root.remove();
}
