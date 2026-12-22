import { useId, useRef, useState } from 'react';
import { Button, FieldRow } from '@portfolio/ui';
import type { Preferences } from './storage';

export const themes = [
  ['auto', 'Auto'],
  ['light', 'Light'],
  ['dark', 'Dark'],
] as const;
export const layouts = [
  ['floating', 'Floating'],
  ['tiled', 'Tiled'],
] as const;

function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <FieldRow label={label}>
      <select
        value={value}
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
  preferences,
  change,
  reset,
  resetting,
  unsaved,
}: {
  preferences: Preferences;
  change: (preferences: Preferences) => void;
  reset: () => Promise<string>;
  resetting: boolean;
  /** Whether Text editor holds changes that a reset would lose. */
  unsaved: () => boolean;
}) {
  const [status, setStatus] = useState('');
  const [losesText, setLosesText] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  return (
    <div className="desk-settings">
      <section aria-labelledby={id + 'appearance'}>
        <h2 id={id + 'appearance'}>Appearance</h2>
        <Choice
          label="Theme"
          options={themes}
          value={preferences.theme}
          onChange={(theme) => change({ ...preferences, theme })}
        />
        <p>Auto is light by day and dark from 5 PM to 5 AM.</p>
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
        <p>Your device’s motion setting also applies.</p>
      </section>
      <section aria-labelledby={id + 'windows'}>
        <h2 id={id + 'windows'}>Windows</h2>
        <Choice
          label="Desktop window layout"
          options={layouts}
          value={preferences.layout}
          onChange={(layout) => change({ ...preferences, layout })}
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
            <li>Theme, motion and window layout</li>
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
