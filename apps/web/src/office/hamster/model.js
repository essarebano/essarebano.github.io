// One plush, two views. The 3D room draws these triangles directly and
// scripts/render-hamster.mjs rasterises the same ones into the 2D sprite sheet.
// Units are sprite pixels: x runs to the hamster's left, y up and z out of its
// face. The origin rests on the cushion.
import { rugRadius } from './mood.js';

export const palette = {
  ink: '#241a29',
  brown: '#cc7b3c',
  milk: '#fff0da',
  coal: '#4d414e',
  pink: '#ffa6a0',
  rose: '#d66572',
  white: '#fffdf4',
  mouth: '#7d2b38',
  tongue: '#e0808a',
  strap: '#2c8f9c',
};

const height = 43;
const { sin, cos, PI, sqrt, max, min, abs, floor, exp, hypot, atan2 } = Math;

// Radius from the cushion to the crown. A big hamster has no neck: his cheeks
// flow into a broad belly and rounded haunches.
const outline = [
  [0, 0],
  [1, 10],
  [3, 15.8],
  [7, 20.7],
  [11, 23.1],
  [15, 23.8],
  [18, 23.6],
  [21, 24.1],
  [24, 24.5],
  [28, 23.4],
  [33, 21.6],
  [37, 18.8],
  [40.5, 13.9],
  [height, 0],
];
function radius(y) {
  let i = 1;
  while (i < outline.length - 1 && outline[i][0] < y) i++;
  const [a, r] = outline[i - 1],
    [b, s] = outline[i];
  const slope = (j) => {
    const [u, p] = outline[max(0, j - 1)],
      [v, q] = outline[min(outline.length - 1, j + 1)];
    return (q - p) / (v - u);
  };
  const h = b - a,
    t = min(1, max(0, (y - a) / h));
  return max(
    0,
    (1 + 2 * t) * (1 - t) ** 2 * r +
      t * (1 - t) ** 2 * h * slope(i - 1) +
      t * t * (3 - 2 * t) * s +
      t * t * (t - 1) * h * slope(i),
  );
}
const front = (x, y) => 0.92 * sqrt(max(0, radius(y) ** 2 - x * x));

// The calico coat. Each patch is a wobbly ball that colours the fur inside it,
// as [x, y, z, size, wobble]. Black lies over brown, and the rest is white.
const patches = {
  coal: [
    [12.6, 35, 10.8, 11.4, 1],
    [14, 27, -12, 13.8, 2.2],
    [-8, 4, -18, 8, 0.4],
  ],
  brown: [
    [-13, 35.2, 10.5, 11.9, 3.6],
    [-14, 22, -14, 14.7, 0.9],
    [18, 8, -10, 9.6, 5],
  ],
};
const coat = (name, /** @type {number[]} */ [x, y, z]) =>
  min(
    ...patches[name].map(([a, b, c, size, turn]) => {
      const [u, v, w] = [x - a, y - b, z - c];
      const angle = atan2(v, u + w * 0.6);
      const edge =
        1 + 0.09 * sin(3 * angle + turn) + 0.04 * sin(9 * angle - turn);
      return hypot(u, v, w) - size * edge;
    }),
  );

const mix = (a, b, t) => a + (b - a) * t;
const blend = (a, b, t) =>
  t === 0 ? a : t === 1 ? b : a.map((n, i) => mix(n, b[i], t));
const world = (point) => point;
const middle = 20.5;
// Curl everything above the seat around the spine, keeping its length.
function bend(pose, legs) {
  const { squash, roll, pitch, recline, loll } = pose;
  const wide = 1 / sqrt(squash);
  const arc = (a, k) => (abs(a) < 0.001 ? 0 : (height * (1 - cos(a * k))) / a);
  const rise = (a, k) => (abs(a) < 0.001 ? k : sin(a * k) / a);
  return (/** @type {number[]} */ [x, y, z], ear = false) => {
    // A full pouch spreads back under the ear. A scratch presses one side in.
    const puff =
      pose.puff +
      pose.cheek * Math.sign(x) -
      1.25 * max(0, pose.compression * Math.sign(x));
    const face = y - pose.chin;
    const cheeks = exp(-(((face - 23.5) / 5.8) ** 2));
    if (z > 0) {
      const cheek =
        (4.8 + 2 * puff) * cheeks * exp(-(((abs(x) - 15) / 7.8) ** 2));
      const muzzle =
        (3.9 + 0.35 * pose.low) *
        exp(-((x / 6.7) ** 2 + ((face - 27.5) / 4.3) ** 2));
      z += (cheek + muzzle) * min(1, z / 12);
    }
    const pouch = exp(-(((face - 21) / 8.4) ** 2 + ((z - 6) / 13) ** 2));
    x *= wide * (1 + (0.065 + 0.085 * puff) * cheeks + 0.068 * puff * pouch);
    y -= 1.8 * puff * pouch;
    z *= wide;
    const k = max(0, y / height),
      phi = roll * k,
      psi = pitch * k;
    const up =
      squash *
        height *
        (y < 0 ? y / height : (rise(roll, k) * rise(pitch, k)) / (k || 1)) -
      x * sin(phi) -
      z * sin(psi);
    const across = arc(roll, k) + x * cos(phi),
      out = arc(pitch, k) + z * cos(psi);
    // Lower the spine and stretch the back away from the face. The
    // markings, muzzle and ears stay on the same continuous surface.
    let [u, v, w] = [across, up + 3 * pose.upright, out];
    if (pose.low) {
      // The rump is high and broad. Tuck the chin and drop the nose
      // ahead of the shoulders, keeping the ears on the crown.
      const ahead = ear ? 1 : min(1, max(0, (z + 12) / 24));
      const head = ahead * ahead * (3 - 2 * ahead);
      const rear = 1 - head;
      const hip = rear * exp(-(((y - 17) / 13) ** 2));
      const waist = sin(PI * head);
      // Deliberate weight shifts while turning or following a scent.
      const weight = (x / 23) * (pose.sway * rear - 0.68 * pose.sway * head);
      const stride = pose.flex * (head - 0.5);
      const cheek = puff * head * cheeks * min(1, abs(x) / 14);
      const sway = pose.sway * (rear - 0.38);
      // Let the forehead rise on the far side of the shoulder blades.
      const dome = exp(-(((z - 13) / 10) ** 2));
      const chin = max(0, z - 12) / 15;
      [u, v, w] = blend(
        [u, v, w],
        [
          across * (0.91 + 0.19 * hip - 0.115 * waist) + sway,
          5.5 -
            3.6 * pose.sprawl +
            0.64 * up +
            weight * (0.4 + 0.25 * hip) +
            (6.6 * rear + 8.3 * dome - 1.3 * waist - pose.flex * 0.65) * k -
            1.25 * cheek -
            1.2 * chin -
            (3.1 + pose.dip) * head * max(0, z / 23),
          0.89 * out +
            17.2 * head -
            11.1 +
            2 * k +
            0.6 * chin +
            stride +
            2.3 * head * exp(-(((y - 36) / 6) ** 2)),
        ],
        pose.low,
      );
    }
    if (legs && !ear) {
      // Carry the motion through the coat and its markings, fading to
      // the spine, the face and the far side of the body.
      const { fore, hind } = legs[u > 0 ? 1 : -1];
      const side = min(1, abs(u) / 12) * pose.striding;
      const patch = (joint) =>
        side * exp(-(((w - joint.z) / 11) ** 2 + ((v - joint.y) / 12) ** 2));
      const chest = patch(fore),
        rump = patch(hind);
      u += Math.sign(u) * (1.6 * chest + 1.9 * rump);
      v += (fore.lift - 2.6) * chest + (hind.lift - 2.8) * rump;
      w += fore.slide * chest + hind.slide * rump;
    }
    if (!recline && !loll) return [u, v, w];
    // Tip him over around the middle of his belly, sideways and then back.
    const tipped = (v - middle) * cos(loll) - u * sin(loll);
    return [
      u * cos(loll) + (v - middle) * sin(loll),
      middle + tipped * cos(recline) + w * sin(recline),
      w * cos(recline) - tipped * sin(recline),
    ];
  };
}

// Each sole aims at its mid-stance footprint. Rotate every toe about
// the rug centre so even a wide hind paw stays fixed as the body turns.
function pawTrack(curve, reach) {
  if (!curve) return (x, y, z) => [x, y, z + reach];
  const r = (rugRadius * Math.SQRT2) / curve;
  const a = reach / r,
    c = cos(a),
    s = sin(a);
  return (x, y, z) => [r + (x - r) * c + z * s, y, z * c - (x - r) * s];
}

const minus = (a, b) => a.map((n, i) => n - b[i]);
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (v) => {
  const n = hypot(...v) || 1;
  return v.map((a) => a / n);
};

/**
 * Triangles for one pose. Each entry of `parts` is a run of vertices sharing a
 * colour. A part marked `flat` is artwork on the fur and has no outline.
 */
export function hamster(pose) {
  const position = [],
    normal = [],
    parts = [];
  // Shoulders glide farther than hips. Use the same displacement for
  // the upper leg and the surrounding fur.
  const joints = (front, back) => ({
    fore: { z: 13, y: 14, slide: 0.52 * front[0], lift: 0.48 * front[1] },
    hind: { z: -13, y: 14, slide: 0.43 * back[0], lift: 0.4 * back[1] },
  });
  const legs = pose.striding && {
    1: joints(pose.frontLeft, pose.hindLeft),
    [-1]: joints(pose.frontRight, pose.hindRight),
  };
  const body = bend(pose, legs);
  // On all fours his face sits higher, so he still looks ahead.
  const eyeline = 32 + pose.chin,
    lipline = 25.3 + pose.chin,
    noseline = 28.8 + pose.chin,
    browline = 36.8 + pose.chin;

  // Where the face sits, so the sheet can redraw it on whole pixels.
  const features = {};
  let feature;

  function part(color, group, flat, draw) {
    const first = position.length / 3;
    draw();
    parts.push({
      color,
      group,
      flat,
      feature,
      first,
      count: position.length / 3 - first,
    });
  }
  // Triangulate a parametric surface with smooth normals.
  function sheet(m, n, at, facing, emit) {
    const points = [],
      normals = [];
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= m; i++) points.push(at(i / m, j / n));
    const point = (i, j) => points[i + j * (m + 1)];
    // A tube or ball joins up, so its seam borrows from both ends.
    const middle = floor((n + 1) / 2);
    const closed =
      m > 2 && hypot(...minus(point(0, middle), point(m, middle))) < 1e-6;
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= m; i++) {
        const [left, right] =
          closed && (i === 0 || i === m)
            ? [m - 1, 1]
            : [max(0, i - 1), min(m, i + 1)];
        // Every column meets at a pole. Measure across the next row instead.
        const row = n > 1 ? min(n - 1, max(1, j)) : j;
        const d = cross(
          minus(point(right, row), point(left, row)),
          minus(point(i, min(n, j + 1)), point(i, max(0, j - 1))),
        );
        normals.push(unit(facing < 0 ? d.map((a) => -a) : d));
      }
    const add = (k) => {
      if (emit) return emit(points[k], normals[k]);
      const [x, y, z] = points[k],
        [a, b, c] = normals[k];
      position.push(x, y, z);
      normal.push(a, b, c);
    };
    // At the poles of the ears, paws and eyes a whole row meets in
    // one point. Only one triangle per column has area there.
    const pole = (row) => hypot(...minus(point(0, row), point(1, row))) < 1e-6;
    const bottom = pole(0),
      top = pole(n);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < m; i++) {
        const a = i + j * (m + 1),
          b = a + m + 1;
        if (j || !bottom)
          (facing < 0 ? [a, b, a + 1] : [a, a + 1, b]).forEach(add);
        if (j < n - 1 || !top)
          (facing < 0 ? [a + 1, b, b + 1] : [a + 1, b + 1, b]).forEach(add);
      }
  }
  function ellipsoid(color, group, place, [rx, ry, rz], m, n) {
    part(color, group, false, () =>
      sheet(m, n, (u, v) => {
        const a = u * 2 * PI,
          b = v * PI;
        return place([
          rx * sin(b) * sin(a),
          -ry * cos(b),
          rz * sin(b) * cos(a),
        ]);
      }),
    );
  }
  // A broad root inside the fur tapers through a folded joint into the
  // paw. The elbow points back and the knee comes forward during recovery.
  function leg(side, front, /** @type {number[]} */ [x, y, z]) {
    const joint = front ? legs[side].fore : legs[side].hind;
    const rootX = side * (front ? 12 : 14);
    const rootY = joint.y + joint.lift,
      rootZ = joint.z + joint.slide;
    const fold = (front ? -1 : 1) * (2.4 + joint.lift);
    const rings = [
      [rootX, rootY + 5, rootZ, 0, 0],
      [rootX, rootY, rootZ, front ? 6.8 : 8, front ? 7 : 9],
      [
        mix(rootX, x, 0.38),
        mix(rootY, y, 0.51),
        mix(rootZ, z, 0.38) + fold,
        front ? 5.6 : 6.8,
        front ? 5.7 : 7.4,
      ],
      [
        mix(rootX, x, 0.8),
        mix(rootY, y, 0.83),
        mix(rootZ, z, 0.8) + fold * 0.32,
        front ? 4 : 4.7,
        front ? 4.4 : 5.5,
      ],
      [x, y, z, front ? 3.2 : 3.7, front ? 3 : 4.4],
      [x, y - 1.5, z, 0, 0],
    ];
    part(milk, (front ? 'arm' : 'foot') + side, false, () =>
      sheet(8, rings.length - 1, (u, v) => {
        const [a, b, c, rx, rz] = rings[Math.round(v * (rings.length - 1))];
        return [a + rx * cos(2 * PI * u), b, c + rz * sin(2 * PI * u)];
      }),
    );
  }
  function tube(color, group, a, b, r, s = r, sides = 6, place = body) {
    const along = unit(minus(b, a));
    // Limb rings need the same seam throughout a step. Switching axes
    // mid-stride would twist the triangles when the 3D poses interpolate.
    const lateral = (place === world && pose.low) || abs(along[1]) > 0.9;
    const side = unit(cross(along, lateral ? [1, 0, 0] : [0, 1, 0]));
    const up = cross(side, along);
    const length = hypot(...minus(b, a));
    part(color, group, false, () =>
      sheet(
        sides,
        4,
        (u, v) => {
          // Rounded caps close both ends.
          const w = v < 0.25 ? 0 : v > 0.75 ? 1 : (v - 0.25) * 2;
          const cap = v < 0.25 ? 1 - v * 4 : v > 0.75 ? v * 4 - 3 : 0;
          const thick = (r + (s - r) * w) * sqrt(max(0, 1 - cap * cap));
          const reach = length * w + (v < 0.5 ? -cap * r : cap * s);
          const t = u * 2 * PI;
          return place(
            a.map(
              (n, i) =>
                n +
                along[i] * reach +
                thick * (side[i] * cos(t) + up[i] * sin(t)),
            ),
          );
        },
        -1,
      ),
    );
  }
  // Paint a shape onto the front of the fur.
  const skin =
    (cx, cy, lift = 0.35) =>
    (x, y) =>
      body([cx + x, cy + y, front(cx + x, cy + y) + lift]);
  function spot(color, group, on, rx, ry, m = 12, n = 3) {
    part(color, group, true, () =>
      sheet(m, n, (u, v) =>
        on(-rx * v * cos(u * 2 * PI), ry * v * sin(u * 2 * PI)),
      ),
    );
  }
  function stroke(color, group, on, points, w = 1.5) {
    part(color, group, true, () => {
      for (let i = 1; i < points.length; i++) {
        const [a, b] = points[i - 1],
          [c, d] = points[i];
        const n = hypot(c - a, d - b) || 1;
        const x = ((c - a) / n) * (w / 2),
          y = ((d - b) / n) * (w / 2);
        sheet(1, 1, (u, v) => {
          const side = 1 - 2 * u,
            t = v < 0.5 ? -1 : 1;
          const [p, q] = [a + (c - a) * v, b + (d - b) * v];
          return on(p + t * x - side * y, q + t * y + side * x);
        });
      }
    });
  }

  // Cut each triangle where one colour of fur meets the next.
  function fur() {
    /** @type {Record<string, { at: number[], facing: number[] }[]>} */
    const spans = { coal: [], brown: [], milk: [] };
    const split = (shape, name) => {
      const inside = [],
        outside = [];
      shape.forEach((a, i) => {
        const b = shape[(i + 1) % shape.length];
        (a[name] < 0 ? inside : outside).push(a);
        if (a[name] < 0 === b[name] < 0) return;
        const t = a[name] / (a[name] - b[name]);
        const mid = (key) => a[key] + (b[key] - a[key]) * t;
        const edge = {
          at: a.at.map((n, k) => n + (b.at[k] - n) * t),
          facing: a.facing.map((n, k) => n + (b.facing[k] - n) * t),
          coal: mid('coal'),
          brown: mid('brown'),
        };
        inside.push(edge);
        outside.push(edge);
      });
      return [inside, outside];
    };
    const flat = [];
    sheet(
      26,
      18,
      (u, v) => {
        const y = v * height,
          r = radius(y),
          a = u * 2 * PI;
        const skin = [r * sin(a), y, 0.92 * r * cos(a)];
        return Object.assign(body(skin), {
          coal: coat('coal', skin),
          brown: coat('brown', skin),
        });
      },
      1,
      (point, facing) =>
        flat.push({
          at: [...point],
          facing,
          coal: point.coal,
          brown: point.brown,
        }),
    );
    for (let i = 0; i < flat.length; i += 3) {
      const [black, rest] = split(flat.slice(i, i + 3), 'coal');
      const [tan, pale] = split(rest, 'brown');
      for (const [name, shape] of Object.entries({
        coal: black,
        brown: tan,
        milk: pale,
      }))
        for (let j = 2; j < shape.length; j++)
          spans[name].push(shape[0], shape[j - 1], shape[j]);
    }
    for (const [name, corners] of Object.entries(spans))
      part(palette[name], 'body', false, () => {
        for (const { at, facing } of corners) {
          position.push(...at);
          normal.push(...unit(facing));
        }
      });
  }

  const { ink, brown, milk, coal, pink, rose, white, mouth, tongue, strap } =
    palette;
  fur();
  // A pair of swept tufts breaks up the white blaze at the crown.
  tube(milk, 'body', [-2, 40, 4], [-6.5, 46, -0.5], 3.7, 0.45, 8);
  tube(milk, 'body', [2, 41, 4], [0, 46.5, 2], 3.2, 0.4, 8);
  // A manager's badge hangs on its lanyard.
  const chest = skin(0, 0, 0.5);
  stroke(
    strap,
    'strap',
    chest,
    // Short pieces follow the belly instead of cutting through it.
    Array.from({ length: 19 }, (_, i) => {
      const x = 2 * (i - 9);
      return [x, 15.6 + 3.8 * (x / 18) ** 2];
    }),
    1.5,
  );
  const card = (lift) => skin(0, 0, lift);
  stroke(
    ink,
    'strap',
    card(0.75),
    [
      [0, 12.4],
      [0, 9.4],
    ],
    7.4,
  );
  stroke(
    white,
    'strap',
    card(1),
    [
      [0, 12],
      [0, 9.8],
    ],
    5.2,
  );
  stroke(
    strap,
    'strap',
    card(1.2),
    [
      [-1, 8.9],
      [1, 8.9],
    ],
    1.2,
  );
  spot(brown, 'strap', skin(0, 11.8, 1.2), 1.2, 1.2, 6, 1);

  for (const s of [-1, 1]) {
    // Cup the ear like a little shell. Its rim rolls over a recessed
    // pink centre, and the whole ear hinges backwards as he braces.
    const a = pose.ears + s * (0.05 + pose.flick);
    const ear = (x, y, z) => {
      const u = s * x + z * 0.2,
        v = y + 3.6;
      return body(
        [
          s * (14.1 + u * cos(a) + v * sin(a)),
          39.9 + v * cos(a) - u * sin(a) + 0.28 * z,
          3.8 + z - 0.27 * y - v * pose.flat,
        ],
        true,
      );
    };
    const shell = (color, rings) =>
      part(color, 'ear' + s, false, () =>
        sheet(16, rings.length - 1, (u, v) => {
          const [r, z] = rings[Math.round(v * (rings.length - 1))].map(
            (n) => n * 0.78,
          );
          return ear(-r * sin(2 * PI * u), r * cos(2 * PI * u), z);
        }),
      );
    shell(s > 0 ? coal : brown, [
      [0, -2.9],
      [4.8, -2.1],
      [6.8, 0],
      [6.6, 1.8],
      [5, 2.7],
    ]);
    shell(pink, [
      [5, 2.7],
      [3.8, 1.6],
      [0, 1.2],
    ]);
    // Locks of cream fur break the edge of each cheek. Their roots
    // follow the pouches, including when only one side is full.
    tube(milk, 'body', [s * 21, 24, 6], [s * 26.8, 23.8, 3], 4.2, 0.35);
    tube(milk, 'body', [s * 21, 21, 6], [s * 26, 18.5, 3], 4.1, 0.4);
    tube(milk, 'body', [s * 19, 18, 6], [s * 23, 15, 1], 3.6, 0.4);
    // The shorter guard hairs sweep back over his flanks.
    tube(
      s > 0 ? coal : brown,
      'body',
      [s * 17, 26, -12],
      [s * 17, 24, -18],
      3.9,
      0.4,
    );
    tube(milk, 'body', [s * 19, 12, -5], [s * 21.8, 9, -10.5], 3.5, 0.45);
    // Two plain whiskers on each side of the muzzle.
    for (const [tilt, y, length] of [
      [0.14, 26.8 + pose.chin, 11.5],
      [-0.25, 24.2 + pose.chin, 10.1],
    ]) {
      const root = [s * 18.5, y, 15.5],
        lean = tilt + pose.whiskers;
      tube(
        ink,
        'whisker' + s,
        root,
        [
          root[0] + s * length * cos(lean),
          root[1] + length * sin(lean),
          root[2] + length * (pose.whiskers - 0.2),
        ],
        0.7,
        0.36,
        4,
      );
    }
    // Stubby arms end in small pink paws that dangle from the wrist.
    const [px, py, pz] = pose.hands;
    const hand = [
      s * px + pose.sweep,
      py + s * (pose.tremble + pose.uneven),
      pz + 1.9 - s * pose.stride * 5,
    ];
    // Keep the toes planted as the shoulder glides above them.
    const [reach, raise] = s > 0 ? pose.frontLeft : pose.frontRight;
    const fore = pawTrack(pose.curve, reach);
    // Fold the toes under at lift-off, then open them for landing.
    const curl = mix(0.12, reach * 0.012, pose.striding);
    const wrist = (x, y, z) =>
      fore(
        s * (9 + (0.27 - 0.42 * pose.striding) * raise + 5 * pose.sprawl) + x,
        2.6 + raise + 0.88 * y + curl * raise * z,
        18.5 + z * 1.15,
      );
    const palm = ([x, y, z]) =>
      blend(
        body([hand[0] + x, hand[1] + y, hand[2] + z]),
        wrist(x, y, z),
        pose.low,
      );
    if (legs && pose.low === 1) leg(s, true, wrist(0, 0.6, -0.8));
    else {
      const shoulder = blend(
        body([s * 16, 16, 10.2]),
        [s * 11 - pose.sway * 0.4, 12 + 0.55 * raise, 12.5 + reach * 0.38],
        pose.low,
      );
      tube(
        milk,
        'arm' + s,
        shoulder,
        palm([0, 1.25 * pose.low, 0]),
        4.8,
        2.9,
        8,
        world,
      );
    }
    ellipsoid(pink, 'arm' + s, palm, [3.35, 2.9, 3.15], 8, 6);
    for (const finger of [-1, 0, 1])
      ellipsoid(
        pink,
        'arm' + s,
        ([x, y, z]) =>
          palm([
            x + finger * 2,
            y + mix((pose.reach - 0.5) * 4.4, -1.35, pose.low),
            z + mix(0.8, 2.6, pose.low),
          ]),
        [1.05, 1.5, 1.25],
        5,
        4,
      );
    // He sits back with both soles towards you, and stamps one at a time.
    const scratch = s < 0 ? pose.scratch : 0;
    if (scratch)
      tube(
        milk,
        'foot' + s,
        [-14, 7, 10],
        [-12 - 8 * scratch, 4 + 19 * scratch, 16],
        4.4,
        3.5,
      );
    const lift = scratch * 19 + pose.kick + max(0, s * pose.stomp) * 5;
    // Rotate the soles under the body when standing. On all fours the
    // hind legs push off behind the belly, well clear of the forepaws.
    const planted = pose.low + pose.upright;
    const [push, rise] = s > 0 ? pose.hindLeft : pose.hindRight;
    const hind = pawTrack(pose.curve, push);
    const heel = [
      s *
        (11.5 +
          2.8 * pose.low +
          (0.3 - 0.48 * pose.striding) * rise +
          4 * pose.sprawl),
      2.8 + rise,
      mix(3, -16.5, pose.low),
    ];
    if (legs && pose.low === 1)
      leg(s, false, hind(heel[0], heel[1] + 0.6, heel[2] - 0.7));
    else if (planted)
      tube(
        milk,
        'foot' + s,
        [s * 13.8 + pose.sway * 0.6, 12, mix(0, -12 + 0.4 * push, pose.low)],
        hind(heel[0], heel[1] + 1.4, heel[2]),
        7.5 * planted,
        3.5 * planted,
        8,
        world,
      );
    const sole = ([x, y, z]) =>
      blend(
        body([
          s * (11.8 - 2 * pose.gait + scratch * 8) +
            x +
            s * y * 0.28 * (1 - pose.gait),
          3.7 + lift + (pose.gait ? y * (1 - pose.gait) + z * 0.4 : y),
          16.9 +
            z +
            y * (1.3 * pose.gait - 0.3) +
            s * pose.stride * 6 -
            9 * pose.gait,
        ]),
        hind(
          heel[0] + 0.85 * x,
          heel[1] - 0.68 * z - 0.045 * rise * y,
          heel[2] + 1.35 * y,
        ),
        planted,
      );
    ellipsoid(milk, 'foot' + s, sole, [4.6, 4, 3.5], 12, 7);
    ellipsoid(
      pink,
      'foot' + s,
      ([x, y, z]) => sole([x, y, z + 2.8]),
      [3.3, 3, 1.3],
      10,
      5,
    );
    for (const toe of [-1, 0, 1])
      ellipsoid(
        pink,
        'foot' + s,
        ([x, y, z]) => sole([x + toe * 2.4, y + 3.6 - abs(toe) * 0.8, z + 1.7]),
        [1.35, 1.4, 1.5],
        5,
        4,
      );
    face(s);
  }
  // Two folded paper scraps follow his paws as he pulls the nest in.
  if (pose.bedding) {
    for (const s of [-1, 1]) {
      ellipsoid(
        white,
        'paper',
        ([x, y, z]) => [
          x + s * (12 - 3 * pose.bedding),
          4 + y + 0.19 * s * x,
          z + 32 - 4 * pose.bedding + 0.4 * s * x,
        ],
        [8.5 * min(1, pose.bedding), 2, 4],
        6,
        4,
      );
    }
  }
  // A hamster's tail is a small button tucked against his rump.
  ellipsoid(
    coal,
    'tail',
    ([x, y, z]) => body([x, 10 + y + pose.tail, z - 21.5]),
    [3.9, 3.8, 4.1],
    10,
    6,
  );

  function face(s) {
    const place = s * (10.2 + 1.25 * pose.low);
    const eye = skin(place + pose.look, eyeline, 0.7);
    const group = 'face';
    spot(pink, group, skin(s * 14.6, 25.5 + pose.chin, 0.65), 3.9, 2.1);
    spot(white, group, skin(s * 3.2, 26.5 + pose.chin, 0.55), 4.6, 3.2);
    const side = s < 0 ? 'right' : 'left';
    // Dark lines vanish on the black patch, so his left side uses brown.
    const line = s < 0 ? ink : milk;
    const rim = (rx, ry) =>
      s > 0 &&
      spot(brown, group, skin(place + pose.look, eyeline, 0.4), rx, ry);
    feature = side;
    features[feature] = eye(0, 0);
    const arc = (r, from, to, squeeze = 1) =>
      Array.from({ length: 7 }, (_, i) => {
        const a = from + ((to - from) * i) / 6;
        return [r * cos(a), r * squeeze * sin(a)];
      });
    if (pose.eyes === 'closed')
      stroke(line, group, eye, arc(2.65, PI, 2 * PI, 0.55), 1.55);
    else if (pose.eyes === 'blink')
      stroke(
        line,
        group,
        eye,
        [
          [-2.4, 0],
          [2.4, 0],
        ],
        1.4,
      );
    else if (pose.eyes === 'squeezed')
      stroke(
        line,
        group,
        eye,
        [
          [s * 2.3, 2.3],
          [-s * 1.9, 0],
          [s * 2.3, -2.3],
        ],
        1.45,
      );
    else if (pose.eyes === 'wide') {
      rim(4, 4.3);
      spot(ink, group, eye, 3.3, 3.6);
      spot(white, group, skin(place, eyeline, 0.6), 2.4, 2.7);
      spot(ink, group, skin(place - s * 0.2, eyeline, 0.85), 1.1, 1.2, 8, 1);
    } else if (pose.eyes === 'swirl') {
      rim(3.9, 3.9);
      spot(white, group, skin(place, eyeline, 0.3), 3.2, 3.2);
      stroke(
        ink,
        group,
        skin(place, eyeline, 0.6),
        Array.from({ length: 15 }, (_, i) => {
          const a = s * (i * 0.68 + pose.swirl);
          return [(0.2 + i * 0.21) * cos(a), (0.2 + i * 0.21) * sin(a)];
        }),
        1.05,
      );
    } else {
      const half = pose.eyes === 'half';
      rim(4.2, half ? 2.4 : 4.4);
      // Convex eyes catch a large reflection and a tiny glint below it.
      const pupil = place + pose.look;
      const bead = ([x, y, z]) =>
        body([
          pupil + x,
          eyeline + y,
          front(pupil, eyeline) + 0.55 + z - s * x * 0.4 - y * 0.56,
        ]);
      ellipsoid(ink, group, bead, [3.65, half ? 1.65 : 3.65, 2.05], 12, 7);
      ellipsoid(
        white,
        group,
        ([x, y, z]) => bead([x - 1, y + (half ? 0.3 : 1.1), z + 1.9]),
        [1.22, half ? 0.65 : 1.15, 0.5],
        8,
        5,
      );
      if (!half)
        ellipsoid(
          white,
          group,
          ([x, y, z]) => bead([x + 1.55, y - 1.3, z + 1.75]),
          [0.68, 0.65, 0.4],
          6,
          4,
        );
    }
    // The brows do most of the grumbling.
    if (pose.brow !== 'none') {
      const cross = pose.brow === 'cross';
      const brow = skin(place + pose.look, browline + (cross ? 0 : 1.4));
      feature = side + 'Brow';
      features[feature] = brow(0, 0);
      stroke(
        line,
        group,
        brow,
        cross
          ? [
              [s * 2.3, 0.8],
              [-s * 2.1, -1],
            ]
          : [
              [s * 2.6, -0.6],
              [0, 0.5],
              [-s * 2.6, 0],
            ],
        1.5,
      );
    }
    feature = undefined;
    if (s < 0) return;
    // Lay the seed flat on the rug, stripe up, as he lets go.
    if (pose.seed > 0.01) {
      const seed = ([x, y, z]) =>
        blend(
          body([
            x * pose.seed,
            lipline - 1.6 - 9 * (1 - pose.seedLift) + y * pose.seed,
            front(0, lipline) + 2.6 + pose.seedReach + z * pose.seed,
          ]),
          [x * pose.seed, (2.4 + z) * pose.seed, 24 - y * pose.seed],
          pose.seedDrop,
        );
      ellipsoid(ink, 'seed', seed, [2.8, 4.6, 2.2], 8, 5);
      ellipsoid(
        milk,
        'seed',
        ([x, y, z]) => seed([x, y, z + 1.93]),
        [0.85, 3.8, 0.5],
        6,
        4,
      );
    }
    const lips = skin(pose.look, lipline, 1.1);
    feature = 'mouth';
    features.mouth = lips(0, 0);
    if (pose.mouth === 'shout') {
      spot(ink, group, skin(pose.look, lipline - 0.4), 3.2, 2.6);
      spot(tongue, group, skin(pose.look, lipline - 1.4, 0.6), 2, 1.1);
      spot(white, group, skin(pose.look, lipline + 0.9, 0.7), 1.3, 0.9, 8, 1);
    } else if (pose.mouth === 'gasp') {
      spot(ink, group, lips, 2.4, 2.9);
      spot(mouth, group, skin(0, lipline - 0.4, 0.6), 1.4, 1.6, 8, 1);
    } else if (pose.mouth === 'sigh') spot(ink, group, lips, 1.5, 1.6);
    else if (pose.mouth === 'grit') {
      spot(ink, group, lips, 3.7, 1.9);
      stroke(
        white,
        group,
        skin(0, lipline, 0.6),
        [
          [-2.3, 0],
          [2.3, 0],
        ],
        1.4,
      );
    } else if (pose.mouth === 'wavy')
      stroke(
        ink,
        group,
        lips,
        [
          [-3.4, 0],
          [-1.7, 1],
          [0, -0.6],
          [1.7, 1],
          [3.4, 0],
        ],
        1.2,
      );
    else if (pose.mouth === 'snore') {
      spot(mouth, group, lips, 2.4, 1.7);
      spot(white, group, skin(pose.look, lipline + 0.8, 0.7), 1.3, 0.8, 8, 1);
    } else if (pose.mouth === 'none' && !pose.seed)
      stroke(
        ink,
        group,
        lips,
        [
          [-2.5, 0],
          [-1.4, -0.55],
          [0, 0.4],
          [1.4, -0.55],
          [2.5, 0],
        ],
        1,
      );
    else if (pose.mouth === 'smile')
      stroke(
        ink,
        group,
        lips,
        [
          [-3, 0.8],
          [-1.4, -0.8],
          [1.4, -0.8],
          [3, 0.8],
        ],
        1.25,
      );
    else if (pose.mouth !== 'none')
      stroke(
        ink,
        group,
        lips,
        [
          [-2.3, -0.9],
          [-1.2, 0.4],
          [1.2, 0.4],
          [2.3, -0.9],
        ],
        1.2,
      );
    feature = 'nose';
    const nose = ([x, y, z]) =>
      body([
        pose.look + x * (1 + y * 0.21),
        noseline + y + 1.8 * pose.twitch,
        front(0, noseline) + 1 + z + 0.45 * pose.twitch,
      ]);
    features.nose = nose([0, 0, 0]);
    // A rounded triangle with a soft point below the nostrils.
    ellipsoid(rose, group, nose, [2.45, 1.75, 1.45], 10, 6);
    feature = undefined;
  }
  return { position, normal, parts, features };
}
