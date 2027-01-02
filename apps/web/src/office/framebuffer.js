import { target } from './pixel.js';

// The race draws thousands of tiny rectangles in each picture. A canvas is slow
// at that, because it queues and replays a command for every one. Here they go
// straight into an array, and the canvas gets one finished picture.

/** @returns {number[]} red, green and blue up to 255, and opacity up to 1 */
function channels(style) {
  if (style[0] !== '#') {
    if (!/^rgba?\(([^,]+,){2,3}[^,]+\)$/.test(style))
      throw new Error('The framebuffer cannot draw ' + style);
    const [r, g, b, alpha = 1] = style
      .slice(style.indexOf('(') + 1, -1)
      .split(',')
      .map(Number);
    return [r, g, b, alpha];
  }
  const digits =
    style.length < 6 ? style.replace(/\w/g, '$&$&').slice(1) : style.slice(1);
  const byte = (i) => parseInt(digits.slice(2 * i, 2 * i + 2) || 'ff', 16);
  return [byte(0), byte(1), byte(2), byte(3) / 255];
}
// Pixels store red in the lowest byte, as every current device does. Opacity is
// in steps of 1/256, so that mixing two colors needs whole numbers only.
/** @param {number[]} channels */
const ink = ([r, g, b, alpha]) => ({
  color:
    0xff000000 | (Math.round(b) << 16) | (Math.round(g) << 8) | Math.round(r),
  alpha: Math.round(alpha * 256),
});
// Hex colors come back often. Fading ones are written as rgba().
const inks = new Map();
function inkOf(style) {
  let found = inks.get(style);
  if (!found) {
    found = ink(channels(style));
    // The light mixes new ones all day, so start over now and then.
    if (inks.size > 9000) inks.clear();
    if (style[0] === '#') inks.set(style, found);
  }
  return found;
}

/** A gradient that runs down the picture. */
class Ramp {
  constructor(y, end) {
    this.y = y;
    this.length = end - y;
    this.stops = [];
  }
  addColorStop(at, style) {
    this.stops.push([at, channels(style)]);
  }
  at(row) {
    const t = Math.max(0, Math.min(1, (row + 0.5 - this.y) / this.length));
    let i = 1;
    while (i < this.stops.length - 1 && this.stops[i][0] < t) i++;
    const [from, a] = this.stops[i - 1],
      [to, b] = this.stops[i];
    const mix = (t - from) / (to - from);
    return ink(a.map((start, c) => start + (b[c] - start) * mix));
  }
}

/**
 * Takes the part of a canvas context that rect() and gradient() in pixel.js
 * use, with whole pixels and vertical gradients only. Translucent colors
 * expect something solid below them.
 */
class Surface {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.pixels = new Int32Array(width * height);
    // Rows above the one that counts as 0, for a picture with more sky.
    this.rise = 0;
    this.style = undefined;
    this.ramp = null;
    this.ink = inkOf('#000');
  }
  set fillStyle(style) {
    if (style === this.style) return;
    this.style = style;
    if (typeof style === 'string') {
      this.ramp = null;
      this.ink = inkOf(style);
    } else this.ramp = style;
  }
  createLinearGradient(x, y, u, v) {
    return new Ramp(y, v);
  }
  fillRect(x, y, w, h) {
    const { width, pixels, ramp, rise } = this;
    y += rise;
    const left = Math.max(0, Math.min(x, x + w)),
      right = Math.min(width, Math.max(x, x + w));
    const bottom = Math.min(this.height, Math.max(y, y + h));
    if (!(left < right)) return;
    for (let row = Math.max(0, Math.min(y, y + h)); row < bottom; row++) {
      const { color, alpha } = ramp ? ramp.at(row - rise) : this.ink;
      const from = row * width + left,
        to = row * width + right;
      if (alpha < 256) blend(pixels, from, to, color, alpha);
      // A plain loop wins for the short runs that most of the art is made of.
      else if (to - from > 24) pixels.fill(color, from, to);
      else for (let i = from; i < to; i++) pixels[i] = color;
    }
  }
}
// Mixes red and blue in one step, because neither spills into the other.
function blend(pixels, from, to, color, alpha) {
  if (!alpha) return;
  const rest = 256 - alpha;
  const redBlue = Math.imul(color & 0xff00ff, alpha) + 0x800080,
    green = Math.imul(color & 0x00ff00, alpha) + 0x008000;
  for (let i = from; i < to; i++) {
    const below = pixels[i];
    pixels[i] =
      0xff000000 |
      (((Math.imul(below & 0xff00ff, rest) + redBlue) >>> 8) & 0xff00ff) |
      (((Math.imul(below & 0x00ff00, rest) + green) >>> 8) & 0x00ff00);
  }
}

/** A picture that is drawn in memory and then copied to a canvas in one go. */
export function createFramebuffer(width, height) {
  const surface = new Surface(width, height);
  const { pixels } = surface;
  let image;
  /** Draw with pixel.js, without touching the canvas it was drawing on. */
  function draw(paint) {
    pixels.fill(0);
    const canvas = target(surface);
    try {
      paint();
    } finally {
      target(canvas);
    }
    return canvas;
  }
  /** Draw, then show the picture on the canvas that pixel.js draws on. */
  function show(paint) {
    const canvas = draw(paint);
    image ??= new ImageData(
      new Uint8ClampedArray(pixels.buffer),
      width,
      height,
    );
    canvas.putImageData(image, 0, 0);
  }
  /** Moves what is drawn from now on down by this many rows. */
  const lower = (rows) => (surface.rise = rows);
  return { width, height, pixels, draw, show, lower };
}
