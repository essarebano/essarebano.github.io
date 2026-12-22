// One plush, two views. The 3D room draws these triangles directly and
// scripts/render-dedenne.mjs rasterises the same ones into the 2D sprite sheet.
// Units are sprite pixels: x runs to the plush's left, y up and z out of its
// face. The origin rests on the cushion.
export const palette = {
  ink: '#2f2031',
  fur: '#eb9a24',
  cream: '#f6f1b8',
  belly: '#f3e9ac',
  cheek: '#e5591f',
  coal: '#4b434d',
  white: '#fffdf0',
  mouth: '#7d2b38',
  tongue: '#e08a90',
};

const height = 35,
  eyeline = 23.8,
  lipline = 19.2;
const { sin, cos, PI, sqrt, max, min, abs, floor } = Math;

// Radius of the gourd-shaped body from the cushion to the crown.
const outline = [
  [0, 11.5],
  [3, 16],
  [7, 17.3],
  [11, 17],
  [15, 15.5],
  [18, 14.9],
  [22, 14.9],
  [26, 13.6],
  [30, 10.7],
  [33, 6.6],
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

// Curl everything above the seat around the spine, keeping its length.
function bend({ squash, roll, pitch }) {
  const wide = 1 / sqrt(squash);
  const arc = (a, k) => (abs(a) < 0.001 ? 0 : (height * (1 - cos(a * k))) / a);
  const rise = (a, k) => (abs(a) < 0.001 ? k : sin(a * k) / a);
  return ([x, y, z]) => {
    const k = max(0, y / height),
      phi = roll * k,
      psi = pitch * k;
    x *= wide;
    z *= wide;
    return [
      arc(roll, k) + x * cos(phi),
      squash *
        height *
        (y < 0 ? y / height : (rise(roll, k) * rise(pitch, k)) / (k || 1)) -
        x * sin(phi) -
        z * sin(psi),
      arc(pitch, k) + z * cos(psi),
    ];
  };
}

const minus = (a, b) => a.map((n, i) => n - b[i]);
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (v) => {
  const n = Math.hypot(...v) || 1;
  return v.map((a) => a / n);
};

/**
 * Triangles for one pose. Each entry of `parts` is a run of vertices sharing a
 * colour. A part marked `flat` is artwork on the fur and has no outline.
 */
export function dedenne(pose) {
  const position = [],
    normal = [],
    parts = [];
  const body = bend(pose);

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
  function sheet(m, n, at, facing) {
    const points = [],
      normals = [];
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= m; i++) points.push(at(i / m, j / n));
    const point = (i, j) => points[i + j * (m + 1)];
    // A tube or ball joins up, so its seam borrows from both ends.
    const middle = floor((n + 1) / 2);
    const closed =
      m > 2 && Math.hypot(...minus(point(0, middle), point(m, middle))) < 1e-6;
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
      const [x, y, z] = points[k],
        [a, b, c] = normals[k];
      position.push(x, y, z);
      normal.push(a, b, c);
    };
    for (let j = 0; j < n; j++)
      for (let i = 0; i < m; i++) {
        const a = i + j * (m + 1),
          b = a + m + 1;
        const corners =
          facing < 0
            ? [a, b, a + 1, a + 1, b, b + 1]
            : [a, a + 1, b, a + 1, b + 1, b];
        corners.forEach(add);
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
  function tube(color, group, a, b, r, s = r, sides = 6) {
    const along = unit(minus(b, a));
    const side = unit(
      cross(along, abs(along[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]),
    );
    const up = cross(side, along);
    const length = Math.hypot(...minus(b, a));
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
          return body(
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
        const n = Math.hypot(c - a, d - b) || 1;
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

  const { ink, fur, cream, belly, cheek, coal, white, mouth, tongue } = palette;
  part(fur, 'body', false, () =>
    sheet(22, 16, (u, v) => {
      const y = v * height,
        r = radius(y),
        a = u * 2 * PI;
      return body([r * sin(a), y, 0.92 * r * cos(a)]);
    }),
  );
  spot(belly, 'belly', skin(0, 6.6, 0.25), 11.2, 7.6, 18, 5);
  for (const s of [-1, 1]) {
    // Teardrop ears hinge at the crown and fan out as they droop.
    const a = pose.ears + s * 0.04;
    const hinge = [s * 7.6, 29, -1];
    const ear = ([x, y, z]) => {
      const u = s * x * (1 + 0.045 * min(y, 5)) + z * 0.2,
        v = y + 9.6;
      return body([
        hinge[0] + s * (u * cos(a) + v * sin(a)),
        hinge[1] + v * cos(a) - u * sin(a),
        hinge[2] + z - v * pose.flat,
      ]);
    };
    ellipsoid(coal, 'ear' + s, ear, [8.9, 10, 2.1], 16, 10);
    ellipsoid(
      cream,
      'ear' + s,
      ([x, y, z]) => ear([x + s * 0.5, y + 0.5, z + 1.2]),
      [6.5, 7.6, 1.6],
      16,
      10,
    );
    spot(cheek, 'cheek' + s, skin(s * 10.6, 18.6), 2.8, 3.7);
    // Each cheek carries a barbed antenna and a plain whisker in a V.
    const root = [s * 11.4, 18.8, 10];
    const whisker =
      (tilt) =>
      (d, h = 0) => [
        root[0] + s * (d * cos(tilt) - h * sin(tilt)),
        root[1] + d * sin(tilt) + h * cos(tilt),
        root[2] - d * 0.4,
      ];
    const upper = whisker(pose.whiskers + 0.42),
      lower = whisker(pose.whiskers - 0.32);
    tube(ink, 'whisker' + s, upper(0), upper(15.5), 0.85, 0.7, 4);
    tube(ink, 'whisker' + s, lower(0), lower(12), 0.85, 0.4, 4);
    for (const d of [9, 12.6])
      tube(ink, 'whisker' + s, upper(d, -3), upper(d, 3), 0.65, 0.65, 4);
    // Short arms end in three pointed fingers.
    const [px, py, pz] = pose.hands;
    const hand = [s * px, py + s * pose.tremble, pz];
    const shoulder = [s * 12, 13.6, 7.5];
    tube(fur, 'arm' + s, shoulder, hand, 3.4, 2.9);
    const along = unit(minus(hand, shoulder));
    for (const f of [-1, 0, 1])
      tube(
        fur,
        'arm' + s,
        hand,
        [
          hand[0] + along[0] * 4 - along[1] * f * 2.4,
          hand[1] + along[1] * 4 + along[0] * f * 2.4,
          hand[2] + along[2] * 4,
        ],
        1.6,
        0.5,
        4,
      );
    for (const f of [-1, 0, 1])
      tube(
        fur,
        'foot' + s,
        [s * 8.5, 1.8 + pose.kick, 11],
        [s * 8.5 + f * 2.8, 1.2 + pose.kick * 2, 18.5 - abs(f)],
        2.4,
        0.9,
        5,
      );
    face(s);
  }
  // The long tail follows a curve through the pose's nine points and ends in
  // a jagged leaf.
  const joints = Array.from({ length: 9 }, (_, i) =>
    pose.tail.slice(3 * i, 3 * i + 3),
  );
  const last = joints.length - 1;
  const steps = 4 * last;
  const spine = Array.from({ length: steps + 1 }, (_, n) => {
    const i = min(last - 1, floor(n / 4)),
      t = n / 4 - i;
    const [a, b, c, d] = [-1, 0, 1, 2].map(
      (k) => joints[min(last, max(0, i + k))],
    );
    return b.map(
      (p, k) =>
        p +
        (t *
          (c[k] -
            a[k] +
            t *
              (2 * a[k] -
                5 * p +
                4 * c[k] -
                d[k] +
                t * (3 * (p - c[k]) + d[k] - a[k])))) /
          2,
    );
  });
  // Carry one frame along the curve so the tail never twists.
  let side = [0, 1, 0];
  const frames = spine.map((_, n) => {
    const along = unit(minus(spine[min(steps, n + 1)], spine[max(0, n - 1)]));
    const dot = along.reduce((sum, a, k) => sum + a * side[k], 0);
    side = unit(side.map((a, k) => a - along[k] * dot));
    return [side, cross(along, side)];
  });
  part(coal, 'tail', false, () =>
    sheet(6, steps, (u, v) => {
      const n = min(steps - 1, max(0, floor(v * steps))),
        t = v * steps - n;
      const a = u * 2 * PI;
      return body(
        spine[n].map((p, k) => {
          const at = (m) =>
            spine[m][k] +
            1.75 * (frames[m][0][k] * cos(a) + frames[m][1][k] * sin(a));
          return at(n) * (1 - t) + at(n + 1) * t;
        }),
      );
    }),
  );
  const tip = spine[steps],
    [dx, dy] = minus(tip, spine[steps - 2]);
  const lean = Math.atan2(dy, dx);
  for (const [turn, length] of [
    [0, 9.5],
    [0.8, 7.5],
    [-0.8, 7.5],
    [1.75, 5],
    [-1.75, 5],
  ]) {
    const a = lean + turn;
    tube(
      coal,
      'tail',
      [tip[0] + 1.5 * cos(lean), tip[1] + 1.5 * sin(lean), tip[2]],
      [tip[0] + length * cos(a), tip[1] + length * sin(a), tip[2] + 0.5],
      2.3,
      0.4,
      5,
    );
  }

  function face(s) {
    const eye = skin(s * 6 + pose.look, eyeline);
    const group = 'face';
    feature = s < 0 ? 'right' : 'left';
    features[feature] = eye(0, 0);
    const arc = (r, from, to, squeeze = 1) =>
      Array.from({ length: 7 }, (_, i) => {
        const a = from + ((to - from) * i) / 6;
        return [r * cos(a), r * squeeze * sin(a)];
      });
    if (pose.eyes === 'closed')
      stroke(ink, group, eye, arc(2.5, PI, 2 * PI, 0.75), 1.45);
    else if (pose.eyes === 'blink')
      stroke(
        ink,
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
        ink,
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
      spot(ink, group, eye, 4, 4.4);
      spot(white, group, skin(s * 6, eyeline, 0.6), 2.9, 3.3);
      spot(ink, group, skin(s * 5.8, eyeline, 0.85), 1.1, 1.2, 8, 1);
    } else if (pose.eyes === 'swirl') {
      spot(white, group, skin(s * 6, eyeline, 0.3), 3.9, 3.9);
      stroke(
        ink,
        group,
        skin(s * 6, eyeline, 0.6),
        Array.from({ length: 15 }, (_, i) => {
          const a = s * (i * 0.68 + pose.swirl);
          return [(0.2 + i * 0.26) * cos(a), (0.2 + i * 0.26) * sin(a)];
        }),
        1.05,
      );
    } else {
      const half = pose.eyes === 'half';
      spot(ink, group, eye, 2.2, half ? 1.3 : 3);
      if (half)
        stroke(
          ink,
          group,
          eye,
          [
            [-2.7, 1.1],
            [2.7, 1.1],
          ],
          1.2,
        );
      else
        spot(
          white,
          group,
          skin(s * 6 + pose.look + 0.6, eyeline + 1.2, 0.6),
          0.95,
          0.95,
          6,
          1,
        );
    }
    feature = undefined;
    if (s < 0) return;
    const lips = skin(pose.look, lipline);
    feature = 'mouth';
    features.mouth = lips(0, 0);
    if (pose.mouth === 'happy') {
      spot(ink, group, skin(pose.look, lipline - 0.4), 3.3, 2.4);
      spot(tongue, group, skin(pose.look, lipline - 1, 0.6), 2.2, 1.3);
      spot(white, group, skin(pose.look, lipline + 0.9, 0.7), 1.3, 0.8, 8, 1);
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
    else
      stroke(
        ink,
        group,
        lips,
        [
          [-1.7, 0.6],
          [0, -0.5],
          [1.7, 0.6],
        ],
        1.1,
      );
    feature = 'nose';
    features.nose = skin(pose.look, 22.6)(0, 0);
    spot(ink, group, skin(pose.look, 22.6), 0.95, 0.7, 6, 1);
    feature = undefined;
  }
  return { position, normal, parts, features };
}
