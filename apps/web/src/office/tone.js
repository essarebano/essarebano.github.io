// The light of the race. Art names the colors of a clear noon, and this turns
// them into what the eye would see at this hour and distance. Headlights and
// lit windows keep their color, so they draw with pixel.js directly.
import * as pixel from './pixel.js';
/** @import { Paint, Point } from './pixel.js' */

const fogSteps = 12;
let levels = Array.from({ length: fogSteps + 1 }, () => new Map());
let level = levels[0];
let key = '';
let ambient = [0, 0, 0],
  strength = 0,
  haze = [0, 0, 0];

/** Sets the hour. Small steps keep the list of mixed colors short. */
export function setLight({ tint, amount, air }) {
  const steps = [
    ...tint.map((c) => Math.round(c / 8) * 8),
    Math.round(amount * 32) / 32,
    ...air.map((c) => Math.round(c / 8) * 8),
  ];
  const next = steps.join();
  if (next === key) return;
  key = next;
  levels = levels.map(() => new Map());
  level = levels[0];
  ambient = steps.slice(0, 3);
  strength = steps[3];
  haze = steps.slice(4);
}
/** How much air lies in front of what is drawn next, from 0 to 1. */
export function setFog(amount) {
  level =
    levels[Math.round(Math.max(0, Math.min(1, amount)) * fogSteps)] ??
    levels[0];
}
/** @param {Paint} color @returns {Paint} */
export function tone(color) {
  if (typeof color !== 'string' || color[0] !== '#') return color;
  let mixed = level.get(color);
  if (mixed) return mixed;
  const fog = levels.indexOf(level) / fogSteps;
  const digits =
    color.length < 6 ? color.slice(1).replace(/./g, '$&$&') : color.slice(1);
  mixed = '#';
  for (let i = 0; i < 3; i++) {
    let c = parseInt(digits.slice(2 * i, 2 * i + 2), 16);
    c += (ambient[i] - c) * strength;
    c += (Math.min(255, haze[i]) - c) * fog;
    mixed += Math.round(c).toString(16).padStart(2, '0');
  }
  mixed += digits.slice(6);
  level.set(color, mixed);
  return mixed;
}
const shades = new Map();
/** The same color in the sun or in the shade, above and below 1. */
export function shade(color, light) {
  const name = color + light;
  let found = shades.get(name);
  if (!found) {
    found = '#';
    for (let i = 1; i < 7; i += 2) {
      const c = parseInt(color.slice(i, i + 2), 16);
      // Shade turns violet, as the rest of the art does.
      const to = light > 1 ? [255, 250, 225][i >> 1] : [34, 25, 62][i >> 1];
      found += Math.round(c + (to - c) * Math.abs(light - 1))
        .toString(16)
        .padStart(2, '0');
    }
    shades.set(name, found);
  }
  return found;
}

export const rect = (x, y, w, h, color) => pixel.rect(x, y, w, h, tone(color));
export const line = (from, to, color, size = 1) =>
  pixel.line(from, to, tone(color), size);
/** @param {Point[]} points @param {Paint} color @param {Paint} [stroke] */
export const poly = (points, color, stroke) =>
  pixel.poly(points, tone(color), stroke && tone(stroke));
export const oval = (x, y, rx, ry, color, stroke) =>
  pixel.oval(x, y, rx, ry, tone(color), stroke && tone(stroke));

/** The most rows of sky above the usual picture. */
export const maxRise = 112;
const lows = new Float64Array(192 + maxRise),
  highs = new Float64Array(192 + maxRise);
let top = 0;
/** How many rows of sky there are above the usual picture. */
export const setRise = (rows) => (top = -rows);
/** The highest row of the picture. */
export const skyline = () => top;
/**
 * Finds the rows that a shape without dents covers, and its two ends in each.
 * Models are made of hundreds of these, so it walks each edge once and keeps no
 * lists. The next call uses the same numbers again.
 * @param {Point[]} points
 */
export function scan(points) {
  let first = 192,
    last = top;
  for (let i = 0; i < points.length; i++) {
    let p = points[i],
      q = points[i + 1 < points.length ? i + 1 : 0];
    if (p[1] > q[1]) {
      const swap = p;
      p = q;
      q = swap;
    }
    // Indexes, because taking arrays apart is slow in a loop as busy as this.
    const x = p[0],
      y = p[1],
      u = q[0],
      v = q[1];
    const from = Math.max(top, Math.ceil(y - 0.5)),
      to = Math.min(192, Math.ceil(v - 0.5));
    if (from >= to) continue;
    const slope = (u - x) / (v - y);
    let at = x + slope * (from + 0.5 - y);
    for (let row = from; row < to; row++, at += slope) {
      if (row < first || row >= last) {
        // Shapes without dents reach new rows one after the other.
        if (first > last) first = last = row;
        while (row < first) lows[--first - top] = Infinity;
        while (row >= last) lows[last++ - top] = Infinity;
      }
      const i = row - top;
      if (lows[i] === Infinity) highs[i] = at;
      if (at < lows[i]) lows[i] = at;
      if (at > highs[i]) highs[i] = at;
    }
  }
  return { lows, highs, from: first, to: last };
}
/** Fills a shape without dents. @param {Point[]} points @param {Paint} color */
export function face(points, color) {
  const { from, to } = scan(points);
  const ink = tone(color);
  for (let y = from; y < to; y++) {
    const left = Math.round(lows[y - top]),
      width = Math.round(highs[y - top]) - left;
    if (width > 0) pixel.rect(left, y, width, 1, ink);
  }
}
