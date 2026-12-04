import type { Bounds } from '@portfolio/runtime';

const recordPrefix = 'portfolio.';
const memory = new Map<string, unknown>();
const listeners = new Set<() => void>();
let warning = false;

function warn() {
  if (warning) return;
  warning = true;
  queueMicrotask(() => listeners.forEach((listener) => listener()));
}

export function subscribeToStorage(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function hasStorageWarning() {
  return warning;
}

function readRecord<T>(key: string, valid: (value: unknown) => value is T) {
  if (memory.has(key)) {
    const value = memory.get(key);
    return valid(value) ? value : undefined;
  }
  try {
    const raw = localStorage.getItem(recordPrefix + key);
    if (raw === null) return;
    const value: unknown = JSON.parse(raw);
    if (valid(value)) return value;
    warn();
  } catch {
    warn();
  }
}

function writeRecord<T>(key: string, value: T) {
  memory.set(key, value);
  try {
    localStorage.setItem(recordPrefix + key, JSON.stringify(value));
  } catch {
    warn();
  }
}

export interface Preferences {
  theme: 'light' | 'dark';
  reduceMotion: boolean;
}

const defaults: Preferences = { theme: 'light', reduceMotion: false };

function isPreferences(value: unknown): value is Preferences {
  if (!value || typeof value !== 'object') return false;
  const { theme, reduceMotion } = value as Partial<Preferences>;
  return (
    (theme === 'light' || theme === 'dark') && typeof reduceMotion === 'boolean'
  );
}

export function readPreferences() {
  return readRecord('preferences.v1', isPreferences) ?? defaults;
}

export function writePreferences(preferences: Preferences) {
  writeRecord('preferences.v1', preferences);
}

export const historyLimit = 100;
export const desktopHistory = {
  read() {
    return (
      readRecord(
        'terminal.history.v1',
        (value): value is string[] =>
          Array.isArray(value) &&
          value.length <= historyLimit &&
          value.every(
            (command) => typeof command === 'string' && command.length <= 160,
          ),
      ) ?? []
    );
  },
  write(history: string[]) {
    writeRecord('terminal.history.v1', history);
  },
  limit: historyLimit,
};

function isBounds(value: unknown): value is Bounds {
  if (!value || typeof value !== 'object') return false;
  const bounds = value as Bounds;
  return (
    [bounds.x, bounds.y, bounds.width, bounds.height].every(Number.isFinite) &&
    bounds.width > 0 &&
    bounds.height > 0
  );
}

// Keep the version and payload used by the original window runtime.
export function readGeometry(id: string) {
  return readRecord('geometry.v1.' + id, isBounds);
}

export function writeGeometry(id: string, { x, y, width, height }: Bounds) {
  writeRecord('geometry.v1.' + id, { x, y, width, height });
}
