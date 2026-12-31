export type Rgb = readonly [red: number, green: number, blue: number];

export const mix = (from: number, to: number, amount: number) =>
  from + (to - from) * amount;
export const blend = (from: Rgb, to: Rgb, amount: number): Rgb => [
  mix(from[0], to[0], amount),
  mix(from[1], to[1], amount),
  mix(from[2], to[2], amount),
];
export const rgb = (hex: string): Rgb => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

/** Reads a value between the nearest two points of an hourly chart. */
export function curve(points: readonly (readonly [number, number])[]) {
  return (hour: number) => {
    const next = points.findIndex(([at]) => at > hour);
    if (next < 0) return points[points.length - 1][1];
    if (next === 0) return points[0][1];
    const [from, low] = points[next - 1];
    const [to, high] = points[next];
    return mix(low, high, (hour - from) / (to - from));
  };
}

/** The five parts of the day. Each one stays on screen equally long. */
export const parts = [
  { name: 'sunrise', from: 5, to: 7 },
  { name: 'morning', from: 7, to: 12 },
  { name: 'afternoon', from: 12, to: 16.5 },
  { name: 'sunset', from: 16.5, to: 18.75 },
  { name: 'evening', from: 18.75, to: 29 },
] as const;

/** Turns progress through the parts, from 0 to 5, into an hour of the day. */
/**
 * Where each theme starts, and where it stays under Reduce motion, counted in
 * parts of the day from sunrise. Light is mid-morning and dark is early evening.
 */
export const starts = { light: 1.4, dark: 4.15 };
/** Where the day starts for a visitor who arrives in each period of the office */
export const arrivals = {
  morning: starts.light,
  day: 2.72,
  sunset: 3.62,
  night: starts.dark,
};

export function hourAt(progress: number) {
  const { from, to } = parts[Math.floor(progress) % parts.length];
  return mix(from, to, progress % 1) % 24;
}

// The sky, the far skyline and the daylight change hue through the day.
const skies = {
  evening: {
    skyTop: '#0d1233',
    skyMiddle: '#232354',
    skyLow: '#5a3f74',
    cloud: '#4a3f70',
    cloudShade: '#322c59',
    farCity: '#353360',
    farGlass: '#2c2b54',
    sun: '#ff7e57',
    light: '#5a62a0',
  },
  sunrise: {
    skyTop: '#6077b4',
    skyMiddle: '#e0a0b0',
    skyLow: '#ffd9a0',
    cloud: '#ffe0cc',
    cloudShade: '#d29ab4',
    farCity: '#c49cb4',
    farGlass: '#b48dab',
    sun: '#ffc48a',
    light: '#e0b8b8',
  },
  morning: {
    skyTop: '#6fbde6',
    skyMiddle: '#aee0ee',
    skyLow: '#eaf4e4',
    cloud: '#ffffff',
    cloudShade: '#cfe6f0',
    farCity: '#b3d3de',
    farGlass: '#a2c6d5',
    sun: '#fff0b0',
    light: '#ffffff',
  },
  afternoon: {
    skyTop: '#5fa9d6',
    skyMiddle: '#b4d6d8',
    skyLow: '#f8e3b4',
    cloud: '#fffbea',
    cloudShade: '#e4d6c2',
    farCity: '#c3cbc4',
    farGlass: '#b1bdbb',
    sun: '#ffe07e',
    light: '#fff0d6',
  },
  sunset: {
    skyTop: '#3f4690',
    skyMiddle: '#d06a88',
    skyLow: '#ffa95e',
    cloud: '#ffb48c',
    cloudShade: '#a65a8e',
    farCity: '#bb6f86',
    farGlass: '#a8637f',
    sun: '#ff9147',
    light: '#dc9a92',
  },
};
type Sky = (typeof skies)['morning'];

export type Tone = keyof Sky;
export type Colors = Record<Tone, Rgb>;

const lit = ([r, g, b]: Rgb, light: Rgb): Rgb => [
  (r * light[0]) / 255,
  (g * light[1]) / 255,
  (b * light[2]) / 255,
];
// The gradient wallpaper follows the same timetable.
const times = [
  [0, 'evening'],
  [4.8, 'evening'],
  [6, 'sunrise'],
  [8, 'morning'],
  [11, 'morning'],
  [14, 'afternoon'],
  [15.8, 'afternoon'],
  [17.4, 'sunset'],
  [18, 'sunset'],
  [19.3, 'evening'],
  [24, 'evening'],
] as const;
export type SkyName = (typeof times)[number][1];

/** The skies on either side of an hour from 0 to 24, and how far between them. */
export function skiesAt(hour: number) {
  const next = times.findIndex(([at]) => at > hour);
  const [start, from] = times[next - 1];
  const [end, to] = times[next];
  return { from, to, amount: (hour - start) / (end - start) };
}

const tonesOf = (name: SkyName) =>
  Object.entries(skies[name]).map(([tone, hex]) => [tone, rgb(hex)] as const);
const clearSkies = {
  evening: tonesOf('evening'),
  sunrise: tonesOf('sunrise'),
  morning: tonesOf('morning'),
  afternoon: tonesOf('afternoon'),
  sunset: tonesOf('sunset'),
};

// Clouds gray everything out, whatever the hour.
const storm: Partial<Record<Tone, Rgb>> = {
  skyTop: rgb('#66727f'),
  skyMiddle: rgb('#87929b'),
  skyLow: rgb('#a5adb0'),
  cloud: rgb('#7c8690'),
  cloudShade: rgb('#5d6771'),
  light: rgb('#aab4bf'),
};
const grayest = rgb('#8a959f');

/** The colors of the sky and its light at an hour from 0 to 24, in dry or wet weather. */
export function colorsAt(hour: number, rain = 0): Colors {
  const { from, to, amount } = skiesAt(hour);
  const clear = clearSkies[from].map(
    ([tone, color], i) =>
      [tone, blend(color, clearSkies[to][i][1], amount)] as const,
  );
  const sun = clear.find(([tone]) => tone === 'light')![1];
  const sky = clear.map(
    ([tone, color]) =>
      [
        tone,
        rain
          ? blend(
              color,
              lit(storm[tone as Tone] ?? blend(color, grayest, 0.6), sun),
              rain * 0.8,
            )
          : color,
      ] as const,
  );
  return Object.fromEntries(sky) as Colors;
}

/** 0 in daylight and 1 at night, for stars and lamps. */
export const darkness = curve([
  [5, 1],
  [6, 0],
  [17.6, 0],
  [18.9, 1],
]);

/** The share of windows with a light on */
export const awake = curve([
  [0, 0.34],
  [3, 0.16],
  [5, 0.22],
  [6.3, 0],
  [17, 0],
  [19, 0.56],
  [22, 0.56],
  [24, 0.34],
]);

/** The path of the sun or moon. Both are outside 0 to 1 while they are down. */
export const sunPath = (hour: number) => (hour - 5.4) / (18.4 - 5.4);
export const moonPath = (hour: number) =>
  ((hour < 12 ? hour + 24 : hour) - 18.6) / (29.2 - 18.6);
