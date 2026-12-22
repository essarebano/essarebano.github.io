import { claimPlayback, resumeAudio } from '../resumeAudio';

// Original synth patches. The room is silent until the visitor turns sound on,
// and audio starts only on a user gesture.
let context, master, bus, timer, step, resuming, musicFailed;
export let muted = true;
export function startAudio() {
  if (muted) return false;
  try {
    if (!context) {
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.58;
      master.connect(context.destination);
    }
    if (context.state !== 'running' && !resuming) {
      resuming = resumeAudio(context)
        .catch(() => {
          const notify = musicFailed;
          music(false);
          void context.close().catch(() => {});
          context = null;
          notify?.();
        })
        .finally(() => {
          resuming = null;
        });
    }
    return true;
  } catch {
    // Sound may be unavailable in a browser with restricted media access.
    context = null;
    return false;
  }
}
export function mute(off) {
  muted = off;
  claimPlayback('music', Boolean(timer) && !off);
  if (!context) return;
  master.gain.setTargetAtTime(off ? 0 : 0.58, context.currentTime, 0.035);
}
function tone(
  hz,
  delay,
  len,
  gain,
  kind = 'sine',
  output = master,
  attack = 0.012,
) {
  const oscillator = context.createOscillator(),
    envelope = context.createGain();
  const t = context.currentTime + delay;
  oscillator.type = kind;
  oscillator.frequency.value = hz;
  envelope.gain.setValueAtTime(0, t);
  envelope.gain.linearRampToValueAtTime(gain, t + attack);
  envelope.gain.exponentialRampToValueAtTime(0.0001, t + len);
  oscillator.connect(envelope).connect(output);
  oscillator.start(t);
  oscillator.stop(t + len + 0.1);
}
export function chirp(a = 523, b = 659) {
  if (!startAudio()) return false;
  tone(a, 0, 0.21, 0.1);
  tone(b, 0.083, 0.24, 0.09);
}
export function boot() {
  if (!startAudio()) return false;
  [110, 164.81, 220, 329.63, 415.3, 493.88, 659.25, 830.61].forEach((f, i) => {
    const t = i * 0.021;
    tone(f, t, 1.7, 0.086, 'sine', master, 0.12);
    tone(f * 1.003, t, 1.4, 0.031, 'triangle', master, 0.16);
    tone(f * 2, t, 0.9, 0.026, 'sine', master, 0.09);
  });
}
const progression = [
  [38, 45, 54, 57, 61],
  [35, 42, 52, 54, 57],
  [40, 47, 55, 59, 62],
  [33, 40, 52, 56, 59],
];
function bar() {
  const chord = progression[step++ % 4];
  const hz = (n) => 440 * 2 ** ((n - 69) / 12);
  chord.forEach((n, i) =>
    tone(hz(n), i * 0.045, 3.9, i === 0 ? 0.11 : 0.065, 'sine', bus, 0.08),
  );
  [3, 4, 2, 3].forEach((k, i) => {
    let f = hz(chord[k] + 12);
    tone(f, [0.44, 1.04, 1.63, 2.45][i], 1.95, 0.046, 'triangle', bus, 0.047);
    tone(f * 2, [0.44, 1.04, 1.63, 2.45][i], 1.3, 0.01, 'sine', bus);
  });
}
export function music(play, onFailure) {
  // Claim before starting so the context opens on the right route.
  claimPlayback('music', play && !muted);
  if (timer) {
    clearInterval(timer);
    const old = bus;
    old.gain.setTargetAtTime(0, context.currentTime, 0.07);
    setTimeout(() => old.disconnect(), 500);
    timer = null;
    musicFailed = null;
  }
  if (play) {
    if (!startAudio()) {
      claimPlayback('music', false);
      return false;
    }
    musicFailed = onFailure;
    bus = context.createGain();
    bus.connect(master);
    step = 0;
    bar();
    timer = setInterval(bar, 3200);
  }
  return true;
}

// Short caster clicks, an accelerating swivel, then a landing chord.
export function chairSound(kind) {
  if (!startAudio()) return;
  const notes = {
    nudge: [260, 195],
    spin: [294, 392, 494, 587, 494, 392],
    flight: [392, 494, 587, 784, 988, 1175, 1568],
    land: [196, 294, 392],
  }[kind];
  notes.forEach((frequency, i) => {
    tone(
      frequency,
      i * (kind === 'spin' ? 0.115 : 0.075),
      0.18,
      0.075,
      'triangle',
    );
  });
}

// Quiet notes that sink with the breath as Dedenne nods off.
export function sigh() {
  if (!startAudio()) return;
  [466, 415, 349, 294].forEach((frequency, i) =>
    tone(frequency, 0.7 + i * 0.13, 0.34, 0.03, 'sine', master, 0.08),
  );
}
