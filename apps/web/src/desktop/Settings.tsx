import { useState } from 'react';
import { Button, FieldRow } from '@portfolio/ui';
import type { Preferences, WallpaperView } from './storage';

export function Settings({
  preferences,
  change,
  wallpaper,
  changeWallpaper,
  reset,
  resetting,
}: {
  preferences: Preferences;
  change: (preferences: Preferences) => void;
  wallpaper: WallpaperView;
  changeWallpaper: (view: WallpaperView) => void;
  reset: () => Promise<string>;
  resetting: boolean;
}) {
  const [status, setStatus] = useState('');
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
      <FieldRow label="Wallpaper">
        <select
          value={wallpaper}
          onChange={(event) =>
            changeWallpaper(event.currentTarget.value === '2d' ? '2d' : '3d')
          }
        >
          <option value="3d">3D pixel art</option>
          <option value="2d">2D pixel art</option>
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
      <FieldRow label="Reduce motion">
        <input
          type="checkbox"
          checked={preferences.reduceMotion}
          onChange={(event) =>
            change({
              ...preferences,
              reduceMotion: event.currentTarget.checked,
            })
          }
        />
      </FieldRow>
      <p>
        This browser remembers your settings. Reduce motion also holds the
        wallpaper still. Window layout applies on larger screens. Small screens
        show one app at a time. System motion preferences also apply.
      </p>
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
