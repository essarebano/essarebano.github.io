import { useState } from 'react';
import { Button, FieldRow } from '@portfolio/ui';
import type { Preferences, WallpaperView } from './storage';
import {
  choices,
  defaultOptions,
  optionKeys,
  type WallpaperOptions,
} from './wallpaper/options';

/** The label of each wallpaper setting, and of its choices in order */
const texts: Record<keyof WallpaperOptions, [string, ...string[]]> = {
  time: [
    'Time of day',
    'Day and night cycle',
    'My local time',
    'Sunrise',
    'Morning',
    'Afternoon',
    'Sunset',
    'Evening',
  ],
  minutes: [
    'Length of a day',
    '5 minutes',
    '10 minutes',
    '20 minutes',
    '1 hour',
  ],
  weather: ['Weather', 'Changing', 'Clear', 'Rain', 'Rain and flood'],
  event: [
    'Event',
    'Random',
    'None',
    'Concert',
    'Marathon',
    'Fiesta',
    'Car-Free Sunday',
    'Roadworks',
  ],
  streets: ['Streets', 'Busy', 'Calm'],
  christmas: ['Christmas decorations', 'In season', 'Always', 'Never'],
};

export function Settings({
  systemReduced,
  preferences,
  change,
  wallpaper,
  changeWallpaper,
  options,
  changeOptions,
  reset,
  resetting,
}: {
  systemReduced: boolean;
  preferences: Preferences;
  change: (preferences: Preferences) => void;
  wallpaper: WallpaperView;
  changeWallpaper: (view: WallpaperView) => void;
  options: WallpaperOptions;
  changeOptions: (options: WallpaperOptions) => void;
  reset: () => Promise<string>;
  resetting: boolean;
}) {
  const [status, setStatus] = useState('');
  const plain = wallpaper === 'gradient';
  return (
    <div className="desk-settings">
      <FieldRow label="Theme">
        <select
          value={preferences.theme}
          onChange={(event) =>
            change({
              ...preferences,
              theme: event.currentTarget.value === 'dark' ? 'dark' : 'light',
            })
          }
        >
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </FieldRow>
      <FieldRow label="Desktop window layout">
        <select
          value={preferences.layout}
          onChange={(event) =>
            change({
              ...preferences,
              layout:
                event.currentTarget.value === 'tiled' ? 'tiled' : 'floating',
            })
          }
        >
          <option value="floating">Floating</option>
          <option value="tiled">Tiled</option>
        </select>
      </FieldRow>
      <FieldRow label="Motion">
        <select
          value={
            preferences.reduceMotion
              ? 'reduce'
              : preferences.animate
                ? 'animate'
                : 'system'
          }
          aria-describedby={systemReduced ? 'motion-note' : undefined}
          onChange={(event) => {
            const choice = event.currentTarget.value;
            change({
              ...preferences,
              reduceMotion: choice === 'reduce',
              animate: choice === 'animate',
            });
          }}
        >
          <option value="system">Same as this device</option>
          <option value="reduce">Reduce motion</option>
          <option value="animate">Always animate</option>
        </select>
      </FieldRow>
      {systemReduced && (
        <p id="motion-note">
          This device asks for reduced motion.{' '}
          {preferences.animate
            ? 'You chose to animate the desktop anyway.'
            : 'The wallpaper, its events and windows stay still unless you choose Always animate.'}
        </p>
      )}
      <p>
        This browser remembers your settings. Window layout applies on larger
        screens. Small screens show one app at a time.
      </p>
      <fieldset>
        <legend>Wallpaper</legend>
        <FieldRow label="Style">
          <select
            value={wallpaper}
            onChange={(event) =>
              changeWallpaper(event.currentTarget.value as WallpaperView)
            }
          >
            <option value="3d">3D pixel art</option>
            <option value="2d">2D pixel art</option>
            <option value="gradient">Pastel gradient</option>
          </select>
        </FieldRow>
        {optionKeys.map((key) => {
          // A gradient has hours, but no streets or weather.
          if (plain && key !== 'time' && key !== 'minutes') return;
          const [label, ...names] = texts[key];
          return (
            <FieldRow key={key} label={label}>
              <select
                value={options[key]}
                // Only the cycle has a length.
                disabled={key === 'minutes' && options.time !== 'cycle'}
                onChange={(event) =>
                  changeOptions({
                    ...options,
                    [key]: event.currentTarget.value,
                  })
                }
              >
                {choices[key].map((value, i) => (
                  <option key={value} value={value}>
                    {names[i]}
                  </option>
                ))}
              </select>
            </FieldRow>
          );
        })}
        <p>
          {plain
            ? 'The gradient starts from Aqua Splash, Pantone’s Color of the Year 2027. In the cycle, the theme picks morning or evening.'
            : 'In the cycle, a chosen event starts right away and the theme picks morning or evening. Some events need their own hour: concerts and marathons fill the evening, a fiesta the afternoon and Car-Free Sunday the morning.'}{' '}
          Reduce motion shows one still picture.
        </p>
        <Button
          onClick={() => {
            changeWallpaper('3d');
            changeOptions(defaultOptions);
          }}
        >
          Restore wallpaper defaults
        </Button>
      </fieldset>
      <Button
        tone="danger"
        aria-disabled={resetting}
        onClick={async () => setStatus(await reset())}
      >
        Reset guest files
      </Button>
      <p role="status">{resetting ? 'Clearing guest files…' : status}</p>
    </div>
  );
}
