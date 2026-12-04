import type { Preferences } from './storage';

export function Settings({
  preferences,
  change,
}: {
  preferences: Preferences;
  change: (preferences: Preferences) => void;
}) {
  return (
    <div className="desk-settings">
      <div className="setting-row">
        <label htmlFor="desktop-theme">Theme</label>
        <select
          id="desktop-theme"
          value={preferences.theme}
          onChange={(event) => {
            const theme =
              event.currentTarget.value === 'dark' ? 'dark' : 'light';
            change({ ...preferences, theme });
          }}
        >
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </div>
      <label className="setting-row">
        <span>Reduce motion</span>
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
      </label>
      <p>
        Changes apply to this browser. System motion preferences also apply.
      </p>
    </div>
  );
}
