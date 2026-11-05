/** Synthesized UI sounds via Web Audio API — no audio files. */

let ctx: AudioContext | null = null;

function ac() {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx ??= new Ctor();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(
  freq: number,
  dur: number,
  type: OscillatorType,
  gain: number,
  at = 0,
  slideTo?: number,
) {
  const a = ac();
  if (!a) return;
  const t = a.currentTime + at;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur: number, gain: number) {
  const a = ac();
  if (!a) return;
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  const src = a.createBufferSource();
  const g = a.createGain();
  const f = a.createBiquadFilter();
  f.type = "highpass";
  f.frequency.value = 1800;
  g.gain.value = gain;
  src.buffer = buf;
  src.connect(f).connect(g).connect(a.destination);
  src.start();
}

export const sfx = {
  /** Rubber-stamp thump + paper click */
  stamp() {
    tone(150, 0.18, "sine", 0.55, 0, 55);
    noise(0.05, 0.25);
  },
  /** POS scanner beep */
  beep() {
    tone(1880, 0.09, "square", 0.08);
  },
  /** Reward unlocked arpeggio */
  reward() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.28, "triangle", 0.18, i * 0.09));
  },
  /** Soft denial */
  deny() {
    tone(220, 0.14, "sawtooth", 0.06);
    tone(180, 0.18, "sawtooth", 0.06, 0.1);
  },
};
