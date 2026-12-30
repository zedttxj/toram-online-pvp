/**
 * Extra life for a character standing in a menu, added on top of the combat
 * animator's idle pose. Combat is untouched: it never calls this.
 */
import type { Pose } from './skeleton';

export function menuIdle(pose: Pose, seconds: number): Pose {
  const wave = (period: number, late = 0) => Math.sin(((seconds - late) / period) * Math.PI * 2);
  // Breathing reaches the chest first, then the shoulders, then the hands and blade.
  const chest = wave(3.4);
  const arms = wave(3.4, 0.35);
  const hands = wave(3.4, 0.6);
  // A slower shift of weight from one leg to the other.
  const shift = wave(7.6);
  // Every so often, a look up and back.
  const beat = seconds % 11;
  const glance = beat < 2.4 ? Math.sin((beat / 2.4) * Math.PI) : 0;
  return {
    ...pose,
    lean: pose.lean + chest * 0.04 + shift * 0.025,
    sway: pose.sway + shift * 3.2,
    twist: pose.twist + shift * 0.16,
    head: pose.head - wave(3.4, 0.2) * 0.05 - glance * 0.22,
    kneeF: pose.kneeF + chest * 0.05 + Math.max(0, shift) * 0.22,
    kneeB: pose.kneeB + chest * 0.05 + Math.max(0, -shift) * 0.22,
    shoulder: pose.shoulder + arms * 0.09,
    shoulderB: pose.shoulderB + arms * 0.13,
    elbow: pose.elbow + hands * 0.1,
    elbowB: pose.elbowB + hands * 0.14,
    blade: pose.blade + hands * 0.07,
  };
}
