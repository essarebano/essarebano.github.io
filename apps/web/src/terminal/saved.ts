import { onReset } from '../desktop/storage.ts';
import { validProgress, type Progress } from './dialogue.ts';
import { isTheme, type Theme } from './themes.ts';

/**
 * One choice kept in this browser. While storage refuses it, the choice lasts
 * until the page closes, also after Terminal closes and opens again.
 */
function createSaved<T>(
  key: string,
  /** Reads the stored text, or gives the default when there is none. */
  parse: (text: string | null) => T,
  /** Gives the text to store, or null for a default that needs no record. */
  format: (value: T) => string | null,
) {
  let held: { value: T } | undefined;
  onReset(() => {
    held = undefined;
  });
  return {
    key,
    read(): T {
      if (held) return held.value;
      try {
        return parse(localStorage.getItem(key));
      } catch {
        return parse(null);
      }
    },
    /** Returns false when the choice lasts for this page only. */
    write(value: T) {
      try {
        const text = format(value);
        if (text === null) localStorage.removeItem(key);
        else localStorage.setItem(key, text);
        held = undefined;
        return true;
      } catch {
        held = { value };
        return false;
      }
    },
  };
}

// Remember only an explicit mute. Opening Hammy has sound by default.
export const savedMute = createSaved(
  'portfolio.terminal.voice.v1',
  (text) => text === 'off',
  (muted) => (muted ? 'off' : null),
);

export const savedProgress = createSaved<Progress | null>(
  'portfolio.terminal.discovery.v1',
  (text) => {
    if (!text) return null;
    const value: unknown = JSON.parse(text);
    return validProgress(value) ? value : null;
  },
  (value) => value && JSON.stringify(value),
);

export const savedTheme = createSaved<Theme>(
  'portfolio.terminal.theme.v1',
  (name) => (name && isTheme(name) ? name : 'dracula'),
  (theme) => (theme === 'dracula' ? null : theme),
);
