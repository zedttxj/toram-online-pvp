/**
 * Hit-stop as drawing only. One clock per fighter: it holds the contact pose, then the
 * drawn action runs a little behind the match and catches up, so the follow-through
 * is seen in full. Damage, inputs, combos and timers never see it.
 */

/** Frames of delay recovered per frame after the hold. */
const CATCH_UP = 0.5;

export class HitStop {
  /** How far behind the match this fighter is drawn, in frames. */
  lag = 0;
  private left = 0;
  private fresh = false;

  trigger(frames: number): void {
    this.left = Math.max(this.left, frames);
    this.fresh = true;
  }

  /** Advance one drawn frame. True while the picture should not change. */
  step(dt: number): boolean {
    // The frame of the hit is still drawn: that is the pose to hold.
    if (this.fresh) {
      this.fresh = false;
      return false;
    }
    if (this.left > 0) {
      this.left -= dt;
      this.lag += dt;
      return true;
    }
    this.lag = Math.max(0, this.lag - CATCH_UP * dt);
    return false;
  }

  /** A new action starts on time. */
  reset(): void {
    this.lag = 0;
  }
}
