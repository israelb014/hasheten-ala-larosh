// All sounds are synthesized with Web Audio. No audio files.
let ctx: AudioContext | null = null;
let allowed: () => boolean = () => true;
export function setSoundGate(fn: () => boolean) { allowed = fn; }

function ac(): AudioContext | null {
  if (!allowed()) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch { return null; }
}
function tone(c: AudioContext, f: number, at: number, dur: number, vol = 0.16, type: OscillatorType = 'triangle', slideTo?: number) {
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.03);
}
const N: Record<string, number> = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880, B5: 987.77, C6: 1046.5, E6: 1318.5, G6: 1568 };
type Step = [note: string, beats: number];
const JINGLES: Step[][] = [
  [['C5', 1], ['E5', 1], ['G5', 1], ['C6', 2], ['G5', 1], ['C6', 3]],
  [['G4', 1], ['C5', 1], ['E5', 1], ['G5', 1], ['E5', 1], ['G5', 1], ['C6', 3]],
  [['E5', 1], ['E5', 1], ['G5', 2], ['A5', 1], ['G5', 1], ['B5', 1], ['C6', 3]],
];
function play(steps: Step[], beat = 0.13) {
  const c = ac(); if (!c) return;
  let t = 0;
  for (const [n, b] of steps) {
    tone(c, N[n], t, b * beat + 0.12, 0.17, 'triangle');
    tone(c, N[n] * 2, t, b * beat + 0.06, 0.05, 'sine');
    t += b * beat;
  }
  // soft closing chord
  for (const n of ['C5', 'E5', 'G5']) tone(c, N[n], t, 0.5, 0.06, 'sine');
}
export const sfx = {
  tap() { const c = ac(); if (c) tone(c, 620, 0, 0.09, 0.1, 'sine', 420); },
  soft() { const c = ac(); if (c) tone(c, 380, 0, 0.07, 0.05, 'sine', 300); },
  jingle(i = Math.floor(Math.random() * JINGLES.length)) { play(JINGLES[i % JINGLES.length]); },
  pop() { const c = ac(); if (c) { tone(c, 500, 0, 0.12, 0.12, 'sine', 1000); tone(c, 1318, 0.1, 0.25, 0.08, 'sine'); } },
  bell() { const c = ac(); if (c) for (let i = 0; i < 3; i++) { tone(c, 1318.5, i * 0.32, 0.45, 0.1, 'sine'); tone(c, 1760, i * 0.32, 0.3, 0.05, 'sine'); } },
  fanfare() { play([['C5', 1], ['C5', 1], ['C5', 1], ['E5', 2], ['G5', 1], ['E5', 1], ['G5', 2], ['C6', 4]], 0.14); },
};
