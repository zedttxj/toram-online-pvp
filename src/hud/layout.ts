/**
 * Where everything goes for a window size. The HUD and the battle camera both
 * read this, so controls always sit under the fighters' floor line.
 */
import { FLOOR_Y, WIDTH } from '../config';

export type Mode = 'desktop' | 'landscape' | 'portrait';

export interface Layout {
  mode: Mode;
  /** CSS pixels per layout unit. */
  u: number;
  /** The window in layout units. */
  w: number;
  h: number;
  /** The part of the window the arena is drawn in, in CSS pixels. */
  view: { x: number; y: number; width: number; height: number };
  /** CSS pixels down the window at which the fighters stand. */
  floor: number;
}

const DESIGN = { desktop: [1280, 720, 0.6, 1.6], landscape: [844, 390, 0.75, 1.5], portrait: [390, 844, 0.7, 1.4] };
/** Height of the control band under the floor, in layout units. */
export const BAND = { desktop: 160, landscape: 146 };
/** Arena units that must stay visible above the floor: a jump and a little sky. */
const HEADROOM = 340;
/** Desktop keeps more sky, so wide monitors don't crop tall skill effects. */
const DESKTOP_HEADROOM = 440;
export const PORTRAIT = { floor: 388, below: 34 };

/** The most pixels a battle draws each frame: a little over 1600x900. */
const PIXELS = 1_600_000;

/**
 * Canvas pixels per CSS pixel in battle. A sharp screen would otherwise ask for
 * several times the arena's pixels and drop frames; the HUD is HTML, so it stays sharp.
 */
export const renderDensity = (width: number, height: number, ratio: number): number =>
  Math.min(ratio || 1, 2, Math.sqrt(PIXELS / (width * height)));

export function layoutFor(width: number, height: number, touch: boolean): Layout {
  const mode: Mode = height > width ? 'portrait' : touch ? 'landscape' : 'desktop';
  const [dw, dh, min, max] = DESIGN[mode];
  const u = Math.min(max, Math.max(min, Math.min(width / dw, height / dh)));
  // In portrait the arena stops where the controls begin.
  const view = { x: 0, y: 0, width, height: mode === 'portrait' ? (PORTRAIT.floor + PORTRAIT.below) * u : height };
  const floor = mode === 'portrait' ? PORTRAIT.floor * u : height - BAND[mode] * u;
  return { mode, u, w: width / u, h: height / u, view, floor };
}

/** Screen = origin + arena * zoom, in CSS pixels. */
export interface Shot {
  zoom: number;
  x: number;
  y: number;
}

/**
 * Landscape screens show the arena's whole width. Portrait follows the two
 * fighters, so they are larger when close; `fighters` are their x positions.
 */
export function shotFor(layout: Layout, fighters: readonly [number, number]): Shot {
  const { view, floor } = layout;
  let zoom: number;
  let middle = WIDTH / 2;
  if (layout.mode === 'portrait') {
    const span = Math.min(WIDTH, Math.max(560, Math.abs(fighters[0] - fighters[1]) + 260));
    zoom = view.width / span;
    middle = Math.min(WIDTH - span / 2, Math.max(span / 2, (fighters[0] + fighters[1]) / 2));
  } else {
    zoom = Math.min(view.width / WIDTH, floor / (layout.mode === 'desktop' ? DESKTOP_HEADROOM : HEADROOM));
  }
  return { zoom, x: view.x + view.width / 2 - middle * zoom, y: floor - FLOOR_Y * zoom };
}
