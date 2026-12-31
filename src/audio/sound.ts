/**
 * Small generated sound cues, synthesised with WebAudio so there are no asset licences.
 * Only the Bow uses it so far (issue #82). If the shared audio layer from #61 lands,
 * these recipes should move onto it.
 */
const MUTE_KEY = 'toram-pvp-muted';
/** At most this many copies of one cue at once. */
const COPIES = 2;

interface Voice {
  wave: OscillatorType | 'noise';
  /** Start and end pitch in Hz. For noise, the filter's centre. */
  from: number;
  to: number;
  length: number;
  gain: number;
  delay?: number;
}

const v = (wave: Voice['wave'], from: number, to: number, length: number, gain: number, delay = 0): Voice =>
  ({ wave, from, to, length, gain, delay });

/** Normal shots sit well below skill releases. */
export const CUES = {
  draw: [v('noise', 500, 1300, 0.16, 0.05)],
  longDraw: [v('noise', 300, 1500, 0.4, 0.07), v('sawtooth', 70, 110, 0.4, 0.02)],
  arrow: [v('triangle', 620, 180, 0.08, 0.07), v('noise', 2600, 1400, 0.07, 0.05)],
  arrowHit: [v('noise', 1800, 500, 0.07, 0.08)],
  pierce: [v('triangle', 900, 190, 0.12, 0.13), v('sine', 1100, 2400, 0.22, 0.05, 0.02)],
  retrograde: [v('triangle', 700, 220, 0.07, 0.1), v('triangle', 760, 240, 0.07, 0.08, 0.06), v('noise', 900, 250, 0.2, 0.06, 0.08)],
  crossFire: [v('sine', 160, 45, 0.5, 0.25), v('triangle', 520, 110, 0.18, 0.16), v('noise', 3200, 300, 0.45, 0.14), v('sine', 1400, 500, 0.35, 0.06, 0.03)],
  snipe: [v('square', 1500, 120, 0.06, 0.1), v('noise', 4000, 900, 0.12, 0.16), v('sine', 140, 50, 0.22, 0.18)],
  heartbeat: [v('sine', 75, 55, 0.1, 0.16), v('sine', 75, 55, 0.1, 0.12, 0.17), v('sine', 80, 58, 0.1, 0.18, 0.46)],
  rain: [v('noise', 1200, 3000, 0.2, 0.09), v('triangle', 500, 200, 0.07, 0.07, 0.05), v('triangle', 540, 210, 0.07, 0.07, 0.11)],
  rainLand: [v('noise', 1500, 350, 0.1, 0.09), v('noise', 2400, 700, 0.06, 0.05, 0.03)],
  launch: [v('triangle', 420, 1300, 0.18, 0.1), v('noise', 900, 3500, 0.2, 0.06), v('sine', 900, 2600, 0.55, 0.035, 0.25)],
  starfall: [v('sine', 220, 40, 0.3, 0.22), v('noise', 2500, 200, 0.22, 0.1), v('sine', 1900, 950, 0.25, 0.05)],
  decoy: [v('sine', 880, 890, 0.3, 0.06), v('sine', 1320, 1330, 0.3, 0.04, 0.05), v('sine', 1760, 1770, 0.3, 0.03, 0.1)],
  decoyShot: [v('triangle', 500, 200, 0.06, 0.03)],
  vanish: [v('sine', 1500, 400, 0.3, 0.06)],
  load: [v('sine', 260, 390, 0.3, 0.08)],
  level1: [v('sine', 520, 520, 0.14, 0.09)],
  level2: [v('sine', 660, 660, 0.14, 0.1)],
  level3: [v('sine', 880, 880, 0.3, 0.11), v('sine', 1320, 1320, 0.3, 0.06, 0.06)],
  leap: [v('noise', 400, 2000, 0.25, 0.09)],
} satisfies Record<string, Voice[]>;

export type Cue = keyof typeof CUES;

let context: AudioContext | null = null;
let noise: AudioBuffer | null = null;
const live = new Map<Cue, number>();
let muted = (() => {
  try { return localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; }
})();

export function toggleMute(): boolean {
  muted = !muted;
  try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch { /* private windows */ }
  return muted;
}

/** Browsers only start audio after the player has pressed something. */
function audio(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null;
  context ??= new AudioContext();
  if (context.state === 'suspended') void context.resume();
  return context.state === 'running' ? context : null;
}

export function play(cue: Cue): void {
  if (muted) return;
  const ctx = audio();
  if (!ctx || (live.get(cue) ?? 0) >= COPIES) return;
  live.set(cue, (live.get(cue) ?? 0) + 1);
  let longest = 0;
  for (const voice of CUES[cue] as Voice[]) {
    const start = ctx.currentTime + (voice.delay ?? 0);
    const end = start + voice.length;
    longest = Math.max(longest, (voice.delay ?? 0) + voice.length);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(voice.gain, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    gain.connect(ctx.destination);
    let source: AudioScheduledSourceNode;
    let pitch: AudioParam;
    let input: AudioNode = gain;
    if (voice.wave === 'noise') {
      if (!noise) {
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      const buffer = ctx.createBufferSource();
      buffer.buffer = noise;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.connect(gain);
      source = buffer;
      pitch = filter.frequency;
      input = filter;
    } else {
      const osc = ctx.createOscillator();
      osc.type = voice.wave;
      source = osc;
      pitch = osc.frequency;
    }
    pitch.setValueAtTime(voice.from, start);
    pitch.exponentialRampToValueAtTime(voice.to, end);
    source.connect(input);
    source.start(start);
    source.stop(end);
  }
  setTimeout(() => live.set(cue, (live.get(cue) ?? 1) - 1), longest * 1000);
}
