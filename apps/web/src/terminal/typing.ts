import type { Mood } from './dialogue';

const pace: Record<Mood, number> = {
  grumpy: 22,
  energetic: 19,
  sleepy: 34,
  cozy: 27,
  curious: 22,
  delighted: 16,
};
// Milliseconds at which each letter appears, with a breath after punctuation.
export function typing(text: string, mood: Mood) {
  const segments = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  let when = 160;
  return Array.from(segments.segment(text), ({ segment: g }) => {
    const letter = { g, when };
    when += pace[mood] * (/[.!?…]/.test(g) ? 9 : /[,;:]/.test(g) ? 5 : 1);
    return letter;
  });
}
