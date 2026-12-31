/** The box that stops a fight and offers the way out. Separate from the HUD, which is rebuilt on resize. */
import { h } from '../menu/dom';

export function openPause(handlers: { resume: () => void; leave: () => void }): () => void {
  const resume = h('button', { type: 'button', click: handlers.resume }, 'Keep fighting');
  const leave = h('button', { type: 'button', class: 'quit', click: handlers.leave }, 'Leave battle');
  const root = h('div', { id: 'pause', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Battle paused' },
    h('div', {}, h('h2', {}, 'Paused'), h('p', {}, 'Leaving now does not count as a win or a loss.'), resume, leave));
  root.addEventListener('keydown', (e) => {
    // The fight's own keys stay quiet while this is open.
    e.stopPropagation();
    if (e.code === 'Escape' && !e.repeat) handlers.resume();
    else if (e.code.startsWith('Arrow')) (document.activeElement === resume ? leave : resume).focus();
  });
  document.body.append(root);
  resume.focus();
  return () => root.remove();
}
