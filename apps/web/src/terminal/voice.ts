import type { Mood } from './dialogue.ts';
export const rate = 24000;
interface Note {
  nasal: boolean;
  len: number;
  offset: number;
  shape: number[];
  tone: number;
  volume: number;
  turn: number;
  crest: number;
  flutter: number;
  depth: number;
  seed: number;
  catchAt?: number;
}
interface Beat {
  id: number;
  at: number;
  duration: number;
  voices: Note[];
}
interface Pickup {
  kind: string;
  at: number;
  duration: number;
  pitch: number;
  seed: number;
  volume: number;
}
interface Score {
  text: string;
  letters: { g: string; when: number }[];
  beats: Beat[];
  duration: number;
  delivery: string;
  pre?: Pickup;
}
const colors = {
  calm: { label: 'Calm', pitch: 1, stretch: 1, gain: 1, lift: 0 },
  bright: {
    label: 'Bright',
    pitch: 1.046,
    stretch: 0.94,
    gain: 0.98,
    lift: 0.05,
  },
  sleepy: {
    label: 'Sleepy',
    pitch: 0.875,
    stretch: 1.19,
    gain: 0.68,
    lift: -0.05,
  },
  curious: {
    label: 'Curious',
    pitch: 1.025,
    stretch: 1.035,
    gain: 0.94,
    lift: 0.12,
  },
  delighted: {
    label: 'Delighted',
    pitch: 1.105,
    stretch: 0.885,
    gain: 1,
    lift: 0.085,
  },
  cozy: {
    label: 'Cozy',
    pitch: 0.955,
    stretch: 1.105,
    gain: 0.84,
    lift: -0.025,
  },
};
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
function dice(text: string, take: number) {
  let s = 2166136261;
  for (const c of text) s = Math.imul(s ^ c.codePointAt(0)!, 16777619);
  s = (s + Math.imul(take + 1, 0x9e3779b1)) >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
function interpret(part: string) {
  if (
    /[?？]/.test(part) ||
    /\b(welcome back|remember|recognize|curious|wonder|familiar)\b/i.test(part)
  )
    return 3;
  if (
    /♡|❤|\b(mmm|aww+|thanks?|thank you|love|like exploring|sweet|comfy|hug|gentle|cozy|missed you)\b/i.test(
      part,
    )
  )
    return 1;
  if (
    /^(hi|hello|hey|okay|ok|yes|sure|got it|i see|i hear you|right|understood|here)\b/i.test(
      part,
    )
  )
    return 0;
  return /[!！]|\b(surprise|amazing|wow|fantastic|discovery|hooray|exciting|incredible|did it)\b/i.test(
    part,
  )
    ? 2
    : 0;
}
function basePlan(
  text: string,
  style = 'auto',
  bond = 0.65,
  pace = 1,
  take = 0,
  command = false,
) {
  const letters: Score['letters'] = [],
    beats: Beat[] = [],
    readout: Score = { text, letters, beats, duration: 0, delivery: 'clear' };
  if (command || !text.trim()) return readout;
  const rand = dice(text, take),
    between = (a: number, b: number) => a + (b - a) * rand();
  const tech = style === 'technical';
  const shapes = [0.13, -0.12, 0.065, -0.055, 0.018, -0.16, 0.105, -0.018];
  const inflection = shapes[take % shapes.length];
  let time = 0.025;
  const parts =
    text.match(
      /`[^`]*`|[^,.?!;:…—。！？，、`\n]+[,!?.;:…—。！？，、]*|[\s\S]/gu,
    ) || [];
  for (const piece of parts) {
    const part = piece.trim(),
      start = time;
    const voiced = /[\p{L}\p{N}]/u.test(part) && !part.startsWith('`');
    const intent = tech
      ? 0
      : style === 'auto'
        ? interpret(part)
        : Number(style);
    const chars = Array.from(segmenter.segment(piece), (x) => x.segment);
    const weights = chars.map((g) =>
      /\s/.test(g) ? 0.46 : /[.,!?…:;]/.test(g) ? 0.55 : 1,
    );
    const weight = weights.reduce((a, b) => a + b, 0);
    let span = voiced
      ? Math.max(
          [0.226, 0.322, 0.343, 0.42][intent] * (1 - 0.6 * inflection),
          weight / (pace * [30, 25, 35, 29][intent]),
        )
      : part.startsWith('`')
        ? Math.min(0.85, weight / 37)
        : 0.018;
    span *= between(0.955, 1.06) * (1 - inflection * 0.35);
    const starts = [start];
    for (const [j, g] of chars.entries()) {
      if (j && /\s/.test(chars[j - 1]) && !/\s/.test(g)) starts.push(time);
      letters.push({ g, when: time });
      time += (span * weights[j]) / weight;
    }
    const end = start + span;
    if (voiced) {
      const spacing =
        (tech ? 1.32 : 0.82) +
        0.11 * Number(text.length > 95) -
        bond * 0.15 -
        (intent === 2 ? 0.12 : 0);
      const count = clamp(
        Math.round(span / spacing + between(-0.23, 0.23)),
        1,
        Math.max(1, Math.floor(span / 0.435)),
      );
      let left = start;
      for (let k = 0; k < count; k++) {
        const final = k === count - 1;
        const aim = start + (span * (k + 1)) / count;
        let edge = final
          ? end
          : starts.reduce(
              (prev, v) =>
                Math.abs(v - aim) < Math.abs(prev - aim) ? v : prev,
              aim + 0.15,
            );
        if (
          !final &&
          (Math.abs(edge - aim) > 0.105 ||
            edge - left < 0.36 ||
            end - edge < 0.36)
        )
          edge = aim;
        const slot = edge - left;
        // Punctuation and intent anchor the finish. Softer supporting calls fill longer clauses.
        const supporting = [
          [0, 0, 0, 3],
          [1, 0, 1, 1],
          [0, 2, 2, 0],
          [0, 3, 0, 3],
        ][intent];
        let id = final
          ? intent
          : tech
            ? 0
            : supporting[Math.floor(rand() * supporting.length)];
        if (!final && id === beats.at(-1)?.id) id = id === 0 ? intent : 0;
        if (!final && intent === 0 && bond < 0.55) id = 0;
        const pair = id > 1,
          prior = beats.at(-1);
        const accented = (beats.length + take) % 2 === 0;
        const stretch = [0.94, 1.12, 0.96, 1.07][id];
        let duration = clamp(
          (slot * between(0.55, 0.82) + 0.02 * bond) * stretch,
          pair ? 0.235 : 0.123,
          tech ? 0.19 : pair ? 0.52 : id === 1 ? 0.385 : 0.272,
        );
        if (
          prior &&
          prior.id === id &&
          Math.abs(prior.duration - duration) < 0.03
        )
          duration *= 0.8;
        duration = Math.min(
          duration * between(0.91, 1.09) * (1 - inflection * 0.93),
          slot * 0.91,
        );
        const slack = Math.max(0, slot - duration);
        const at =
          left +
          slack *
            (final && count > 1
              ? 0.94
              : final
                ? between(0.15, 0.45)
                : between(0.02, 0.23));
        const lift =
          (accented ? 0.038 : -0.036) +
          between(-0.042, 0.042) +
          inflection * 0.51;
        const accent = between(0.73, 0.9);
        const gap = pair ? between(0.013, 0.047) : 0;
        const split = clamp(
          between(0.39, 0.51) + (accented ? -0.046 : 0.047),
          0.33,
          0.57,
        );
        const question = /[?？]/.test(part);
        const scale = tech ? 0.44 : final ? 0.91 : 0.72;
        const color = tech ? 0.86 : 1 + between(-0.08, 0.075) - 0.05 * bond;
        const voices: Note[] = [];
        for (let j = 0; j < (pair ? 2 : 1); j++) {
          const len = pair
            ? (duration - gap) * (j === 0 ? split : 1 - split)
            : duration;
          const offset = j === 0 ? 0 : duration - len;
          const nasal = id === 1 || (id === 3 && j === 1);
          const gestures = [
            [425, 546, 592, 445],
            [391, 455, 560, 350],
            j ? [612, 790, 874, 576] : [485, 670, 739, 560],
            j
              ? question
                ? [451, 537, 653, 834]
                : [497, 617, 695, 487]
              : [418, 592, 648, 487],
          ];
          // Skip, settle, scoop, and hover. Keep the question tail rising.
          const motif = (take + beats.length) % 4;
          const contour = [
            [1, 1.04, 1, 0.95],
            [1.14, 1.08, 0.94, 0.9],
            [1.09, 0.84, 1.04, 1.12],
            [0.94, 1.1, 0.94, 1.06],
          ][motif];
          const stress = pair && !accented ? (j === 0 ? 1.13 : 0.89) : 1;
          const shape = gestures[id].map(
            (p, l) =>
              p *
              stress *
              (question && j === 1 && l === 3 ? 1.02 : contour[l]) *
              (1 +
                lift +
                between(-0.058, 0.058) +
                (l === 2 ? inflection * 0.55 : 0) +
                (l === 3 && !question ? between(-0.09, 0.08) : 0)),
          );
          const tone = clamp(color + between(-0.055, 0.055), 0.65, 1.2);
          const volume =
            scale *
            between(0.88, 1) *
            (pair && j === (accented ? 0 : 1) ? accent : 1);
          voices.push({
            nasal,
            len,
            offset,
            shape,
            tone,
            volume,
            turn: between(0.17, 0.34),
            crest: between(0.46, 0.72),
            flutter: between(8, 15),
            depth: between(0.002, 0.014) + bond * (id === 1 ? 0.033 : 0.009),
            seed: (rand() * 0xffffffff) >>> 0,
          });
        }
        beats.push({ id, at, duration, voices });
        left = edge;
      }
    }
    const pause = /…|\.{3}/.test(part)
      ? 0.36
      : /[?!.。！？]/.test(part)
        ? 0.226
        : /[,;:、，—]/.test(part)
          ? 0.145
          : 0;
    time =
      end + pause * between(0.87, 1.18) + (piece.includes('\n') ? 0.16 : 0);
  }
  readout.duration =
    Math.max(
      letters.at(-1)?.when || 0,
      ...beats.map((b) => b.at + b.duration),
    ) + 0.086;
  return readout;
}
// Formant voice with independent vowel length, accent, nasal onset and pitch contours.
function mixNote(dest: Float32Array, at: number, n: Note) {
  let seed = n.seed,
    phase = 0,
    last = 0;
  const len = Math.round(rate * n.len),
    base = Math.round(rate * at),
    tau = 2 * Math.PI;
  const sound = new Float32Array(len);
  const bump = (x: number) => Math.exp(-0.5 * x * x);
  const smooth = (a: number, b: number, x: number) => {
    const v = clamp((x - a) / (b - a), 0, 1);
    return v * v * (3 - 2 * v);
  };
  const [a, b, c, d] = n.shape;
  let peak = 0.01;
  for (let i = 0; i < len; i++) {
    const u = i / len,
      t = i / rate;
    const p =
      (u < n.turn
        ? a + (b - a) * smooth(0, n.turn, u)
        : u < n.crest
          ? b + (c - b) * smooth(n.turn, n.crest, u)
          : c + (d - c) * smooth(n.crest, 1, u)) *
      (1 +
        n.depth * u * Math.sin(tau * t * n.flutter) +
        0.004 * Math.sin(21 * tau * t));
    phase += (tau * p) / rate;
    const open =
      (n.nasal ? smooth(0.17, 0.43, u) : smooth(0.067, 0.245, u)) *
      (1 - 0.32 * smooth(0.68, 1, u));
    const amp =
      (n.nasal
        ? 0.45 * smooth(0, 0.09, u) + 0.55 * smooth(0.22, 0.47, u)
        : 0.14 * smooth(0, 0.1, u) + 0.86 * smooth(0.1, 0.28, u)) *
      (1 - 0.18 * u) *
      (1 - smooth(0.68, 1, u));
    const f1 = (335 + open * 538) * n.tone,
      f2 = (2220 + 310 * open + 211 * u) * n.tone;
    let v = 0,
      power = 0;
    for (let h = 1; h <= 9; h++) {
      const f = h * p;
      let mag =
        0.21 / (h * Math.sqrt(h)) +
        (0.47 + 0.52 * open) * bump((f - f1) / 211) +
        open * (0.36 * bump((f - f2) / 244) + 0.146 * bump((f - 3620) / 268));
      if (h === 1) mag += 0.48 + 0.69 * (1 - open);
      if (h === 2) mag += 0.1;
      v += mag * Math.sin(h * phase + 0.32 * h * Math.sqrt(h));
      power += mag * mag;
    }
    v =
      v / Math.sqrt(power) +
      0.13 * open * Math.sin(2.014 * phase + 0.24 * Math.sin(3 * phase));
    if (n.nasal) v += 0.158 * (1 - open) * Math.sin(0.5 * phase);
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const white = seed / 2147483648 - 1,
      noise = white - last;
    last = white;
    const hit = n.nasal
      ? 0
      : 0.29 * bump((t - 0.01) / 0.0029) + 0.113 * bump((t - 0.017) / 0.006);
    sound[i] =
      Math.tanh(0.89 * (amp * (v + 0.017 * noise) + noise * hit)) *
      Math.min(1, t / 0.005, (len - i) / (0.011 * rate));
    peak = Math.max(peak, Math.abs(sound[i]));
  }
  const gain = (0.56 * n.volume) / peak;
  for (let i = 0; i < len; i++) {
    const x =
        sound[i] *
        gain *
        (n.catchAt
          ? 1 - 0.93 * Math.exp(-0.5 * ((i / rate - n.catchAt) / 0.009) ** 2)
          : 1),
      j = base + i;
    dest[j] += x;
    dest[j + 678] += 0.044 * x;
    dest[j + 1330] += 0.026 * x;
  }
}
export function render(p: Score) {
  const dest = new Float32Array(Math.ceil(rate * p.duration));
  if (p.pre) mixPickup(dest, p.pre);
  for (const beat of p.beats)
    for (const note of beat.voices) mixNote(dest, beat.at + note.offset, note);
  return dest;
}

function plan(
  text: string,
  style = 'auto',
  bond = 0.65,
  pace = 1,
  take = 0,
  command = false,
  delivery = 'auto',
  cooldown = 0,
) {
  const p = basePlan(text, style, bond, pace, take, command);
  p.delivery = 'clear';
  if (
    !p.beats.length ||
    style === 'technical' ||
    text.trimStart().startsWith('`')
  )
    return p;
  const first = p.beats[0],
    note = first.voices[0];
  const rand = dice('delivery/' + take + '/' + text, 0);
  if (delivery === 'auto') {
    if (cooldown || rand() > 0.25 + 0.11 * bond) return p;
    // Choose a gesture from the opening clause, even if it begins with a supporting call.
    const intent =
      style === 'auto'
        ? interpret(text.split(/(?<=[,.!?…;。！？])/u)[0].trim())
        : Number(style);
    const pool = [
      ['pause', 'pause', 'he'],
      ['long', 'long', 'he'],
      bond < 0.35 ? ['he'] : ['he', 'catch', 'he', 'catch'],
      ['hm', 'hm', 'pause', 'he'],
    ][intent];
    const thinking =
      style === 'auto' &&
      /^(let me (think|see|check)|i wonder|i think|maybe|i’m not sure|i'm not sure|i’m still learning)\b/i.test(
        text.trim(),
      );
    delivery = thinking ? 'hm' : pool[Math.floor(rand() * pool.length)];
  }
  if (delivery === 'clear') return p;
  p.delivery = delivery;
  const shift = (dt: number, from = 0) => {
    for (const l of p.letters) if (l.when >= from) l.when += dt;
    for (const b of p.beats) if (b.at >= from) b.at += dt;
    p.duration += dt;
  };
  if (delivery === 'hm' || delivery === 'he') {
    const thinking = delivery === 'hm';
    const duration =
      (thinking ? 0.152 + 0.041 * rand() : 0.082 + 0.032 * rand()) /
      Math.sqrt(pace);
    const at = 0.008;
    p.pre = {
      at,
      duration,
      kind: delivery,
      pitch: clamp(note.shape[0], 380, 530) * (0.96 + 0.072 * rand()),
      seed: note.seed,
      volume: 0.9 + 0.12 * bond,
    };
    // Remove most of the original leading silence while keeping the typewriter behind the pickup.
    const start = at + duration + (thinking ? 0.05 : 0.027);
    shift(start - Math.min(first.at - 0.012, p.letters[0].when));
  } else if (delivery === 'pause') {
    const gap = (0.059 + 0.047 * rand()) / pace;
    if (first.voices.length === 2) {
      const second = first.voices[1];
      shift(gap, first.at + second.offset);
      second.offset += gap;
      first.duration += gap;
    } else shift(gap);
  } else if (delivery === 'long') {
    const last = first.voices.at(-1)!;
    const extra = clamp(last.len * (0.27 + rand() * 0.24), 0.044, 0.109);
    shift(extra, first.at + first.duration * 0.76);
    last.len += extra;
    last.depth += 0.009;
    first.duration += extra;
  } else if (delivery === 'catch') {
    // A brief constriction within the vowel. No extra syllable or consonant.
    const target =
      first.voices.find((v) => v.len >= 0.1) ?? first.voices.at(-1)!;
    target.catchAt = target.len * (0.35 + 0.08 * rand());
  }
  return p;
}
// Closed-mouth hum or short, aspirated pickup. Both use the register of the next note.
function mixPickup(dest: Float32Array, cue: Pickup) {
  const { kind, duration, pitch, volume } = cue,
    hm = kind === 'hm';
  const len = Math.round(duration * rate),
    base = Math.round(cue.at * rate),
    tau = 2 * Math.PI;
  let phase = 0,
    seed = cue.seed,
    low = 0,
    high = 0;
  for (let i = 0; i < len; i++) {
    const u = i / len;
    const f =
      pitch *
      (hm
        ? 0.905 - 0.12 * Math.sin(Math.PI * u) + 0.215 * u * u
        : 1.01 + 0.275 * Math.sin(Math.PI * u * 0.76));
    phase += (tau * f) / rate;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = seed / 2147483648 - 1;
    low += 0.29 * (noise - low);
    high += 0.74 * (noise - high);
    const air = high - low;
    const env = Math.sin(Math.PI * u) ** (hm ? 1.12 : 1.45);
    const voice =
      Math.sin(phase) +
      0.195 * Math.sin(2 * phase + 0.25) +
      0.078 * Math.sin(3 * phase);
    const v = hm
      ? 0.198 * (voice + 0.065 * Math.sin(phase * 0.5) + 0.049 * air)
      : 0.204 * air * (1.42 - u) +
        0.131 * voice * Math.min(1, u * u * 4) +
        0.032 * Math.sin(5 * phase) * u;
    dest[base + i] += v * volume * env;
  }
}

// Color an existing score after planning, retaining the exact call sequence and letter order.
function colorScore(p: Score, id: Mood) {
  const c = colors[id];
  if (!p.beats.length || id === 'calm') return p;
  const scale = c.stretch;
  p.duration *= scale;
  for (const letter of p.letters) letter.when *= scale;
  if (p.pre) {
    p.pre.at *= scale;
    p.pre.duration *= scale;
    p.pre.pitch *= c.pitch;
    p.pre.volume *= c.gain;
  }
  for (const beat of p.beats) {
    beat.at *= scale;
    beat.duration *= scale;
    for (const note of beat.voices) {
      note.len *= scale;
      note.offset *= scale;
      if (note.catchAt) note.catchAt *= scale;
      note.shape = note.shape.map(
        (hz, i) => hz * c.pitch * (1 + c.lift * [0, 0.28, 0.65, 1][i]),
      );
      note.volume *= c.gain;
      note.flutter /= scale;
    }
  }
  return p;
}

export function scoreReply(
  text: string,
  mood: Mood,
  questions: number,
  take: number,
  cooldown: number,
  cue = false,
) {
  const delivery = cue
    ? 'clear'
    : mood === 'sleepy' && !take && !cooldown
      ? 'hm'
      : 'auto';
  const score = plan(
    cue ? 'Oh?' : text,
    cue ? '3' : 'auto',
    Math.min(1, questions / 7),
    1,
    take,
    false,
    delivery,
    cooldown,
  );
  if (cue)
    for (const beat of score.beats)
      for (const note of beat.voices) note.volume *= 0.53;
  return colorScore(score, mood);
}
