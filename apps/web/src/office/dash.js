// The instruments in front of the driver. They load with the controls.
import { line, oval, poly } from './pixel.js';

const ink = '#221936',
  white = '#fff4cf',
  cyan = '#56fff4',
  gold = '#ffbb35';

// Draw the rim and spokes on a fixed pixel grid so the edges stay crisp.
export function wheelView(angle) {
  const a = (angle * Math.PI) / 180;
  const point = (x, y) => [
    48 + x * Math.cos(a) - y * Math.sin(a),
    48 + x * Math.sin(a) + y * Math.cos(a),
  ];
  oval(48, 48, 45, 45, ink);
  oval(48, 48, 42, 42, '#9d8da9');
  oval(48, 48, 40, 40, '#534967');
  oval(48, 48, 35, 35, '#34283e');
  oval(48, 48, 31, 31, ink);
  for (const d of [-1, 1]) {
    for (const y of [-16, -10, -4, 2, 8, 14]) {
      const u = d * Math.sqrt(38 * 38 - y * y);
      line(point(u - 2, y), point(u + 2, y + 1), '#c8aec1', 2);
    }
    poly(
      [point(d * 9, -5), point(d * 33, -10), point(d * 33, 1), point(d * 9, 7)],
      '#ac99b1',
      ink,
    );
    line(point(d * 16, 0), point(d * 27, -3), '#4b405b', 2);
  }
  poly(
    [point(-7, 9), point(7, 9), point(4, 33), point(-4, 33)],
    '#82708e',
    ink,
  );
  poly(
    [point(-4, -43), point(4, -43), point(3, -33), point(-3, -33)],
    gold,
    ink,
  );
  poly(
    [
      [44, 0],
      [52, 0],
      [48, 5],
    ],
    white,
  );
  oval(48, 48, 14, 14, '#51435e', ink);
  oval(48, 48, 11, 11, '#be3548', ink);
  oval(48, 46, 10, 9, '#f55452');
  const pad = (x, y, r) => {
    const [u, v] = point(x, y);
    oval(u, v, r, r, white);
  };
  pad(0, 3, 4);
  pad(-5, -2, 2);
  pad(0, -5, 2);
  pad(5, -2, 2);
}

// An illuminated 240-degree scale. Leave the bottom of the dial clear
// for a text readout that stays sharp at the browser's native resolution.
export function gaugeView(value, nitro) {
  const fraction = value / (nitro ? 100 : 240);
  const light = nitro ? cyan : gold;
  const divisions = nitro ? 40 : 48;
  const at = (t, r) => {
    const a = ((t - 0.5) * Math.PI * 4) / 3;
    return [60 + r * Math.sin(a), 60 - r * Math.cos(a)];
  };
  oval(60, 60, 60, 60, '#0e0c1d');
  oval(60, 60, 57, 57, '#a7a0b8');
  oval(60, 62, 56, 55, '#615a74');
  oval(60, 60, 54, 54, '#242038');
  oval(60, 60, 51, 51, '#100f20');
  for (let i = 0; i <= divisions; i++) {
    const t = i / divisions,
      major = i % (nitro ? 5 : 4) === 0;
    const color = !nitro && t >= 0.83 ? '#ff6156' : light;
    line(
      at(t, 48),
      at(t, major ? 39 : 44),
      major ? white : '#887e9b',
      major ? 2 : 1,
    );
    line(at(t, 53), at(t, 50), t <= fraction ? color : '#504a63', 2);
    if (t <= fraction || (!nitro && t >= 0.83))
      line(at(t, 48), at(t, major ? 39 : 44), color, major ? 2 : 1);
  }
  const a = fraction;
  poly(
    [at(a, 45), at(a - 0.375, 3), at(a, -10), at(a + 0.375, 3)],
    nitro ? cyan : '#ff5146',
    ink,
  );
  line(at(a, 40), at(a, 6), nitro ? white : '#ffad72');
  oval(60, 60, 6, 6, '#a599ae', ink);
  oval(60, 60, 4, 4, '#383048');
  oval(60, 60, 2, 2, light);
}
