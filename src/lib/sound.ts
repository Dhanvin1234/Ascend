let ctx: AudioContext | null = null;
let enabled = true;
export function setSoundEnabled(v: boolean) { enabled = v; }

/** Must be called from a user gesture once so iOS allows audio later. */
export function unlockAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch { /* no audio */ }
}

function tone(freq: number, start: number, dur: number, gain = 0.25) {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine';
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, ctx.currentTime + start);
  g.gain.linearRampToValueAtTime(gain, ctx.currentTime + start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
  o.connect(g).connect(ctx.destination);
  o.start(ctx.currentTime + start);
  o.stop(ctx.currentTime + start + dur + 0.05);
}

export function playRestDone() {
  if (!enabled) return;
  unlockAudio();
  tone(880, 0, 0.18);
  tone(880, 0.25, 0.18);
  tone(1320, 0.5, 0.4);
}

export function playTick() {
  if (!enabled) return;
  unlockAudio();
  tone(660, 0, 0.08, 0.12);
}

export function playPr() {
  if (!enabled) return;
  unlockAudio();
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.3, 0.2));
}
