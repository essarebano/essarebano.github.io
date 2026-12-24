import type { Mood } from './dialogue.ts';
export const rate = 24000;
interface Note {
  /** A low, breathy murmur instead of a sharp squeak. */
  soft: boolean;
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
  grumpy: { pitch: 1, stretch: 1, gain: 1, lift: 0 },
  energetic: {
    pitch: 1.046,
    stretch: 0.94,
    gain: 0.98,
    lift: 0.05,
  },
  sleepy: {
    pitch: 0.875,
    stretch: 1.19,
    gain: 0.68,
    lift: -0.05,
  },
  curious: {
    pitch: 1.025,
    stretch: 1.035,
    gain: 0.94,
    lift: 0.12,
  },
  delighted: {
    pitch: 1.105,
    stretch: 0.885,
    gain: 1,
    lift: 0.085,
  },
  cozy: {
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
function basePlan(text: string, bond: number, take: number) {
  const letters: Score['letters'] = [],
    beats: Beat[] = [],
    readout: Score = { text, letters, beats, duration: 0, delivery: 'clear' };
  if (!text.trim()) return readout;
  const rand = dice(text, take),
    between = (a: number, b: number) => a + (b - a) * rand();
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
    const intent = interpret(part);
    const chars = Array.from(segmenter.segment(piece), (x) => x.segment);
    const weights = chars.map((g) =>
      /\s/.test(g) ? 0.46 : /[.,!?…:;]/.test(g) ? 0.55 : 1,
    );
    const weight = weights.reduce((a, b) => a + b, 0);
    let span = voiced
      ? Math.max(
          [0.226, 0.322, 0.343, 0.42][intent] * (1 - 0.6 * inflection),
          weight / [30, 25, 35, 29][intent],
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
        0.82 +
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
          pair ? 0.52 : id === 1 ? 0.385 : 0.272,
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
        const scale = final ? 0.91 : 0.72;
        const color = 1 + between(-0.08, 0.075) - 0.05 * bond;
        const voices: Note[] = [];
        for (let j = 0; j < (pair ? 2 : 1); j++) {
          const len = pair
            ? (duration - gap) * (j === 0 ? split : 1 - split)
            : duration;
          const offset = j === 0 ? 0 : duration - len;
          const soft = id === 1 || (id === 3 && j === 1);
          const gestures = [
            [1900, 2750, 2600, 1800],
            [1250, 1480, 1420, 1150],
            j ? [2500, 3500, 3650, 2400] : [2100, 3000, 3150, 2300],
            j
              ? question
                ? [1900, 2300, 2900, 3700]
                : [2000, 2650, 2800, 1950]
              : [1800, 2500, 2600, 1950],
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
            soft,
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
// A squeak is nearly a pure whistle. It leaps to its peak, falls away and
// repeats while the syllable lasts. A soft note purrs on one low breath.
function mixNote(dest: Float32Array, at: number, n: Note) {
  let seed = n.seed,
    phase = 0,
    last = 0;
  const len = Math.round(rate * n.len),
    base = Math.round(rate * at),
    tau = 2 * Math.PI;
  const smooth = (a: number, b: number, x: number) => {
    const v = clamp((x - a) / (b - a), 0, 1);
    return v * v * (3 - 2 * v);
  };
  const [a, b, c, d] = n.shape;
  const squeaks = n.soft ? 1 : Math.max(1, Math.round(n.len / 0.115));
  const gain = (n.soft ? 0.34 : 0.3) * n.volume;
  for (let i = 0; i < len; i++) {
    const t = i / rate,
      along = (i / len) * squeaks,
      turn = Math.min(squeaks - 1, Math.floor(along)),
      u = along - turn;
    const p =
      (u < n.turn
        ? a + (b - a) * smooth(0, n.turn, u)
        : u < n.crest
          ? b + (c - b) * smooth(n.turn, n.crest, u)
          : c + (d - c) * smooth(n.crest, 1, u)) *
      n.tone *
      // Each repeat is a little lower, and none is perfectly steady.
      (1 - 0.06 * turn) *
      (1 + n.depth * Math.sin(tau * t * n.flutter));
    phase += (tau * p) / rate;
    const envelope =
      smooth(0, n.soft ? 0.18 : 0.09, u) *
      (1 - smooth(n.soft ? 0.55 : 0.42, 1, u)) *
      (1 - 0.16 * turn);
    const purr = n.soft ? 0.72 + 0.28 * Math.sin(tau * 27 * t) : 1;
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const white = seed / 2147483648 - 1,
      air = white - last;
    last = white;
    let v = Math.sin(phase);
    // Overtones stay below the highest pitch this sample rate can hold.
    if (2 * p < rate * 0.42) v += (n.soft ? 0.3 : 0.16) * Math.sin(2 * phase);
    if (3 * p < rate * 0.42) v += 0.06 * Math.sin(3 * phase);
    const x =
      (v + (n.soft ? 0.05 : 0.025) * air) *
      envelope *
      purr *
      gain *
      (n.catchAt
        ? 1 - 0.93 * Math.exp(-0.5 * ((t - n.catchAt) / 0.009) ** 2)
        : 1);
    const j = base + i;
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
  bond: number,
  take: number,
  delivery: string,
  cooldown: number,
) {
  const p = basePlan(text, bond, take);
  if (
    !p.beats.length ||
    delivery === 'clear' ||
    text.trimStart().startsWith('`')
  )
    return p;
  const first = p.beats[0],
    note = first.voices[0];
  const rand = dice('delivery/' + take + '/' + text, 0);
  if (delivery === 'auto') {
    if (cooldown || rand() > 0.25 + 0.11 * bond) return p;
    // Choose a gesture from the opening clause, even if it begins with a supporting call.
    const intent = interpret(text.split(/(?<=[,.!?…;。！？])/u)[0].trim());
    const pool = [
      ['pause', 'chatter', 'sniff'],
      ['long', 'long', 'sniff'],
      bond < 0.35 ? ['sniff'] : ['sniff', 'catch', 'sniff', 'catch'],
      ['chatter', 'chatter', 'pause', 'sniff'],
    ][intent];
    const thinking =
      /^(let me (think|see|check)|i wonder|i think|maybe|i’m not sure|i'm not sure|i’m still learning)\b/i.test(
        text.trim(),
      );
    delivery = thinking ? 'chatter' : pool[Math.floor(rand() * pool.length)];
  }
  p.delivery = delivery;
  const shift = (dt: number, from = 0) => {
    for (const l of p.letters) if (l.when >= from) l.when += dt;
    for (const b of p.beats) if (b.at >= from) b.at += dt;
    p.duration += dt;
  };
  if (delivery === 'chatter' || delivery === 'sniff') {
    const thinking = delivery === 'chatter';
    const duration = thinking ? 0.152 + 0.041 * rand() : 0.082 + 0.032 * rand();
    const at = 0.008;
    p.pre = {
      at,
      duration,
      kind: delivery,
      pitch: clamp(note.shape[0] / 2, 700, 1200) * (0.96 + 0.072 * rand()),
      seed: note.seed,
      volume: 0.9 + 0.12 * bond,
    };
    // Remove most of the original leading silence while keeping the typewriter behind the pickup.
    const start = at + duration + (thinking ? 0.05 : 0.027);
    shift(start - Math.min(first.at - 0.012, p.letters[0].when));
  } else if (delivery === 'pause') {
    const gap = 0.059 + 0.047 * rand();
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
// Hamsters chatter their teeth when they are annoyed and sniff when they are
// curious. Both are little bursts of breath with hardly any pitch.
function mixPickup(dest: Float32Array, cue: Pickup) {
  const { kind, duration, pitch, volume } = cue,
    chatter = kind === 'chatter';
  const len = Math.round(duration * rate),
    base = Math.round(cue.at * rate),
    tau = 2 * Math.PI;
  let phase = 0,
    seed = cue.seed,
    low = 0,
    high = 0;
  for (let i = 0; i < len; i++) {
    const u = i / len,
      t = i / rate;
    phase += (tau * pitch * (chatter ? 1 : 1 + 0.4 * u)) / rate;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = seed / 2147483648 - 1;
    low += 0.29 * (noise - low);
    high += 0.74 * (noise - high);
    const air = high - low;
    // Teeth click about 34 times a second.
    const click = Math.exp(-((t * 34) % 1) * 9);
    const v = chatter
      ? (0.34 * air + 0.1 * Math.sin(phase)) * click
      : 0.24 * air * (1.3 - u) + 0.05 * Math.sin(phase) * u;
    dest[base + i] += v * volume * Math.sin(Math.PI * u) ** 0.8;
  }
}

// Color an existing score after planning, retaining the exact call sequence and letter order.
function colorScore(p: Score, id: Mood) {
  const c = colors[id];
  if (!p.beats.length || id === 'grumpy') return p;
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
      ? 'chatter'
      : 'auto';
  const score = plan(
    cue ? 'Oh?' : text,
    Math.min(1, questions / 7),
    take,
    delivery,
    cooldown,
  );
  if (cue)
    for (const beat of score.beats)
      for (const note of beat.voices) note.volume *= 0.53;
  return colorScore(score, mood);
}
