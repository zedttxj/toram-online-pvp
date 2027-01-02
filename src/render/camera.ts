/**
 * The camera's answer to a hit: a short push along the blow, and shakes where a skill
 * already had one. A stronger shake replaces a weaker one instead of being dropped.
 */
const KEY = 'toram-pvp-shake';
/** Push distance in arena pixels. */
const KICK = { heavy: 4, finisher: 7 };
const KICK_MS = 140;

let enabled = (() => {
  try { return localStorage.getItem(KEY) !== '0'; } catch { return true; }
})();

export const shakeEnabled = (): boolean => enabled;

export function setShakeEnabled(on: boolean): void {
  enabled = on;
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* private windows */ }
}

const running = new WeakMap<Phaser.Cameras.Scene2D.Camera, number>();

export function camShake(scene: Phaser.Scene, duration: number, power: number): void {
  if (!enabled) return;
  const camera = scene.cameras.main;
  if (camera.shakeEffect.isRunning && power <= (running.get(camera) ?? 0)) return;
  running.set(camera, power);
  camera.shake(duration, power, true);
}

export class CameraKick {
  private size = 0;
  private dir = 1;
  private age = KICK_MS;

  push(finisher: boolean, dir: number): void {
    const size = finisher ? KICK.finisher : KICK.heavy;
    // The strongest push wins; a weaker one never cuts it short.
    if (!enabled || size < Math.abs(this.offset())) return;
    this.size = size;
    this.dir = dir;
    this.age = 0;
  }

  step(delta: number): void {
    this.age = Math.min(KICK_MS, this.age + delta);
  }

  /** Arena pixels to move the camera by, along x. */
  offset(): number {
    const left = 1 - this.age / KICK_MS;
    return this.dir * this.size * left * left;
  }
}
