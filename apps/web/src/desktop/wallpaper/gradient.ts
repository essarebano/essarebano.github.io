import { blend, rgb, skiesAt, type Rgb, type SkyName } from './palette.ts';

/** Aqua Splash, PANTONE 14-4812, is Pantone’s Color of the Year 2027. */
export const aquaSplash = '#85ced1';

/** Top, middle and bottom. Each one keeps some of the same blue-green. */
const colors: Record<SkyName, Rgb[]> = {
  evening: ['#15303f', '#24505f', '#4b8088'].map(rgb),
  sunrise: ['#a3d5d9', '#f0d5d9', '#ffe5c8'].map(rgb),
  morning: [aquaSplash, '#bde5e5', '#f0f8ef'].map(rgb),
  afternoon: [aquaSplash, '#c8e6dc', '#fcedcf'].map(rgb),
  sunset: ['#86b3cd', '#d8bcd8', '#ffcfb6'].map(rgb),
};

/** The pastel sky at an hour from 0 to 24, from top to bottom */
export function gradientAt(hour: number): Rgb[] {
  const { from, to, amount } = skiesAt(hour);
  return colors[from].map((color, i) => blend(color, colors[to][i], amount));
}

export const paintOf = (stops: Rgb[]) =>
  `linear-gradient(165deg, ${stops
    .map((color) => `rgb(${color.map(Math.round).join(' ')})`)
    .join(', ')})`;
