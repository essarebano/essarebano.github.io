// The close-up and the TV share a 348 × 192 pixel framebuffer.
import { gradient, line, oval, poly, rect, star } from './pixel';
import { lighting, verge } from './roadside';
import { district, height, bend, boostDuration, merge } from './race';
import { road, project, base, offset, particles } from './skyway';

const ink = '#221936',
  white = '#fff4cf',
  cyan = '#56fff4',
  gold = '#ffbb35';
const paint = ['#ffd34f', '#f4f1ff', '#4fd8e8', '#ff9a3d', '#b98bff'];
const sides = [-1, 1];
const mirrorEntry = -0.15;

function pickup(x, y, size, ramp) {
  const point = (u, v) => [x + u * size, y + v * size];
  if (ramp) {
    poly(
      [point(-12, -10), point(12, -10), point(16, 5), point(-16, 5)],
      '#e0622c',
      ink,
    );
    for (const v of [-6, 0])
      poly(
        [
          point(-11, v + 2),
          point(0, v - 2),
          point(11, v + 2),
          point(11, v + 5),
          point(0, v + 1),
          point(-11, v + 5),
        ],
        white,
      );
  } else {
    oval(x, y, 10 * size, 10 * size, cyan, ink);
    oval(x, y, 8 * size, 8 * size, '#1967a4');
    poly(
      [
        point(1, -8),
        point(-5, 1),
        point(-1, 1),
        point(-3, 8),
        point(6, -2),
        point(1, -2),
        point(4, -8),
      ],
      '#ffef68',
    );
  }
}

// Hammy's tricolor coat and pink ears are visible above the seats.
function car(x, y, s, color, flat, driver, kind = 'sedan') {
  const truck = ['truck', 'jeepney', 'bus', 'suv'].includes(kind);
  if (kind === 'taxi') color = '#fffbe8';
  const lean = driver ? driver.velocity * 0.46 : 0;
  const part = (u, v, w, h, c) => {
    const left = x + s * (u - (lean * v) / 20),
      top = y + s * v;
    rect(
      left,
      top,
      Math.max(1, Math.round(left + s * w) - Math.round(left)),
      Math.max(1, Math.round(top + s * h) - Math.round(top)),
      c,
    );
  };
  if (kind === 'motorcycle' || kind === 'motoTaxi' || kind === 'tricycle') {
    const trike = kind === 'tricycle';
    const u = trike ? -7 : 0;
    part(u - 2, -7, 4, 20, ink);
    part(u - 4, -4, 8, 13, color);
    part(u - 5, -6, 10, 9, ink);
    part(u - 4, -5, 8, 7, '#52527c');
    part(u - 3, -3, 6, 2, '#ffe14b');
    part(u - 4, -12, 8, 7, ink);
    part(u - 3, -12, 6, 5, color);
    part(u - 2, -11, 4, 1, white);
    part(u - 2, 6, 4, 2, '#ff4948');
    part(u - 1, 9, 2, 2, white);
    if (kind === 'motoTaxi') {
      part(-5, -6, 10, 12, '#126bc4');
      part(-5, -9, 10, 8, ink);
      part(-4, -9, 8, 6, '#48edfc');
      part(-3, -8, 6, 1, white);
      part(-4, 2, 8, 2, white);
    }
    if (trike) {
      part(-1, -11, 14, 21, ink);
      part(0, -9, 12, 16, color);
      part(1, -7, 10, 7, '#312d49');
      // Passenger peeking through the sidecar window.
      part(3, -8, 6, 6, ink);
      part(4, -6, 4, 4, '#ea9c73');
      part(3, -2, 6, 3, '#f05084');
      part(0, 1, 12, 2, white);
      part(9, 6, 3, 7, ink);
      part(-13, -16, 27, 5, ink);
      part(-12, -15, 25, 2, '#ffc748');
      part(7, 4, 4, 2, '#ff4139');
    }
    return;
  }
  // Project the front axle farther down the road. From an outside
  // lane the inboard door and front wheel are visible in the chase view.
  if (!flat) {
    const side = Math.sign(174 - x);
    const rear = x + side * 13 * s;
    const nose = 174 + (rear - 174) * 0.78 + lean * s;
    const high = y - 12 * s;
    poly(
      [
        [rear, y + 9 * s],
        [nose, high + 10 * s],
        [nose, high],
        [rear, y - 4 * s],
      ],
      color,
      ink,
    );
    line([rear, y - 3 * s], [nose, high + 1], white);
    oval(nose - side * 2 * s, high + 9 * s, 2 * s, 4 * s, ink);
    poly(
      [
        [x - 11 * s, y - 7 * s],
        [x + 11 * s, y - 7 * s],
        [174 + (x - 174) * 0.78 + lean * s + 10 * s, high],
        [174 + (x - 174) * 0.78 + lean * s - 10 * s, high],
      ],
      color,
      ink,
    );
  }
  const front = flat ? -22 : truck ? -19 : -10;
  for (const d of sides) {
    part(d * 10 - 3, 4, 6, 10, ink);
    part(d * 10 - 3, 9, 6, 2, '#443b57');
    part(d * 13 - 2, -5, 4, 3, ink);
    part(d * 13 - 1, -5, 3, 2, color);
  }
  part(-12, front, 24, 12 - front, ink);
  part(-11, front + 1, 22, 10 - front, color);
  part(-14, -4, 28, 14, ink);
  part(-13, -3, 26, 11, color);
  part(-11, front + 3, 22, 1, white);
  if (truck) {
    part(-11, front + 2, 22, 2 - front, '#635a7a');
    part(-10, front + 3, 20, -front, color);
    part(0, front + 3, 1, -front, '#514463');
  } else {
    part(-10, flat ? -14 : -9, 20, flat ? 16 : 10, ink);
    part(-9, flat ? -13 : -8, 18, flat ? 5 : 6, '#68cfe8');
    part(-8, flat ? -13 : -8, 10, 1, white);
    if (driver) {
      for (const d of sides) part(d * 5 - 4, -4, 8, 6, '#713449');
      const head = (flat ? -7 : -11) + (driver.over ? 2 : driver.air ? -2 : 0);
      const u = -3;
      part(u - 6, head + 1, 12, 7, ink);
      part(u - 4, head - 1, 8, 10, ink);
      part(u - 4, head, 8, 8, white);
      part(u - 5, head + 2, 10, 5, white);
      part(u - 5, head + 2, 4, 5, '#e49b57');
      part(u + 2, head + 2, 3, 5, '#524253');
      for (const d of sides) {
        part(u + d * 4 - 2, head - 2, 4, 4, ink);
        part(u + d * 4 - 1, head - 1, 2, 2, '#ffa39f');
      }
      part(u - 4, head + 7, 8, 1, '#28abae');
    } else part(-9, -4, 18, 5, color);
  }
  if (kind === 'bus') {
    part(-13, -22, 26, 25, ink);
    part(-12, -21, 24, 24, white);
    part(-11, -20, 22, 3, '#eb5243');
    part(-10, -16, 20, 11, '#263953');
    part(-8, -15, 6, 3, '#ffb437');
    part(-9, -10, 18, 4, '#53728d');
    part(-12, -4, 24, 3, color);
    part(-12, -1, 24, 3, '#e84739');
  } else if (kind === 'jeepney') {
    // Polished metal, a central open doorway and a rear step.
    part(-14, -18, 28, 23, ink);
    part(-13, -17, 26, 21, '#c6d5dc');
    part(-15, -20, 30, 4, ink);
    part(-14, -20, 28, 2, color);
    part(-12, -15, 24, 3, '#ed4838');
    part(-12, -11, 24, 7, '#2a4e60');
    part(-12, -3, 24, 4, color);
    part(-12, 1, 24, 2, '#fedc45');
    part(-5, -13, 10, 18, white);
    part(-4, -12, 8, 20, ink);
    part(-3, -11, 6, 4, '#785659');
    for (const d of sides) part(d * 10 - 1, -10, 1, 6, '#9dd8de');
  } else if (kind === 'pickup') {
    part(-11, -5, 22, 8, ink);
    part(-9, -4, 18, 6, '#646174');
    for (let i = -8; i <= 8; i += 4) part(i, -4, 1, 6, ink);
  } else if (kind === 'suv') {
    part(-10, -16, 20, 10, '#27364d');
    part(-9, -15, 16, 2, '#87b0c2');
    part(-11, -20, 22, 2, ink);
    part(-5, -7, 10, 9, ink);
    part(-3, -5, 6, 5, '#9092a8');
  } else if (kind === 'taxi') {
    part(-6, -16, 12, 6, ink);
    part(-5, -15, 10, 4, '#ffca35');
    for (let i = -10; i < 11; i += 4) part(i, 0, 2, 2, ink);
  }
  part(-13, 2, 26, 2, driver ? '#ff8080' : white);
  part(-12, 4, 24, 5, ink);
  part(-11, 9, 22, 1, '#868097');
  part(-3, 6, 6, 3, white);
  if (kind === 'jeepney') {
    part(-4, 0, 8, 9, ink);
    part(-6, 9, 12, 2, '#d4dfdb');
  }
  for (const d of sides) {
    part(d * 8 - 3, 5, 6, 2, '#fb394a');
    part(d * 9 - 1, 5, 2, 2, '#ffdc75');
    part(d * 7 - 2, 10, 4, 2, ink);
    if (driver?.boost && !driver.over) {
      part(d * 7 - 2, 12, 4, 6 + (Math.floor(driver.seconds * 37) % 5), cyan);
      part(d * 7 - 1, 12, 2, 5, white);
    }
  }
}

function portrait(race) {
  const x = 39 + Math.round(race.velocity * 0.45),
    y = race.air ? 21 : 24;
  rect(5, 5, 68, 37, ink);
  rect(7, 7, 64, 33, '#b8c1ec');
  rect(9, 9, 60, 29, '#3d4675');
  rect(9, 25, 60, 13, '#807ab2');
  for (const d of sides) {
    oval(x + d * 12, y - 8, 5, 5, d < 0 ? '#d5864d' : '#514355', ink);
    oval(x + d * 12, y - 8, 3, 3, '#ffa7a3');
  }
  oval(x, y + 2, 18, 13, white, ink);
  oval(x - 10, y, 7, 9, '#df9756');
  oval(x + 10, y, 7, 9, '#524355');
  oval(x, y + 7, 17, 6, white);
  for (const d of sides) {
    const u = x + d * 9;
    oval(x + 12 * d, y + 6, 4, 2, '#ff989b');
    if (race.over) {
      for (const a of sides)
        line([u - 3, y - 2 * a], [u + 2, y + 3 * a], ink, 2);
    } else if (race.boost) {
      line([u - 3, y + 2], [u, y - 1], ink, 2);
      line([u, y - 1], [u + 3, y + 2], ink, 2);
    } else {
      const blink =
        race.bump > 0.48 || (race.seconds % 3.4 > 3.29 && !race.air);
      oval(u, y + 1, 3, blink ? 0 : race.air ? 5 : 4, ink);
      if (!blink) rect(u - 1, y - 1, 2, 2, white);
      if (Math.abs(race.velocity) > 1)
        line([u - 3 * d, y - 3], [u + 3 * d, y - 6], ink, 2);
    }
  }
  rect(x - 2, y + 4, 4, 2, '#ed7084');
  if (race.over || race.air || race.boost) {
    oval(x, y + 9, race.boost ? 5 : 3, 3, ink);
    rect(x - 2, y + 10, 4, 2, '#ff7789');
  } else {
    rect(x - 3, y + 8, 7, 2, ink);
    rect(x, y + 7, 1, 2, ink);
  }
}

// A reflected view keeps left-lane cars on the driver's left. The road
// shifts with Hammy, and the dashed lines travel away from the camera.
function rearview(race, light) {
  const area = district(race.distance - 0.5);
  const center = 174;
  const behind = bend(race.distance - 0.4) * 9;
  rect(169, 0, 10, 6, ink);
  rect(107, 5, 134, 37, ink);
  rect(109, 7, 130, 33, '#a69cbc');
  rect(111, 9, 126, 29, gradient(0, 9, 0, 20, light.sky));
  for (let i = 0; i < 18; i++) {
    const h =
      area === 'city'
        ? 2 + ((i * 13) % 6)
        : area === 'beach'
          ? 1
          : 2 + Math.sin(i) * 2;
    rect(111 + i * 7, 20 - h, 7, h, '#6a4a7a');
  }
  for (let j = 1; j <= 18; j++) {
    const lane = (27 * j) / 18;
    const x = center + behind * (1 - j / 18) - race.x * lane * 0.65;
    const z = (18 / j - 1) / 3;
    const stripe = Math.floor((race.distance - z) * 14) % 2 === 0;
    rect(111, 19 + j, 126, 1, verge(area, j));
    rect(x - lane * 1.6, 19 + j, lane * 3.2, 1, stripe ? '#ffce60' : ink);
    rect(x - lane * 1.5, 19 + j, lane * 3, 1, '#494460');
    if (stripe)
      for (const d of sides) rect(x + d * lane * 0.5, 19 + j, 1, 1, white);
  }
  if (light.night)
    rect(111, 19, 126, 19, 'rgba(10,14,53,' + light.night * 0.47 + ')');
  // Cars are appended at the horizon, so older, farther cars paint first.
  for (const car of race.cars) {
    if (car.z > mirrorEntry) continue;
    const scale = 1 / (1 + 3 * (mirrorEntry - car.z));
    const x =
      center + behind * (1 - scale) + (car.lane - race.x * 0.65) * 27 * scale;
    const y = 19 + 18 * scale;
    if (car.kind === 'pothole') {
      oval(x, y, 7 * scale, 2 * scale, ink);
      continue;
    }
    const truck = ['truck', 'bus', 'jeepney', 'suv'].includes(car.kind);
    const w = Math.max(
      2,
      Math.round(
        (car.kind === 'motorcycle' || car.kind === 'motoTaxi' ? 4 : 9) * scale,
      ),
    );
    const h = Math.round((truck ? 16 : 11) * scale);
    const color = car.kind === 'taxi' ? white : paint[car.paint];
    const roof = truck ? 0 : Math.floor(w * 0.3);
    rect(x - w + roof, y - h, 2 * (w - roof), h, ink);
    rect(x - w, y - h * 0.55, 2 * w, h * 0.55, ink);
    rect(
      x - w + 1,
      y - h * 0.55 + 1,
      2 * w - 2,
      Math.max(1, h * 0.55 - 2),
      color,
    );
    if (w >= 4) {
      rect(
        x - w + roof + 1,
        y - h + 1,
        2 * (w - roof - 1),
        Math.max(1, h * 0.38),
        '#68cfe8',
      );
      rect(x - w + roof + 1, y - h + 1, w - roof - 1, 1, white);
      rect(x - w * 0.32, y - h * 0.27, w * 0.64, Math.max(1, h * 0.16), ink);
    }
    for (const d of sides)
      rect(
        x + d * w * 0.65 - scale,
        y - h * 0.36,
        Math.max(1, 3 * scale),
        Math.max(1, 2 * scale),
        white,
      );
  }
}

export function raceView(race, period) {
  const light = lighting(period, race.seconds);
  road(race, light);
  const flat = race.overhead;
  const x =
    174 + offset(race, 0) + project(0, flat).lane * (race.x + merge(race));
  const lift = height(race);
  const hit = race.impact;
  const jolt =
    race.bump && !race.reduced ? Math.sin(race.bump * 55) * race.bump * 9 : 0;
  const y = base + jolt - lift * 42 - Math.sin(hit * Math.PI) * 13;
  if (light.night > 0) {
    for (const side of sides) {
      const u = x + side * (flat ? 10 : 17);
      poly(
        [
          [u - 3, base - 9],
          [u - 17, base - 50],
          [u + 17, base - 50],
          [u + 3, base - 9],
        ],
        gradient(0, base - 50, 0, base - 10, [
          '#fff3a800',
          'rgba(255,243,168,' + light.night * 0.35 + ')',
        ]),
      );
    }
  }
  const drawDriver = () => {
    oval(x, base + 10, flat ? 18 : 30, 5, '#19163099');
    car(x, y, (flat ? 1.15 : 1.88) * (1 + lift * 0.18), '#f22b49', flat, race);
  };
  let drawn = false;
  // Road damage stays beneath every vehicle, including after impact.
  const layer = (thing) => (thing.kind === 'pothole' ? 0 : 1);
  const objects = [...race.cars, ...race.items];
  for (const thing of objects.sort(
    (a, b) => layer(a) - layer(b) || b.z - a.z,
  )) {
    if (thing.z <= mirrorEntry) continue;
    if (layer(thing) && thing.z < 0 && !drawn && !race.air && !race.over) {
      drawDriver();
      drawn = true;
    }
    const p = project(thing.z, flat);
    const u = 174 + offset(race, thing.z) + thing.lane * p.lane;
    const s = p.lane / 54;
    if (thing.kind === 'pothole') {
      oval(u, p.y, 15 * s, 7 * s, '#df994d', ink);
      oval(u, p.y, 13 * s, 6 * s, '#93847a');
      oval(u - s, p.y + s, 11 * s, 5 * s, '#1a1525');
      for (const d of sides) {
        line([u + d * 9 * s, p.y], [u + d * 17 * s, p.y - 5 * s], ink);
        rect(u + d * 6 * s, p.y - 5 * s, 3 * s, 2 * s, white);
      }
    } else if ('ramp' in thing) pickup(u, p.y, s, thing.ramp);
    else {
      oval(
        u,
        p.y + 10 * s,
        (thing.kind === 'motorcycle' || thing.kind === 'motoTaxi' ? 6 : 15) * s,
        4 * s,
        '#19163099',
      );
      car(u, p.y, s, paint[thing.paint], flat, null, thing.kind);
      if (thing.rival && thing.z > 0) {
        const yTip = p.y - 24 * s;
        poly(
          [
            [u - 6, yTip - 6],
            [u + 6, yTip - 6],
            [u, yTip],
          ],
          gold,
          ink,
        );
        if (thing.target !== null && thing.z > 0.54) {
          const aim = 174 + offset(race, thing.z) + thing.target * p.lane;
          rect(aim - 10 * s, p.y + 14 * s, 20 * s, 3, '#ff6374');
        }
      }
    }
  }
  if (!drawn) drawDriver();
  if (race.over) {
    for (let i = 0; i < 12; i++) {
      const angle = i * 2.4;
      const u = x + Math.cos(angle) * (30 + hit * 18),
        v = y - 14 + Math.sin(angle) * (18 + hit * 12);
      if (i % 2) star(u, v, gold, 4);
      else oval(u, v, 3 + hit * 3, 3 + hit * 3, '#e6c5b7', ink);
    }
  } else if (race.boost) {
    rect(258, 36, 82, 10, ink);
    rect(260, 38, (78 * race.boost) / boostDuration, 6, cyan);
  }
  particles(race, x, y);
  portrait(race);
  rearview(race, light);
}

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
  for (const d of sides) {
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
