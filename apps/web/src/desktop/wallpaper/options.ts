/** What a visitor can choose in Settings, with the usual value first */
export const choices = {
  /** The whole day, the visitor's clock, or one part of the day that stays */
  time: [
    'cycle',
    'clock',
    'sunrise',
    'morning',
    'afternoon',
    'sunset',
    'evening',
  ],
  /** Minutes that a whole day takes */
  minutes: ['5', '10', '20', '60'],
  weather: ['auto', 'clear', 'rain', 'flood'],
  event: [
    'random',
    'none',
    'concert',
    'marathon',
    'fiesta',
    'carfree',
    'roadwork',
  ],
  streets: ['busy', 'calm'],
  christmas: ['season', 'on', 'off'],
} as const;

export type WallpaperOptions = {
  [Key in keyof typeof choices]: (typeof choices)[Key][number];
};
export const optionKeys = Object.keys(choices) as (keyof WallpaperOptions)[];

export const defaultOptions: WallpaperOptions = {
  time: 'cycle',
  minutes: '5',
  weather: 'auto',
  event: 'random',
  streets: 'busy',
  christmas: 'season',
};

export function isWallpaperOptions(value: unknown): value is WallpaperOptions {
  if (!value || typeof value !== 'object') return false;
  const chosen = value as Record<string, unknown>;
  return optionKeys.every((key) =>
    (choices[key] as readonly unknown[]).includes(chosen[key]),
  );
}

/** Whether one part of the day stays */
export const isHeld = ({ time }: WallpaperOptions) =>
  time !== 'cycle' && time !== 'clock';
