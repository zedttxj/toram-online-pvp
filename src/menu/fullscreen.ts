/**
 * The full-screen button shared by the menus and the battle HUD. It fills the
 * screen with the whole page, so the HTML over the canvas comes along.
 */
import { h } from './dom';

type FullDocument = Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void };
type FullElement = HTMLElement & { webkitRequestFullscreen?: () => void };

const doc = document as FullDocument;
const page = document.documentElement as FullElement;
const isFull = (): boolean => !!(doc.fullscreenElement ?? doc.webkitFullscreenElement);
/** Opened from a phone's home screen, there is no browser chrome left to hide. */
const standalone = (): boolean =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

const CORNERS = {
  enter: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  exit: 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5',
};

function toggle(): void {
  if (isFull()) {
    if (doc.exitFullscreen) void doc.exitFullscreen().catch(() => {});
    else doc.webkitExitFullscreen?.();
  } else if (page.requestFullscreen) {
    void page.requestFullscreen({ navigationUI: 'hide' }).catch(() => explain('The browser did not allow full screen.'));
  } else if (page.webkitRequestFullscreen) {
    page.webkitRequestFullscreen();
  } else {
    // iPhone browsers have no full screen for web pages.
    explain('This browser has no full screen. On iPhone, tap Share, then Add to Home Screen, and open the game from there.');
  }
}

function explain(message: string): void {
  document.querySelector('.fs-note')?.remove();
  const note = h('div', { class: 'fs-note', role: 'status' }, message);
  document.body.append(note);
  window.setTimeout(() => note.remove(), 6000);
}

/** Buttons still on the page follow the state, however it changed (Esc, a swipe, F11). */
function paint(button: Element): void {
  const full = isFull();
  button.querySelector('path')!.setAttribute('d', full ? CORNERS.exit : CORNERS.enter);
  const label = full ? 'Exit full screen' : 'Enter full screen';
  button.setAttribute('aria-label', label);
  button.setAttribute('title', label);
}
for (const type of ['fullscreenchange', 'webkitfullscreenchange']) {
  document.addEventListener(type, () => document.querySelectorAll('.fs').forEach(paint));
}

/** `cls` adds the look of whoever holds it. Null when the page already fills the screen for good. */
export function fullscreenButton(cls: string, attrs: Record<string, string> = {}): HTMLElement | null {
  if (standalone()) return null;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.append(document.createElementNS(NS, 'path'));
  const button = h('button', { type: 'button', class: `fs ${cls}`, ...attrs, click: toggle }, svg);
  paint(button);
  return button;
}
