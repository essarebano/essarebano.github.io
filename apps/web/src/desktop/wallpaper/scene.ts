import {
  beacons,
  billboards,
  chance,
  clock,
  drawCity,
  drawGround,
  drawTrees,
  flagpole,
  grain,
  height,
  lamps,
  pathAt,
  rail,
  shelter,
  site,
  street,
  width,
  type Layer,
} from './city.ts';
import {
  createLife,
  picnics,
  screenX,
  stallHours,
  sweepers,
  traffic,
  working,
  type Lane,
  type Mover,
} from './life.ts';
import {
  blend,
  colorsAt,
  curve,
  darkness,
  lit,
  rgb,
  tones,
  type Rgb,
} from './palette.ts';
import { look, type Look, type Role } from './people.ts';
import {
  barricade,
  iceCream,
  picnic,
  poses,
  stalls,
  vehicles,
  type Pose,
  type Vehicle,
} from './sprites.ts';

export { height, width };

const amber = rgb('#ffcf7a');
const beam = rgb('#fff3c4');
const cool = rgb('#cfe6ff');
const moonlight = rgb('#e8f0fa');
const flagBlue = rgb('#2456b8');
const flagRed = rgb('#cf2f3c');
const crater = rgb('#c4d3e8');
const red = rgb('#ff4b3e');
const neon = ['#ff5fa2', '#4fe0d8', '#ffc14d', '#8f7bff'].map(rgb);
const paints = [
  ['#d8433b', '#2f63b8'],
  ['#2f7fc4', '#f0c63f'],
  ['#e8a02e', '#c23a3a'],
  ['#3a9a68', '#f4e6c0'],
  ['#e9e4d8', '#3d6fb0'],
  ['#7a4fa3', '#f0a23c'],
].map((pair) => pair.map(rgb));
const fixed: Record<string, Rgb> = {
  g: rgb('#a9d3e2'),
  k: rgb('#2b2f3a'),
  m: rgb('#c9ced4'),
  w: rgb('#f5f1e6'),
  y: rgb('#f2c23e'),
  r: rgb('#d8433b'),
  o: rgb('#1e212a'),
  h: rgb('#fff0c0'),
  t: rgb('#a5322c'),
  a: rgb('#2a2024'),
  d: rgb('#b8743f'),
  n: rgb('#3b3138'),
  l: rgb('#ffb43a'),
  e: rgb('#ff6a3a'),
};
const groups = [
  { x: 170, y: 256, order: 0.1 },
  { x: 241, y: 259, order: 0.05 },
  { x: 315, y: 256, order: 0.3 },
];
const kitchens = [
  { kind: 'coffee', x: 138, awning: '#7a4a33', front: '#5b382a' },
  { kind: 'juice', x: 207, awning: '#3fa866', front: '#f08a3c' },
  { kind: 'barbecue', x: 281, awning: '#d8433b', front: '#8c2f2b' },
  { kind: 'streetFood', x: 354, awning: '#2f7fc4', front: '#e0b03a' },
] as const;
const stars = Array.from({ length: 70 }, (_, i) => ({
  x: Math.floor(chance(i + 1) * width),
  y: Math.floor(chance(i + 600) ** 1.5 * 100),
  power: 0.25 + chance(i + 900) * 0.6,
}));

const clouds = [
  { x: 150, y: 40, size: 62, speed: 1.5 },
  { x: 246, y: 62, size: 36, speed: 1 },
  { x: 402, y: 32, size: 68, speed: 1.7 },
  { x: 330, y: 88, size: 46, speed: 0.8 },
  { x: 40, y: 80, size: 40, speed: 0.9 },
  { x: 540, y: 52, size: 50, speed: 1.3 },
].map((cloud, id) => ({
  ...cloud,
  // The outline is the tallest of a few round puffs on a flat base.
  tops: Array.from({ length: cloud.size }, (_, x) =>
    Math.max(
      1,
      ...[0.2, 0.42, 0.63, 0.82].map((place, puff) => {
        const radius =
          cloud.size * (0.1 + chance(id * 7 + puff) * 0.07) +
          (puff === 1 || puff === 2 ? 3 : 0);
        const dx = x - place * cloud.size;
        return Math.round(Math.sqrt(Math.max(0, radius ** 2 - dx ** 2)));
      }),
    ),
  ),
}));

/** Sun and moon share one path. Progress 0 rises and 1 sets. */
export const orbit = (progress: number) => ({
  x: Math.round(246 + 104 * progress),
  y: Math.round(150 - 118 * Math.sin(Math.PI * progress)),
});
const up = (progress: number) => progress > -0.1 && progress < 1.1;

/** The share of windows with a light on */
const awake = curve([
  [0, 0.4],
  [3, 0.18],
  [5, 0.25],
  [6.3, 0],
  [17, 0],
  [19, 0.72],
  [22, 0.72],
  [24, 0.4],
]);
/** One pixel as a single number, for little-endian screens. */
const pack = ([r, g, b]: Rgb) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;

const wrap = (value: number, size: number) => ((value % size) + size) % size;

/** Metro Manila, seen across a park. */
export function createScene() {
  const city = drawCity();
  const ground = drawGround();
  const trees = drawTrees();
  const life = createLife();
  // People keep their clothes, so choose them once.
  const wardrobe = new Map<string, Look>();
  function dressed(role: Role, seed: number) {
    const key = role + seed;
    let found = wardrobe.get(key);
    if (!found) {
      if (wardrobe.size > 400) wardrobe.clear();
      wardrobe.set(key, (found = look(role, seed)));
    }
    return found;
  }

  /** Draws one moment into RGBA pixels. */
  function paint(pixels: Uint8ClampedArray, hour: number, seconds: number) {
    const tone = colorsAt(hour);
    const inks = tones.map((name) => pack(tone[name]));
    const whole = new Uint32Array(pixels.buffer);
    const dark = darkness(hour);

    function dot(x: number, y: number, color: Rgb, alpha = 1) {
      if (x < 0 || x >= width || y < 0 || y >= height || alpha <= 0) return;
      const at = (y * width + x) * 4;
      pixels[at] += (color[0] - pixels[at]) * alpha;
      pixels[at + 1] += (color[1] - pixels[at + 1]) * alpha;
      pixels[at + 2] += (color[2] - pixels[at + 2]) * alpha;
    }
    // Whole pixels are written at once, which keeps each frame short.
    function land(layer: Layer) {
      for (let i = 0; i < layer.length; i++)
        if (layer[i]) whole[i] = inks[layer[i] - 1];
    }
    /** A dithered pool of light. Flat pools lie on the ground. */
    function glow(
      x: number,
      y: number,
      [reach, tall]: readonly [number, number],
      color: Rgb,
      strength: number,
    ) {
      if (strength <= 0) return;
      for (let dy = -tall; dy <= tall; dy++)
        for (let dx = -reach; dx <= reach; dx++) {
          const away = (dx / reach) ** 2 + (dy / tall) ** 2;
          if (away >= 1) continue;
          const near = 1 - Math.sqrt(away);
          const level = Math.floor(near * near * 6 + grain(x + dx, y + dy)) / 6;
          dot(x + dx, y + dy, color, level * strength);
        }
    }
    function sprite(
      art: readonly string[],
      x: number,
      y: number,
      color: (mark: string) => Rgb | undefined,
      { flip = false, alpha = 1 } = {},
    ) {
      art.forEach((row, dy) => {
        for (let dx = 0; dx < row.length; dx++) {
          const mark = row[flip ? row.length - 1 - dx : dx];
          const ink = mark === '.' ? undefined : color(mark);
          if (ink) dot(x + dx, y + dy, ink, alpha);
        }
      });
    }
    /** Things on the street take the light of the hour. */
    const shaded = (color: Rgb) => lit(color, tone.light);

    // Sky
    const steps = 18;
    const bands = Array.from({ length: steps + 1 }, (_, i) => {
      const down = i / steps;
      return pack(
        down < 0.55
          ? blend(tone.skyTop, tone.skyMiddle, down / 0.55)
          : blend(tone.skyMiddle, tone.skyLow, (down - 0.55) / 0.45),
      );
    });
    for (let y = 0; y < street; y++)
      for (let x = 0; x < width; x++)
        whole[y * width + x] =
          bands[Math.min(steps, Math.floor((y / 150) * steps + grain(x, y)))];
    stars.forEach(({ x, y, power }, i) =>
      dot(
        x,
        y,
        cool,
        dark * power * (0.75 + 0.25 * Math.sin(seconds * (1 + (i % 4)) + i)),
      ),
    );

    // Sun and moon
    const daytime = (hour - 5.7) / 12.6;
    const nighttime = wrap(hour - 18.4, 24) / 11;
    if (up(daytime)) {
      const { x, y } = orbit(daytime);
      glow(x, y, [92, 92], tone.sun, 0.6);
      for (let dy = -17; dy <= 17; dy++)
        for (let dx = -17; dx <= 17; dx++)
          if (Math.hypot(dx, dy) <= 17.4) dot(x + dx, y + dy, tone.sun);
    }
    if (up(nighttime)) {
      const { x, y } = orbit(nighttime);
      glow(x, y, [56, 56], moonlight, 0.4 * dark);
      for (let dy = -12; dy <= 12; dy++)
        for (let dx = -12; dx <= 12; dx++)
          if (Math.hypot(dx, dy) <= 12.4) {
            const mark =
              Math.hypot(dx + 4, dy + 3) < 3.2 ||
              Math.hypot(dx - 5, dy - 4) < 2.5 ||
              Math.hypot(dx - 3, dy + 7) < 1.6;
            dot(x + dx, y + dy, mark ? crater : moonlight);
          }
    }

    // Clouds
    for (const { x: start, y, size, speed, tops } of clouds) {
      const x = Math.floor(wrap(start + seconds * speed, width + 100)) - 80;
      const alpha = 1 - dark * 0.35;
      tops.forEach((top, column) => {
        for (let rise = 0; rise < top; rise++) {
          const under = rise / 7 + grain(x + column, y - rise) * 0.5 < 0.62;
          dot(
            x + column,
            y - rise,
            under ? tone.cloudShade : tone.cloud,
            alpha,
          );
        }
      });
      // Thin streaks keep the flat base from looking cut off.
      for (let column = 0; column < size * 0.6; column++) {
        dot(x + 8 + column, y + 3, tone.cloudShade, alpha * 0.8);
        if (column < size * 0.35)
          dot(x + size - 6 + column, y + 1, tone.cloud, alpha * 0.7);
      }
    }

    // Birds by day, and a plane on its way to the airport after dark
    const lead = wrap(seconds * 9 + 250, width + 260) - 60;
    for (let bird = 0; bird < 5; bird++) {
      const rank = Math.ceil(bird / 2);
      const x = Math.round(lead - rank * 11);
      const y = Math.round(
        54 + (bird % 2 ? 5 : -5) * rank + Math.sin(seconds + bird) * 2,
      );
      const lift = Math.sin(seconds * 7 + bird * 1.3) > 0 ? -1 : 1;
      const alpha = 1 - dark * 2;
      dot(x, y, tone.steel, alpha);
      for (const wing of [-1, 1]) {
        dot(x + wing, y, tone.steel, alpha);
        dot(x + wing * 2, y + lift, tone.steel, alpha);
        dot(x + wing * 3, y + lift, tone.steel, alpha);
      }
    }
    const planeX = Math.round(width + 40 - wrap(seconds * 13, width + 300));
    const planeY = Math.round(30 + (width - planeX) * 0.07);
    for (let dx = 0; dx < 6; dx++) dot(planeX + dx, planeY, cool, dark * 0.45);
    dot(planeX, planeY, beam, dark);
    if (wrap(seconds, 1) < 0.3) glow(planeX + 5, planeY, [3, 3], red, dark);

    // City
    land(city.layer);
    const share = awake(hour);
    for (const { x, y, wide, turn, far } of city.windows) {
      if (turn >= share) continue;
      const color = turn * 40 - Math.floor(turn * 40) > 0.72 ? cool : amber;
      const bright =
        (far ? 0.45 : 0.6 + ((turn * 977) % 1) * 0.4) * (0.4 + dark * 0.6);
      for (let dx = 0; dx < wide; dx++) dot(x + dx, y, color, bright);
      if (!far) dot(x, y + 1, color, bright * 0.7);
    }
    // City glow gathers in the haze between the towers.
    if (dark > 0)
      for (let x = 30; x < width; x += 70)
        glow(x, 176, [58, 34], neon[2], dark * 0.22);
    beacons.forEach(([x, y], i) => {
      if (wrap(seconds + i * 0.7, 2) < 1)
        glow(x, y, [4, 4], red, 0.25 + dark * 0.75);
    });
    billboards.forEach(({ x, y, wide, tall }, i) => {
      const turn = seconds / 5 + i * 1.7;
      const color = neon[Math.floor(turn) % neon.length];
      const next = neon[(Math.floor(turn) + 1) % neon.length];
      const face = (ink: Rgb) => blend(shaded(ink), ink, dark);
      for (let dy = -1; dy <= tall; dy++)
        for (let dx = -1; dx <= wide; dx++) {
          const frame = dy < 0 || dx < 0 || dy === tall || dx === wide;
          // Each picture wipes across the one before it.
          const wiped = dx / wide < (turn % 1) * 5 - 4;
          const shape = Math.hypot(dx - wide / 2, (dy - tall / 2) * 1.2) < 3;
          dot(
            x + dx,
            y + dy,
            frame ? tone.steel : face(shape ? beam : wiped ? next : color),
          );
        }
      glow(x + (wide >> 1), y + (tall >> 1), [18, 14], color, dark * 0.3);
    });
    // The tower clock tells the hour of the scene.
    const dial = blend(tone.concrete, beam, dark);
    for (let dy = -3; dy <= 3; dy++)
      for (let dx = -3; dx <= 3; dx++)
        if (Math.hypot(dx, dy) < 3.6) dot(clock.x + dx, clock.y + dy, dial);
    for (const [turns, long] of [
      [hour / 12, 2],
      [hour % 1, 3],
    ])
      for (let i = 0; i <= long; i++)
        dot(
          clock.x + Math.round(Math.sin(turns * 2 * Math.PI) * i),
          clock.y - Math.round(Math.cos(turns * 2 * Math.PI) * i),
          fixed.k,
        );

    // The crane turns slowly, so its arm seems to grow and shrink.
    const swing = Math.sin(seconds * 0.12);
    const arm = Math.round(swing * 40);
    for (let i = 0; i <= Math.abs(arm); i++) {
      const x = site.mast + 1 + i * Math.sign(arm);
      dot(x, site.jib, tone.steel);
      dot(x, site.jib + 2, tone.steel);
      if (i % 3 === 0) dot(x, site.jib + 1, tone.steel);
      if (i < Math.abs(arm) * 0.3)
        for (let dy = 0; dy < 3; dy++)
          dot(site.mast + 1 - i * Math.sign(arm), site.jib + dy, tone.steel);
    }
    const hook = site.mast + 1 + Math.round(arm * 0.8);
    const drop = 14 + Math.round(Math.sin(seconds * 0.25) * 8);
    for (let dy = 3; dy < drop; dy++) dot(hook, site.jib + dy, tone.steel);
    for (let dx = -3; dx <= 3; dx++)
      dot(hook + dx, site.jib + drop, tone.brick);
    glow(site.mast + 1, site.jib - 2, [3, 3], red, 0.2 + dark * 0.7);
    const crew = working(hour);
    for (let i = 0; i < 4; i++) {
      const x =
        site.x + 3 + i * 6 + (Math.sin(seconds * 0.5 + i) > 0.3 ? 1 : 0);
      const y = site.top - 1 + (i % 2) * 8;
      dot(x, y - 4, fixed.y, crew);
      dot(x, y - 3, fixed.d, crew);
      for (let dy = 0; dy < 3; dy++)
        dot(x, y - dy, shaded(rgb('#f58a2d')), crew);
      // Now and then a welder strikes an arc.
      if (
        i === 1 &&
        Math.sin(seconds * 0.9) > 0.5 &&
        chance(Math.floor(seconds * 10)) > 0.4
      )
        glow(x + 2, y - 1, [4, 4], cool, crew);
    }

    // An elevated train passes in one direction, then the other.
    const run = wrap(seconds + 4, 34);
    const back = run >= 17;
    const trainX = Math.round(
      back ? width + 20 - (run - 17) * 45 : run * 45 - 130,
    );
    for (let dx = 0; dx < 106; dx++) {
      const joint = dx % 36 > 33;
      for (let dy = 0; dy < 10; dy++) {
        if (joint && (dy < 3 || dy > 7)) continue;
        if (dy === 0 && (dx < 1 || dx > 104)) continue;
        const pane = dy > 2 && dy < 6 && (dx % 36) % 6 > 1 && !joint;
        dot(
          trainX + dx,
          rail - 10 + dy,
          joint
            ? tone.steel
            : pane
              ? blend(shaded(fixed.g), amber, dark)
              : shaded(dy === 7 ? fixed.y : dy === 6 ? paints[1][0] : fixed.w),
        );
      }
    }
    land(ground);

    // Philippine flag, blue side up
    const { x: poleX, top } = flagpole;
    for (let dx = 1; dx <= 15; dx++) {
      const wave = Math.round(Math.sin(seconds * 4 - dx * 0.55) * (dx / 14));
      for (let dy = 0; dy < 8; dy++) {
        const hoist = dx <= 7 - Math.abs(dy - 3.5) * 1.7;
        const sun = hoist && dx < 4 && dx > 1 && (dy === 3 || dy === 4);
        const color = sun
          ? fixed.y
          : hoist
            ? fixed.w
            : dy < 4
              ? flagBlue
              : flagRed;
        dot(
          poleX + dx,
          top + dy + wave,
          blend(shaded(color), color, dark * 0.4),
        );
      }
    }

    function drive(lane: Lane, mover: Mover) {
      const x = screenX(lane, mover);
      const kind = mover.kind as Vehicle;
      const art = vehicles[kind];
      const [body, trim] =
        paints[Math.floor(chance(mover.seed) * paints.length)];
      const flip = lane.direction < 0;
      const y = lane.y - art.length + 1;
      // Buses and jeepneys keep their cabin lights on.
      const cabin = kind === 'bus' || kind === 'jeepney' ? 0.8 : 0.15;
      sprite(
        art,
        x,
        y,
        (mark) => {
          if (mark === 'h') return blend(shaded(fixed.h), beam, dark);
          if (mark === 'l') return blend(shaded(fixed.l), fixed.l, dark);
          if (mark === 't')
            return mover.braking
              ? red
              : blend(shaded(fixed.t), red, dark * 0.6);
          if (mark === 'g') return blend(shaded(fixed.g), amber, dark * cabin);
          return shaded(
            mark === 'b' ? body : mark === 'd' ? trim : fixed[mark],
          );
        },
        { flip },
      );
      if (dark <= 0) return;
      const lampY = y + art.findIndex((row) => row.includes('h'));
      const tailY = y + art.findIndex((row) => row.includes('t'));
      const front = flip ? x - 1 : x + mover.long;
      for (let reach = 0; reach < 18; reach++)
        for (let dy = -(reach >> 3); dy <= 2 + (reach >> 2); dy++)
          if (grain(front + reach, lampY + dy) < 1 - reach / 18)
            dot(
              front + reach * lane.direction,
              lampY + dy,
              beam,
              dark * 0.5 * (1 - reach / 20),
            );
      const rear = flip ? x + mover.long : x - 1;
      glow(rear, tailY, [5, 4], red, (mover.braking ? 0.8 : 0.35) * dark);
    }

    /** Draws someone standing with their feet on the given row. */
    function person(
      role: Role,
      seed: number,
      x: number,
      feet: number,
      {
        pose = 'walk',
        frame = 1,
        flip = false,
        alpha = 1,
      }: { pose?: Pose; frame?: 0 | 1; flip?: boolean; alpha?: number } = {},
    ) {
      const art = poses[pose][frame];
      const y = feet - art.length + 1;
      const { marks, details } = dressed(role, seed);
      // Park lamps keep people easy to see after dark.
      const seen = (color: Rgb) => blend(shaded(color), color, dark * 0.45);
      sprite(art, x, y, (mark) => seen(marks[mark]), { flip, alpha });
      for (const [left, top, wide, tall, color] of details) {
        const ink = seen(color);
        for (let dy = 0; dy < tall; dy++)
          for (let dx = 0; dx < wide; dx++)
            dot(
              x + (flip ? 6 - left - dx : left + dx),
              y + top + dy,
              ink,
              alpha,
            );
      }
      return y;
    }
    const twoStep = (rate: number, seed: number) =>
      (Math.floor(seconds * rate + seed) % 2) as 0 | 1;

    // Street lamps wash the avenue, then the traffic drives through it.
    for (let x = 28; x < width; x += 68)
      glow(x, 199, [40, 16], amber, dark * 0.34);
    const [farOut, farIn, nearIn, nearOut] = life.lanes;
    for (const lane of [farOut, farIn])
      for (const mover of lane.movers) drive(lane, mover);

    // Traffic enforcers stand on the center line and wave the lanes through.
    const rush = Math.min(1, Math.max(0, (traffic(hour) - 0.4) * 4));
    for (const [i, x] of [206, 318].entries()) {
      const y = person('enforcer', i + 3, x, 202, { alpha: rush });
      const up = Math.sin(seconds * 3.2 + i * 2) > 0;
      const glove = blend(shaded(fixed.w), fixed.w, 0.6);
      for (let reach = 0; reach < 5; reach++)
        dot(
          x + 5 + (up ? reach >> 1 : reach),
          y + (up ? 3 - reach : 4),
          reach > 3 ? glove : shaded(rgb('#7fb2e8')),
          rush,
        );
      if (dark > 0.2) glow(x + 7, y + (up ? -1 : 4), [4, 4], red, dark * rush);
    }
    for (const lane of [nearIn, nearOut])
      for (const mover of lane.movers) drive(lane, mover);

    // Commuters queue at the shelter. The line grows at rush hour.
    const queue = 2 + Math.round(traffic(hour) * 6);
    const line: Role[] = [
      'office',
      'student',
      'casual',
      'office',
      'nurse',
      'student',
      'office',
      'casual',
    ];
    for (let dx = 0; dx < 44; dx++) {
      for (let dy = 0; dy < 3; dy++)
        dot(
          shelter.x + dx,
          shelter.y - 3 + dy,
          dy === 2 ? shaded(fixed.y) : shaded(paints[1][0]),
        );
      for (let dy = 0; dy < 16; dy++)
        if (dx === 2 || dx === 41)
          dot(shelter.x + dx, shelter.y + dy, tone.steel);
        else if (dx > 2 && dx < 41 && dy < 11)
          dot(shelter.x + dx, shelter.y + dy, tone.cloudShade, 0.25);
    }
    glow(shelter.x + 22, shelter.y + 4, [24, 13], beam, dark * 0.45);
    for (let i = 0; i < queue; i++)
      person(line[i], i + 71, shelter.x + 34 - i * 6, 222 + (i % 2), {
        frame: 1,
      });

    // A road crew repairs the pavement by day.
    const digging = crew;
    if (digging > 0) {
      for (const x of [212, 252])
        sprite(
          barricade,
          x,
          220,
          (mark) => shaded(mark === 'r' ? rgb('#f58a2d') : fixed[mark]),
          { alpha: digging },
        );
      for (const [i, x] of [230, 243].entries()) {
        const down = Math.sin(seconds * 2.6 + i * 1.7) > 0;
        const y = person('builder', i + 9, x, 226, {
          alpha: digging,
          flip: i > 0,
          frame: 1,
        });
        const side = i ? -1 : 1;
        for (let reach = 0; reach < 7; reach++)
          dot(
            x + 3 + side * (2 + reach),
            y + (down ? 5 + reach : 8 - (reach >> 1)),
            reach > 4 ? shaded(fixed.m) : shaded(fixed.d),
            digging,
          );
      }
    }

    for (const x of lamps) {
      glow(x, 232, [32, 10], amber, dark * 0.5);
      for (let y = 204; y < 230; y++) dot(x, y, tone.steel);
      for (let dx = -1; dx <= 1; dx++) {
        dot(x + dx, 202, blend(tone.plaster, beam, dark));
        dot(x + dx, 203, blend(tone.plaster, beam, dark));
      }
      glow(x, 203, [10, 10], beam, dark * 0.8);
    }

    for (const lane of life.lanes)
      if (lane.use !== 'drive')
        for (const mover of lane.movers) {
          const x = screenX(lane, mover);
          if (x < -20 || x > width + 20) continue;
          const jog = lane.use === 'jog';
          const frame = twoStep(jog ? 6 : 3, mover.seed);
          person(
            mover.kind as Role,
            mover.seed,
            x,
            jog ? pathAt(x) + lane.y - frame : lane.y,
            { pose: jog ? 'jog' : 'walk', frame, flip: lane.direction < 0 },
          );
        }

    // A street sweeper keeps the path clean.
    const sweeping = sweepers(hour);
    if (sweeping > 0) {
      const sweeperX = Math.round(176 + Math.sin(seconds * 0.08) * 34);
      const y = person('sweeper', 5, sweeperX, 243, {
        alpha: sweeping,
        frame: twoStep(1, 0),
      });
      const brush = Math.round(Math.sin(seconds * 3) * 2);
      for (let reach = 0; reach < 8; reach++)
        dot(
          sweeperX + 5 + Math.round((reach * (5 + brush)) / 8),
          y + 4 + reach,
          reach > 5 ? shaded(fixed.y) : shaded(fixed.d),
          sweeping,
        );
    }

    // Picnics
    const families = picnics(hour);
    groups.forEach(({ x, y, order }, i) => {
      const alpha = Math.min(1, Math.max(0, (families - order) * 3));
      if (!alpha) return;
      const lift = (guest: number) =>
        Math.sin(seconds * 0.9 + guest * 2.3 + i) > 0.45 ? 1 : 0;
      for (const [guest, dx] of [9, 20].entries())
        person('casual', i * 9 + guest + 23, x + dx, y + 2, {
          pose: 'sit',
          frame: lift(guest),
          flip: guest > 0,
          alpha,
        });
      sprite(
        picnic,
        x,
        y,
        (mark) =>
          shaded(
            mark === 'd'
              ? rgb('#e9b25a')
              : mark === 'm'
                ? paints[1][0]
                : fixed[mark],
          ),
        { alpha },
      );
      for (const [guest, dx] of [-2, 29].entries())
        person(
          i === 1 ? 'student' : 'casual',
          i * 9 + guest + 27,
          x + dx,
          y + 7,
          {
            pose: 'sit',
            frame: lift(guest + 2),
            flip: guest > 0,
            alpha,
          },
        );
    });

    // Stalls keep their own hours along the lawn.
    const lawn = 239;
    let lights = 0;
    kitchens.forEach(({ kind, x, awning, front }, i) => {
      const open = stallHours[kind](hour);
      if (open <= 0) return;
      lights = Math.max(lights, open);
      const art = stalls[kind];
      const cloth = rgb(awning);
      const panel = rgb(front);
      glow(x + 13, lawn + 14, [38, 12], amber, open * dark * 0.6);
      person(i % 2 ? 'casual' : 'student', i + 40, x + 14, lawn + 12, {
        alpha: open,
      });
      sprite(
        art,
        x,
        lawn,
        (mark) => {
          if (mark === 'l') return blend(shaded(amber), beam, dark);
          if (mark === 'e' && kind === 'barbecue')
            return blend(red, fixed.l, 0.5 + 0.5 * Math.sin(seconds * 6 + x));
          const color =
            mark === 'r'
              ? cloth
              : mark === 'b'
                ? panel
                : mark === 'g'
                  ? paints[3][0]
                  : fixed[mark];
          return blend(shaded(color), color, dark * 0.65);
        },
        { alpha: open },
      );
      glow(x + 13, lawn + 5, [13, 8], beam, open * dark * 0.45);

      const crowd = Math.round(1 + open * 2 * Math.max(dark, 0.4));
      const buyers: Role[] = ['office', 'student', 'casual', 'office'];
      for (let guest = 0; guest < crowd; guest++) {
        const sway = Math.sin(seconds * 0.7 + guest * 3 + i) > 0.8 ? 1 : 0;
        person(
          buyers[(guest + i) % 4],
          i * 13 + guest + 60,
          x + [-7, 27, -14][guest] + sway,
          lawn + 16 + (guest % 2),
          { alpha: open, flip: guest === 1 },
        );
      }
      // Smoke from the grill, and a little steam from the coffee
      const puffs = { barbecue: 9, coffee: 3, juice: 0, streetFood: 4 }[kind];
      for (let puff = 0; puff < puffs; puff++) {
        const age = wrap(seconds * 0.35 + puff / puffs, 1);
        const size = 1 + age * (kind === 'barbecue' ? 4 : 1);
        for (let dy = 0; dy < size; dy++)
          for (let dx = 0; dx < size; dx++)
            dot(
              Math.round(x + 8 + Math.sin(age * 5 + puff) * 2 + age * 6) + dx,
              Math.round(lawn + 6 - age * 30) + dy,
              tone.cloud,
              (1 - age) * 0.4 * open,
            );
      }
    });

    // Ice cream by day, from a cart at the end of the lawn
    const scoops = stallHours.juice(hour) * (1 - dark);
    if (scoops > 0) {
      sprite(
        iceCream,
        392,
        252,
        (mark) => shaded(mark === 'b' ? paints[1][0] : fixed[mark]),
        { alpha: scoops },
      );
      person('casual', 91, 384, 261, { alpha: scoops });
    }

    // The guard patrols the lawn all day and night.
    const beat = wrap(seconds * 7, 480);
    person(
      'guard',
      2,
      Math.round(134 + (beat < 240 ? beat : 480 - beat)),
      268,
      {
        frame: twoStep(3, 0),
        flip: beat >= 240,
      },
    );

    // Strings of bulbs hang between the lamps while the stalls are open.
    const bulbs = lights * dark;
    if (bulbs > 0)
      for (let i = 1; i < lamps.length; i++)
        for (let dx = 0; dx <= 68; dx++) {
          const x = lamps[i - 1] + dx;
          const y = 204 + Math.round(Math.sin((dx / 68) * Math.PI) * 8);
          dot(x, y, tone.steel, bulbs * 0.6);
          if (dx % 6 !== 3) continue;
          const bulb = neon[(dx + i) % neon.length];
          dot(x, y + 1, blend(bulb, beam, 0.35), bulbs);
          glow(x, y + 1, [3, 3], bulb, bulbs * 0.5);
        }
    land(trees);
  }

  return { paint, step: life.step, settle: life.settle };
}
