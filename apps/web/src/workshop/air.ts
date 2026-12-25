import { colorsAt, darkness } from '../desktop/wallpaper/palette.ts';

/** The hour from 0 to 24 and the rain from 0 to 1 */
export interface Air {
  hour: number;
  rain: number;
}
export const airAt = ({ hour: asked, rain }: Air) => {
  // Midnight ends one day and starts the next.
  const hour = asked % 24;
  return {
    hour,
    rain,
    dark: Math.max(darkness(hour), rain * 0.3),
    colors: colorsAt(hour, rain),
  };
};
