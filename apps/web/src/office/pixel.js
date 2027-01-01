/**
 * A place on the 2D picture. Its two numbers are x and y.
 * @typedef {[x: number, y: number]} Spot
 * @typedef {number[]} Point
 * @typedef {string | CanvasGradient} Paint
 */

// World units project to a 2:1 pixel grid. y is height, z runs along the window wall.
// The room reaches further left than the origin, so the canvas starts at -left.
export const W = 672,
  H = 510,
  left = 130,
  ink = '#301e35',
  seam = '#643448',
  gold = '#ffcb76';
/** @returns {Spot} */
export const P = (x, y, z) => [226 + x - z, 168 + (x + z) / 2 - y];
/** @param {Point} point @returns {Spot} */
export const add = ([x, y], a, b) => [x + a, y + b];
/**
 * A canvas to draw on. A browser only refuses one when it is out of memory.
 * @returns {CanvasRenderingContext2D}
 */
export const context2d = (canvas, options) => canvas.getContext('2d', options);

/** @type {CanvasRenderingContext2D} */
let c;
/** @type {number} */
let seed;
export function start(ctx, n = 13) {
  c = ctx;
  seed = n;
  c.imageSmoothingEnabled = false;
}
/** Draw somewhere else from now on. Returns the surface used until now. */
export function target(next) {
  const before = c;
  c = next;
  return before;
}
export const rand = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
export const pick = (arr) => arr[Math.floor(rand() * arr.length)];
export function rect(x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
/** @param {Point} at @param {Paint} color */
export const dot = ([x, y], color, size = 1) => rect(x, y, size, size, color);
/** @param {Point} from @param {Point} to @param {Paint} col */
export function line([x, y], [u, v], col, s = 1) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x - u), Math.abs(y - v))));
  // Round halves up the screen, like the fill of poly(), so that no gap shows
  // between a shape and its outline.
  for (let i = 0; i <= n; i++)
    rect(
      x + ((u - x) * i) / n,
      Math.ceil(y + ((v - y) * i) / n - 0.5),
      s,
      s,
      col,
    );
}
/** @param {Point[]} points @param {Paint} col */
export function path(points, col, s = 1) {
  for (let i = 1; i < points.length; i++)
    line(points[i - 1], points[i], col, s);
}
/** @param {Point[]} points @param {Paint} col @param {Paint} [stroke] */
export function poly(points, col, stroke) {
  let y0 = Math.floor(Math.min(...points.map((p) => p[1]))),
    y1 = Math.ceil(Math.max(...points.map((p) => p[1])));
  for (let y = y0; y < y1; y++) {
    const hits = [];
    for (let i = 0; i < points.length; i++) {
      const [x, a] = points[i],
        [u, b] = points[(i + 1) % points.length];
      if (a <= y + 0.5 != b <= y + 0.5)
        hits.push(x + ((u - x) * (y + 0.5 - a)) / (b - a));
    }
    hits.sort((a, b) => a - b);
    for (let i = 0; i < hits.length; i += 2)
      rect(
        Math.round(hits[i]),
        y,
        Math.round(hits[i + 1]) - Math.round(hits[i]),
        1,
        col,
      );
  }
  if (stroke) path([...points, points[0]], stroke);
}
export function oval(x, y, rx, ry, col, out) {
  if (out) oval(x, y, rx + 1, ry + 1, out);
  for (let i = Math.ceil(-ry); i <= ry; i++) {
    const w = Math.round(rx * Math.sqrt(1 - (i / (ry + 0.3)) ** 2));
    rect(x - w, y + i, 2 * w + 1, 1, col);
  }
}
/** @param {GlobalCompositeOperation} [mode] */
export function glow(x, y, r, col, alpha = 0.5, sy = 1, mode = 'screen') {
  c.save();
  c.translate(x, y);
  c.scale(1, sy);
  c.globalCompositeOperation = mode;
  const grad = c.createRadialGradient(0, 0, 0, 0, 0, r);
  grad.addColorStop(0, col);
  grad.addColorStop(0.38, col + '88');
  grad.addColorStop(1, col + '00');
  c.globalAlpha = alpha;
  c.fillStyle = grad;
  c.fillRect(-r, -r, r * 2, r * 2);
  c.restore();
}
/** @param {string[]} colors */
export function gradient(x1, y1, x2, y2, colors) {
  const g = c.createLinearGradient(x1, y1, x2, y2);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
/** @param {Point[]} points @param {() => void} fn */
export function clip(points, fn) {
  c.save();
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.closePath();
  c.clip();
  fn();
  c.restore();
}
/** @param {string} color @param {GlobalCompositeOperation} [mode] */
export function tint(color, mode = 'source-atop') {
  c.save();
  c.globalCompositeOperation = mode;
  rect(-left, 0, W, H, color);
  c.restore();
}
/** @param {Point} a @param {Point} b @param {string} [out] */
export function face(a, b, h, col, out) {
  poly([a, b, add(b, 0, -h), add(a, 0, -h)], col, out);
}
export function tile(x, y, z, w, d, col, out) {
  poly(
    [P(x, y, z), P(x + w, y, z), P(x + w, y, z + d), P(x, y, z + d)],
    col,
    out,
  );
}
export function box(
  x,
  y,
  z,
  w,
  h,
  d,
  /** @type {string[]} */ [top, left, right, edge],
  outline = ink,
) {
  const a = P(x, y, z + d),
    b = P(x + w, y, z + d),
    e = P(x + w, y, z);
  face(a, b, h, left, outline);
  face(b, e, h, right, outline);
  tile(x, y + h, z, w, d, top, outline);
  if (edge) path([add(a, 2, 2 - h), add(b, 0, 1 - h), add(e, -2, 2 - h)], edge);
}
export const wood = ['#eda565', '#b76040', '#91443b', '#ffcd81'],
  darkwood = ['#ad5742', '#7f3c3a', '#592e39', '#de8251'],
  metal = ['#686079', '#383047', '#241f35', '#8f8092'];
export function star(x, y, col, r = 2) {
  rect(x - r, y, 2 * r + 1, 1, col);
  rect(x, y - r, 1, 2 * r + 1, col);
  if (r > 2) rect(x - 1, y - 1, 3, 3, col);
}

// Centre rows of # marks on a point.
export function glyph(rows, x, y, color) {
  const left = Math.round(x - rows[0].length / 2),
    top = Math.round(y - rows.length / 2);
  rows.forEach((row, v) =>
    [...row].forEach((mark, u) => {
      if (mark === '#') rect(left + u, top + v, 1, 1, color);
    }),
  );
}

const displays = new Map();
// Paint in a screen's native grid first, then project whole columns into the
// room. Every glyph keeps the same thickness on both display orientations.
export function display(x, y, width, height, slope, paint, scale = 1) {
  const target = c;
  // Reuse one scratch surface per native display size across animation frames.
  const key = width + 'x' + height;
  if (!displays.has(key)) {
    const bitmap = document.createElement('canvas');
    bitmap.width = width;
    bitmap.height = height;
    displays.set(key, context2d(bitmap));
  }
  c = displays.get(key);
  const bitmap = c.canvas;
  c.clearRect(0, 0, width, height);
  try {
    paint();
  } finally {
    c = target;
  }
  for (let u = 0; u < width * scale; u++)
    c.drawImage(
      bitmap,
      u / scale,
      0,
      1 / scale,
      height,
      x + u,
      Math.round(y + u * slope),
      1,
      height * scale,
    );
}
