// Synthesised pier sounds: no audio files, just oscillators and filtered
// noise shaped into splashes, a reel click, a bite plip and a landed thump.
// Everything is created lazily on the first user gesture, as browsers ask.

let ctx = null;
let muted = false;

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted || !ensure()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, filterFreq, gain = 0.15, delay = 0) {
  if (muted || !ensure()) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = filterFreq;
  const amp = ctx.createGain(); amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  unlock() { ensure(); },
  toggleMute() { muted = !muted; return muted; },
  get muted() { return muted; },
  cast() { noise(0.35, 2400, 0.06); tone(620, 0.3, 'sine', 0.04, 240); },
  splash(big = false) { noise(big ? 0.55 : 0.3, big ? 900 : 1400, big ? 0.22 : 0.12); },
  nibble() { tone(880, 0.09, 'sine', 0.06, 660); },
  bite() { tone(1180, 0.16, 'triangle', 0.16, 1560); noise(0.2, 1800, 0.1); },
  reelClick() { tone(1900, 0.03, 'square', 0.025); },
  strain() { tone(140, 0.22, 'sawtooth', 0.045, 190); },
  snap() { noise(0.12, 4000, 0.2); tone(1500, 0.25, 'sine', 0.1, 300); },
  landed() { noise(0.4, 700, 0.2); tone(392, 0.35, 'triangle', 0.12); tone(587, 0.45, 'triangle', 0.12, null, 0.12); },
  coin() { tone(1320, 0.12, 'square', 0.06); tone(1760, 0.22, 'square', 0.06, null, 0.09); },
  buy() { tone(740, 0.14, 'triangle', 0.12); tone(1108, 0.24, 'triangle', 0.12, null, 0.1); },
  denied() { tone(220, 0.2, 'triangle', 0.1, 174); },
  gull() { tone(1560, 0.28, 'sine', 0.035, 980); tone(1420, 0.22, 'sine', 0.028, 900, 0.32); },
};
