/** Colors for the aura, derived from the fighter's theme so skills and rivals keep their identity. */
import type { Theme } from '../../data/fx';

/** Turns the hue of a color, keeping it vivid enough to read over the arena. */
export function turn(color: number, degrees: number): number {
  const r = (color >> 16) / 255, g = ((color >> 8) & 255) / 255, b = (color & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + degrees + 720) % 360;
  const s = Math.max(0.65, max ? d / max : 0), v = Math.max(0.9, max);
  const part = (n: number) => {
    const k = (n + h / 60) % 6;
    return Math.round(255 * v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1))));
  };
  return (part(5) << 16) | (part(3) << 8) | part(1);
}

export function mix(a: number, b: number, t: number): number {
  const lerp = (shift: number) => {
    const from = (a >> shift) & 255;
    return Math.round(from + (((b >> shift) & 255) - from) * t) << shift;
  };
  return lerp(16) | lerp(8) | lerp(0);
}

export interface Palette {
  /** Neighboring hues that sit well together. */
  calm: [number, number, number];
  /** Hues from across the wheel, used only as a skill goes off. */
  clash: [number, number, number];
}

export function palette(theme: Theme): Palette {
  return {
    // Pale themes are given some color of their own, or the harmony would read as plain white.
    calm: [mix(theme.edge, turn(theme.edge, 0), 0.55), turn(theme.edge, 38), mix(theme.core, turn(theme.edge, -34), 0.5)],
    clash: [turn(theme.edge, 180), turn(theme.edge, 125), turn(theme.edge, -125)],
  };
}
