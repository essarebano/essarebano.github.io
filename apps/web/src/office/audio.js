import { claimPlayback, resumeAudio } from '../resumeAudio';

// Original synth patches. The room is silent until the visitor turns sound on,
// and audio starts only on a user gesture.
let context, master, bus, timer, step, resuming, musicFailed;
/** @type {(heard: boolean) => void} */
let musicHeard = () => {};
export let muted = true;
// An iPad or iPhone can sleep with the page open. Afterwards the old context may
// not resume, or say that it is running and stay silent, so it is not reused.
const sleeps = Boolean('audioSession' in navigator && navigator.maxTouchPoints);
let slept = false;
const broken = () =>
  context && !resuming && (slept || context.state !== 'running');
export function startAudio() {
  if (muted) return false;
  // A context starts only in a tap or key press. Trying at any other time would
  // time out and end the music.
  if (broken() && navigator.userActivation?.isActive === false) return false;
  try {
    // Claim before opening the context, so that it starts on the right route.
    claimPlayback('office', true);
    if (broken()) replace();
    else if (!context) open();
    // Every tap must ask for itself. Only the first one starts the timeout.
    else if (resuming) void context.resume().catch(() => {});
    return true;
  } catch {
    // Sound may be unavailable in a browser with restricted media access.
    context = null;
    claimPlayback('office', false);
    if (timer) {
      clearInterval(timer);
      timer = null;
      musicFailed?.();
    }
    return false;
  }
}
function open() {
  const opened = (context = new AudioContext());
  slept = false;
  master = opened.createGain();
  master.gain.value = 0.58;
  master.connect(opened.destination);
  opened.onstatechange = () => {
    if (opened === context && timer)
      musicHeard(!slept && opened.state === 'running');
  };
  if (opened.state === 'running') return;
  const attempt = (resuming = resumeAudio(opened)
    .catch(() => {
      if (opened !== context) return;
      const notify = musicFailed;
      music(false);
      void opened.close().catch(() => {});
      context = null;
      claimPlayback('office', false);
      notify?.();
    })
    .finally(() => {
      if (attempt === resuming) resuming = null;
    }));
}
/** Open a new context, and carry on with the music and the hum. */
function replace() {
  const old = context;
  const kind = air?.kind;
  air = null;
  // Close first, because browsers limit how many contexts a page can have.
  void old.close().catch(() => {});
  open();
  if (timer) {
    playBars();
    musicHeard(true);
  }
  if (kind) hum(kind);
}
document.addEventListener('visibilitychange', () => {
  if (!sleeps || !document.hidden || !context) return;
  slept = true;
  if (timer) musicHeard(false);
  void context.suspend().catch(() => {});
});
// Music and the hum last, so the next tap or key brings them back.
let returned = false;
function recover() {
  if (!broken() || !(timer || air)) return;
  if (startAudio() && timer) returned = true;
}
for (const type of ['pointerdown', 'keydown'])
  document.addEventListener(type, () => (returned = false), true);
for (const type of ['touchend', 'click', 'keydown'])
  document.addEventListener(type, recover, { capture: true, passive: true });
/** Whether the current tap has just brought the music back. */
export const musicReturned = () => returned;
/** Report when music that is playing stops or starts being heard. */
export function onMusicHeard(listener) {
  musicHeard = listener;
}
export function mute(off) {
  muted = off;
  if (off) claimPlayback('office', false);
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
let musicLevel = 1;
// Only the music bus follows the stereo. Effects keep their own levels.
export function setMusicLevel(level) {
  musicLevel = level;
  if (timer) bus.gain.setTargetAtTime(level, context.currentTime, 0.03);
}
function playBars() {
  clearInterval(timer);
  bus = context.createGain();
  bus.gain.value = musicLevel;
  bus.connect(master);
  bar();
  // The clock of an interrupted context stands still. Bars added meanwhile
  // would all sound at once when it restarts.
  timer = setInterval(() => {
    if (context.state === 'running') bar();
  }, 3200);
}
export function music(play, onFailure) {
  if (timer) {
    clearInterval(timer);
    const old = bus;
    old.gain.setTargetAtTime(0, context.currentTime, 0.07);
    setTimeout(() => old.disconnect(), 500);
    timer = null;
    musicFailed = null;
  }
  if (play) {
    if (!startAudio()) return false;
    musicFailed = onFailure;
    step = 0;
    playBars();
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

// One squeak: a pure, very short tone that leaps up and drops again.
function squeak(delay, low, high, len, gain) {
  const oscillator = context.createOscillator(),
    envelope = context.createGain();
  const t = context.currentTime + delay;
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(low, t);
  oscillator.frequency.exponentialRampToValueAtTime(high, t + len * 0.4);
  oscillator.frequency.exponentialRampToValueAtTime(low * 0.9, t + len);
  envelope.gain.setValueAtTime(0, t);
  envelope.gain.linearRampToValueAtTime(gain, t + 0.006);
  envelope.gain.exponentialRampToValueAtTime(0.0001, t + len);
  oscillator.connect(envelope).connect(master);
  oscillator.start(t);
  oscillator.stop(t + len + 0.02);
}
/** One startled squeak. */
export function peep() {
  if (startAudio()) squeak(0.04, 2300, 4100, 0.12, 0.045);
}
// A telling-off in time with his stamping feet, ending on a loud one.
export function scold() {
  if (!startAudio()) return;
  for (const [delay, low, high, len, gain] of [
    [0.09, 2100, 3000, 0.08, 0.035],
    [0.31, 2200, 3200, 0.08, 0.035],
    [0.53, 2050, 2900, 0.07, 0.03],
    [0.64, 2150, 3100, 0.07, 0.03],
    [0.97, 2300, 3700, 0.15, 0.045],
  ])
    squeak(delay, low, high, len, gain);
}
// Smaller and smaller squeaks as he nods off.
export function sigh() {
  if (!startAudio()) return;
  [2300, 2000, 1750].forEach((high, i) =>
    squeak(0.75 + i * 0.24, high * 0.8, high, 0.13, 0.016 - i * 0.004),
  );
}

// The hinge groans in steps on the way open and clicks shut.
export function creak(open) {
  if (!startAudio()) return;
  if (open)
    [131, 139, 147, 165].forEach((hz, i) =>
      tone(hz, i * 0.13, 0.16, 0.035, 'sawtooth'),
    );
  else {
    tone(147, 0, 0.16, 0.035, 'sawtooth');
    tone(82, 0.5, 0.12, 0.1, 'triangle');
  }
}
// Soft, low thumps for each pillow
export function pat() {
  if (!startAudio()) return;
  [0, 0.09, 0.18].forEach((delay, i) =>
    tone(150 - i * 18, delay, 0.14, 0.09, 'sine'),
  );
}

// Quiet moving air: filtered noise, with a low motor note for the aircon.
let air;
/** Hum like the aircon or the fan, or pass null to stop. */
export function hum(kind) {
  if (air) {
    const { gain, sources } = air;
    air = null;
    gain.gain.setTargetAtTime(0, gain.context.currentTime, 0.18);
    for (const source of sources) source.stop(gain.context.currentTime + 1);
  }
  if (!kind || muted) return;
  // Without a tap it waits in an interrupted context and starts with the rest.
  if (!startAudio() && !context) return;
  const cold = kind === 'aircon';
  const gain = context.createGain(),
    filter = context.createBiquadFilter(),
    noise = context.createBufferSource(),
    motor = context.createOscillator(),
    level = context.createGain();
  const buffer = context.createBuffer(
    1,
    context.sampleRate * 2,
    context.sampleRate,
  );
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  noise.buffer = buffer;
  noise.loop = true;
  filter.type = 'lowpass';
  filter.frequency.value = cold ? 420 : 760;
  motor.type = 'triangle';
  motor.frequency.value = cold ? 58 : 92;
  level.gain.value = cold ? 0.5 : 0.16;
  gain.gain.setValueAtTime(0, context.currentTime);
  gain.gain.setTargetAtTime(0.03, context.currentTime, 0.5);
  noise.connect(filter).connect(gain);
  motor.connect(level).connect(gain);
  gain.connect(master);
  noise.start();
  motor.start();
  air = { kind, gain, sources: [noise, motor] };
}

/** The key clicks, the starter turns the engine over and it catches. */
export function crank() {
  if (!startAudio()) return;
  tone(880, 0, 0.05, 0.05, 'triangle');
  for (let i = 0; i < 6; i++)
    tone(i % 2 ? 98 : 131, 0.24 + i * 0.07, 0.08, 0.07, 'sawtooth');
  tone(165, 0.66, 0.5, 0.07, 'sawtooth');
}

/** A collision: a burst of noise and a low thump. */
export function thud(size = 1) {
  if (!startAudio()) return;
  const now = context.currentTime;
  const length = Math.round(context.sampleRate * 0.15 * size);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++)
    data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2;
  const noise = context.createBufferSource(),
    gain = context.createGain();
  noise.buffer = buffer;
  gain.gain.value = 0.16;
  noise.connect(gain).connect(master);
  noise.start(now);
  tone(74, 0, 0.3 * size, 0.24, 'triangle');
  tone(47, 0.03, 0.4 * size, 0.2);
}
/** Nitro: air that rushes past, over a note that climbs. */
export function whoosh() {
  if (!startAudio()) return;
  const now = context.currentTime;
  const length = Math.round(context.sampleRate * 0.9);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++)
    data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const noise = context.createBufferSource(),
    filter = context.createBiquadFilter(),
    gain = context.createGain();
  noise.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(300, now);
  filter.frequency.exponentialRampToValueAtTime(2600, now + 0.5);
  gain.gain.value = 0.2;
  noise.connect(filter).connect(gain).connect(master);
  noise.start(now);
  tone(110, 0, 0.5, 0.06, 'sawtooth');
  tone(220, 0.1, 0.6, 0.04, 'sawtooth');
}
let tires;
/** Tires that slide: from 0 to 1, or null for silence. Like the engine it never
 * starts sound by itself. */
export function squeal(amount) {
  if (tires && (!amount || tires.gain.context !== context)) {
    const { gain, noise } = tires;
    tires = null;
    gain.gain.setTargetAtTime(0, gain.context.currentTime, 0.05);
    noise.stop(gain.context.currentTime + 0.4);
  }
  if (!amount || muted || context?.state !== 'running') return;
  if (!tires) {
    const length = context.sampleRate;
    const buffer = context.createBuffer(1, length, length);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const noise = context.createBufferSource(),
      filter = context.createBiquadFilter(),
      gain = context.createGain();
    noise.buffer = buffer;
    noise.loop = true;
    filter.type = 'bandpass';
    filter.Q.value = 9;
    gain.gain.value = 0;
    noise.connect(filter).connect(gain).connect(master);
    noise.start();
    tires = { gain, filter, noise };
  }
  const t = context.currentTime;
  tires.filter.frequency.setTargetAtTime(700 + 500 * amount, t, 0.08);
  tires.gain.gain.setTargetAtTime(0.1 + 0.08 * amount, t, 0.06);
}
/** A new best score or a goal: four notes up. */
export function fanfare() {
  if (!startAudio()) return;
  [523, 659, 784, 1047].forEach((hz, i) =>
    tone(hz, i * 0.09, i > 2 ? 0.5 : 0.16, 0.09, 'triangle'),
  );
}

let motor;
/** The car in the race: 0 idles, 1 is a full rev and null turns it off. It
 * never starts sound by itself, because it does not follow a tap. */
export function engine(revs) {
  if (motor && (revs === null || motor.gain.context !== context)) {
    const { gain, voices } = motor;
    motor = null;
    gain.gain.setTargetAtTime(0, gain.context.currentTime, 0.08);
    for (const voice of voices) voice.stop(gain.context.currentTime + 0.5);
  }
  if (revs === null || muted || context?.state !== 'running') return;
  if (!motor) {
    const gain = context.createGain(),
      filter = context.createBiquadFilter();
    gain.gain.value = 0;
    filter.type = 'lowpass';
    const voices = [1, 1.5].map((ratio) => {
      const voice = context.createOscillator();
      voice.type = ratio > 1 ? 'triangle' : 'sawtooth';
      voice.connect(filter);
      voice.start();
      return voice;
    });
    filter.connect(gain).connect(master);
    motor = { gain, filter, voices };
  }
  const t = context.currentTime;
  const { gain, filter, voices } = motor;
  voices.forEach((voice, i) =>
    voice.frequency.setTargetAtTime((42 + 62 * revs) * (1 + i / 2), t, 0.05),
  );
  filter.frequency.setTargetAtTime(150 + 420 * revs, t, 0.05);
  gain.gain.setTargetAtTime(0.02 + 0.022 * revs, t, 0.08);
}
