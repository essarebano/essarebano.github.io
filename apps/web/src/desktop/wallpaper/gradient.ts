import { blend, rgb, type Rgb } from './palette.ts';

/** Aqua Splash, PANTONE 14-4812, is Pantone’s Color of the Year 2027. */
export const aquaSplash = '#85ced1';

/** Top, middle and bottom. Each one keeps some of the same blue-green. */
const colors = {
  evening: ['#15303f', '#24505f', '#4b8088'],
  sunrise: ['#a3d5d9', '#f0d5d9', '#ffe5c8'],
  morning: [aquaSplash, '#bde5e5', '#f0f8ef'],
  afternoon: [aquaSplash, '#c8e6dc', '#fcedcf'],
  sunset: ['#86b3cd', '#d8bcd8', '#ffcfb6'],
};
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
).map(([hour, name]) => ({ hour, stops: colors[name].map(rgb) }));

/** The pastel sky at an hour from 0 to 24, from top to bottom */
export function gradientAt(hour: number): Rgb[] {
  const next = times.findIndex((time) => time.hour > hour);
  const from = times[next - 1];
  const to = times[next];
  const amount = (hour - from.hour) / (to.hour - from.hour);
  return from.stops.map((color, i) => blend(color, to.stops[i], amount));
}

export const paintOf = (stops: Rgb[]) =>
  `linear-gradient(165deg, ${stops
    .map((color) => `rgb(${color.map(Math.round).join(' ')})`)
    .join(', ')})`;
