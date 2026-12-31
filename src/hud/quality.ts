/**
 * How many pixels a battle draws. A sharp screen would otherwise ask for several
 * times the arena's pixels and drop frames; the HUD is HTML, so it stays sharp.
 * Phones get a smaller budget, and any device that still runs slowly steps down.
 */
const BUDGET = { computer: 1_600_000, phone: 1_000_000 };
/** Share of the budget at each quality level. */
const LEVELS = [1, 0.75, 0.55];

/** Canvas pixels per CSS pixel. */
export const renderDensity = (width: number, height: number, ratio: number, phone: boolean, level = 0): number =>
  // The level scales what the screen would really get, so every step draws fewer pixels.
  Math.min(ratio || 1, 2, Math.sqrt(BUDGET[phone ? 'phone' : 'computer'] / (width * height))) * Math.sqrt(LEVELS[level]);

/** Frames skipped while textures upload and the fight starts. */
const WARMUP = 90;
const SAMPLE = 120;
const SLOW_FPS = 48;

/**
 * Watches the frame rate and lowers the level while that helps. It never goes
 * back up, so the picture does not pump between sharp and soft.
 */
export class Quality {
  level = 0;
  private frames = -WARMUP;
  private time = 0;
  /** Frame rate before the last step down. */
  private before = 0;
  private settled = false;

  /** A new fight warms up again, but keeps what was learned. */
  restart(): void {
    this.frames = -WARMUP;
    this.time = 0;
  }

  /** Call once a frame with its length in ms. True when the level changed. */
  sample(delta: number): boolean {
    // A hidden tab or a stall says nothing about drawing speed.
    if (this.settled || delta > 250) return false;
    if (++this.frames <= 0) return false;
    this.time += delta;
    if (this.frames < SAMPLE) return false;
    const fps = (1000 * this.frames) / this.time;
    this.restart();
    // Fewer pixels did not help (a battery saver capping the frame rate, say): undo and stop.
    if (this.before && fps < this.before * 1.08) {
      this.settled = true;
      this.level--;
      return true;
    }
    if (fps >= SLOW_FPS || this.level === LEVELS.length - 1) {
      this.before = 0;
      return false;
    }
    this.before = fps;
    this.level++;
    return true;
  }
}
