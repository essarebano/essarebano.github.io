import { useId, useRef, useState } from 'react';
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

export const themes = [
  ['auto', 'Auto'],
  ['light', 'Light'],
  ['dark', 'Dark'],
] as const;
export const layouts = [
  ['floating', 'Floating'],
  ['tiled', 'Tiled'],
] as const;

const styles = [
  ['3d', '3D pixel art'],
  ['2d', '2D pixel art'],
  ['gradient', 'Pastel gradient'],
] as const;

function Choice<T extends string>({
  label,
  options,
  value,
  disabled,
  onChange,
}: {
  label: string;
  options: readonly (readonly [T, string])[];
  value: T;
  disabled?: boolean;
  onChange: (value: T) => void;
}) {
  return (
    <FieldRow label={label}>
      <select
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.currentTarget.value as T)}
      >
        {options.map(([option, text]) => (
          <option key={option} value={option}>
            {text}
          </option>
        ))}
      </select>
    </FieldRow>
  );
}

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
  unsaved,
}: {
  /** Whether the device asks for reduced motion. A visitor can still choose to animate. */
  systemReduced: boolean;
  /** The theme, motion and window layout. */
  preferences: Preferences;
  /** Gets only what changed. */
  change: (change: Partial<Preferences>) => void;
  /** The style of the wallpaper. */
  wallpaper: WallpaperView;
  changeWallpaper: (view: WallpaperView) => void;
  /** The hour, weather and events of the wallpaper. */
  options: WallpaperOptions;
  /** Gets only what changed. */
  changeOptions: (change: Partial<WallpaperOptions>) => void;
  /** Clears what is saved, and returns the sentence to show after it. */
  reset: () => Promise<string>;
  /** Whether a reset is running, so that it cannot start twice. */
  resetting: boolean;
  /** Whether Text editor holds changes that a reset would lose. */
  unsaved: () => boolean;
}) {
  const [status, setStatus] = useState('');
  const [losesText, setLosesText] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const plain = wallpaper === 'gradient';
  return (
    <div className="desk-settings">
      <section aria-labelledby={id + 'appearance'}>
        <h2 id={id + 'appearance'}>Appearance</h2>
        <Choice
          label="Theme"
          options={themes}
          value={preferences.theme}
          onChange={(theme) => change({ theme })}
        />
        <p>Auto is light by day and dark from 5 PM to 5 AM.</p>
        <FieldRow label="Motion">
          <select
            value={
              preferences.reduceMotion
                ? 'reduce'
                : preferences.animate
                  ? 'animate'
                  : 'system'
            }
            aria-describedby={systemReduced ? id + 'motion' : undefined}
            onChange={(event) => {
              const choice = event.currentTarget.value;
              change({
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
          <p id={id + 'motion'}>
            This device asks for reduced motion.{' '}
            {preferences.animate
              ? 'You chose to animate the desktop anyway.'
              : 'The wallpaper, its events and windows stay still unless you choose Always animate.'}
          </p>
        )}
      </section>
      <section aria-labelledby={id + 'wallpaper'}>
        <h2 id={id + 'wallpaper'}>Wallpaper</h2>
        <Choice
          label="Style"
          options={styles}
          value={wallpaper}
          onChange={changeWallpaper}
        />
        {optionKeys.map((key) => {
          // A gradient has hours, but no streets or weather.
          if (plain && key !== 'time' && key !== 'minutes') return;
          const [label, ...names] = texts[key];
          return (
            <Choice
              key={key}
              label={label}
              options={choices[key].map((value, i) => [value, names[i]])}
              value={options[key]}
              // Only the cycle has a length.
              disabled={key === 'minutes' && options.time !== 'cycle'}
              onChange={(value) => changeOptions({ [key]: value })}
            />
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
      </section>
      <section aria-labelledby={id + 'windows'}>
        <h2 id={id + 'windows'}>Windows</h2>
        <Choice
          label="Desktop window layout"
          options={layouts}
          value={preferences.layout}
          onChange={(layout) => change({ layout })}
        />
        <p>Small screens always show one app at a time.</p>
      </section>
      <section aria-labelledby={id + 'data'}>
        <h2 id={id + 'data'}>Data</h2>
        <p>
          Settings, window positions, Terminal history and files stay in this
          browser.
        </p>
        <Button
          id="reset-desktop"
          tone="danger"
          aria-disabled={resetting}
          onClick={() => {
            if (resetting) return;
            setStatus('');
            setLosesText(unsaved());
            dialog.current?.showModal();
          }}
        >
          Reset this desktop…
        </Button>
        <p role="status">{resetting ? 'Resetting…' : status}</p>
      </section>
      <dialog
        ref={dialog}
        className="desk-dialog"
        aria-labelledby={id + 'title'}
        aria-describedby={id + 'cleared'}
      >
        <h2 id={id + 'title'}>Reset this desktop?</h2>
        <div id={id + 'cleared'}>
          <p>This closes every window and clears:</p>
          <ul>
            {losesText && (
              <li>
                <strong>Unsaved text in Text editor</strong>
              </li>
            )}
            <li>Theme, wallpaper, motion and window layout</li>
            <li>Window sizes and positions</li>
            <li>Terminal history, colors, sound and discoveries</li>
            <li>Files saved in this browser</li>
          </ul>
          <p>You can’t undo this. The office keeps its own choices.</p>
        </div>
        <footer>
          <Button onClick={() => dialog.current?.close()}>Cancel</Button>
          <Button
            tone="danger"
            onClick={async () => {
              dialog.current?.close();
              setStatus(await reset());
            }}
          >
            Reset
          </Button>
        </footer>
      </dialog>
    </div>
  );
}
