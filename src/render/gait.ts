/**
 * The run cycle, built from where the feet go rather than from joint angles.
 * A planted foot travels backward exactly as far as the body travels forward.
 */
import { legAngles, type Pose } from './skeleton';

/** Ground covered while one foot is down. */
export const STEP = 40;
const HIP = 38;
const LIFT = 15;

function foot(phase: number): [thigh: number, knee: number] {
  const u = ((phase % 1) + 1) % 1;
  if (u < 0.5) return legAngles(STEP / 2 - STEP * (u / 0.5), HIP);
  // Swing through: the heel tucks up behind, then reaches forward to land.
  const v = (u - 0.5) / 0.5;
  return legAngles(-STEP / 2 + STEP * v * v * (3 - 2 * v), HIP - Math.sin(Math.PI * v) * LIFT);
}

/** `phase` counts whole strides: two steps each. */
export function runLegs(phase: number): Pick<Pose, 'thighF' | 'kneeF' | 'thighB' | 'kneeB'> {
  const [thighF, kneeF] = foot(phase);
  const [thighB, kneeB] = foot(phase + 0.5);
  return { thighF, kneeF, thighB, kneeB };
}
