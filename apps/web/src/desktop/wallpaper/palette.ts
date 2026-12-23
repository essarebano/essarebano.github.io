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
export function hourAt(progress: number) {
  const { from, to } = parts[Math.floor(progress) % parts.length];
  return mix(from, to, progress % 1) % 24;
}

// Sky and skyline change hue through the day.
const skies = {
  evening: {
    skyTop: '#0d1233',
    skyMiddle: '#232354',
    skyLow: '#5a3f74',
    cloud: '#4a3f70',
    cloudShade: '#322c59',
    farCity: '#353360',
    farGlass: '#2c2b54',
    towerSun: '#2b2d56',
    towerShade: '#1f2146',
    glass: '#181a3a',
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
    towerSun: '#b58ba4',
    towerShade: '#7d6c98',
    glass: '#665b8a',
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
    towerSun: '#9cc4d6',
    towerShade: '#6f9fba',
    glass: '#5589a8',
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
    towerSun: '#b9bfb8',
    towerShade: '#7d95a4',
    glass: '#60809a',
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
    towerSun: '#a35d80',
    towerShade: '#64477a',
    glass: '#4d3a6d',
    sun: '#ff9147',
    light: '#dc9a92',
  },
};
type Sky = (typeof skies)['morning'];

// The street and the park keep their own colors under the light of the hour.
const ground = {
  plaster: '#e6d3b3',
  plasterShade: '#b99f86',
  brick: '#c98567',
  brickShade: '#93604f',
  concrete: '#cfc9bd',
  concreteShade: '#8f8d8b',
  road: '#5d6370',
  roadLine: '#e9dfb4',
  grass: '#8cc06a',
  grassShade: '#74ab5c',
  path: '#e3cb9d',
  leafSun: '#7cb657',
  leaf: '#4d8f4c',
  leafShade: '#2f6a45',
  trunk: '#6d4a39',
  steel: '#4a4f5c',
};
export type Tone = keyof Sky | keyof typeof ground;
export type Colors = Record<Tone, Rgb>;
export const tones = [
  ...Object.keys(skies.morning),
  ...Object.keys(ground),
] as Tone[];

const lit = ([r, g, b]: Rgb, light: Rgb): Rgb => [
  (r * light[0]) / 255,
  (g * light[1]) / 255,
  (b * light[2]) / 255,
];
const inks = Object.entries(ground).map(
  ([tone, hex]) => [tone, rgb(hex)] as const,
);
const times = (
  [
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
  ] as const
).map(([hour, name]) => ({
  hour,
  sky: Object.entries(skies[name]).map(
    ([tone, hex]) => [tone, rgb(hex)] as const,
  ),
}));

/** Every color of the scene at an hour from 0 to 24. */
export function colorsAt(hour: number): Colors {
  const next = times.findIndex((time) => time.hour > hour);
  const from = times[next - 1];
  const to = times[next];
  const amount = (hour - from.hour) / (to.hour - from.hour);
  const sky = from.sky.map(
    ([tone, color], i) => [tone, blend(color, to.sky[i][1], amount)] as const,
  );
  const light = sky.find(([tone]) => tone === 'light')![1];
  return Object.fromEntries([
    ...sky,
    ...inks.map(([tone, color]) => [tone, lit(color, light)] as const),
  ]) as Colors;
}
export { lit };

/** 0 in daylight and 1 at night, for stars and lamps. */
export const darkness = curve([
  [5, 1],
  [6, 0],
  [17.6, 0],
  [18.9, 1],
]);
