import type { Bounds } from '@portfolio/runtime';
import {
  defaultOptions,
  isWallpaperOptions,
  type WallpaperOptions,
} from './wallpaper/options';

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

interface LegacyPreferences {
  theme: 'light' | 'dark';
  reduceMotion: boolean;
}

export interface Preferences extends LegacyPreferences {
  layout: 'floating' | 'tiled';
  /** The visitor asked for motion here, although the system reduces it. */
  animate?: boolean;
}
const defaults: Preferences = {
  theme: 'light',
  reduceMotion: false,
  layout: 'floating',
};

function isLegacy(value: unknown): value is LegacyPreferences {
  if (!value || typeof value !== 'object') return false;
  const { theme, reduceMotion } = value as Partial<Preferences>;
  return (
    (theme === 'light' || theme === 'dark') && typeof reduceMotion === 'boolean'
  );
}

function isPreferences(value: unknown): value is Preferences {
  return (
    isLegacy(value) &&
    'layout' in value &&
    (value.layout === 'floating' || value.layout === 'tiled') &&
    (!('animate' in value) || typeof value.animate === 'boolean')
  );
}

export function readPreferences(): Preferences {
  const current = readRecord('preferences.v2', isPreferences);
  if (current) return current;
  const previous = readRecord('preferences.v1', isLegacy);
  return previous
    ? {
        theme: previous.theme,
        reduceMotion: previous.reduceMotion,
        layout: 'floating',
      }
    : defaults;
}

/** The system setting counts unless the visitor chose motion in Settings. */
export const reducesMotion = (
  { reduceMotion, animate }: Preferences,
  system: boolean,
) => reduceMotion || (system && !animate);

export function writePreferences(preferences: Preferences) {
  writeRecord('preferences.v2', preferences);
}

// The Office remembers its view and an explicit motion choice on this device.
// Without a choice, motion follows the system and desktop settings.
export type OfficeView = '2d' | '3d';
export const readOfficeView = () =>
  readRecord(
    'office.view.v1',
    (value): value is OfficeView => value === '2d' || value === '3d',
  ) ?? '3d';
export const writeOfficeView = (view: OfficeView) =>
  writeRecord('office.view.v1', view);
// The desktop shows Makati in 3D or 2D, or a plain gradient.
export type WallpaperView = '2d' | '3d' | 'gradient';
export const readWallpaperView = () =>
  readRecord(
    'wallpaper.view.v1',
    (value): value is WallpaperView =>
      value === '2d' || value === '3d' || value === 'gradient',
  ) ?? '3d';
export const writeWallpaperView = (view: WallpaperView) =>
  writeRecord('wallpaper.view.v1', view);
export const readWallpaperOptions = () =>
  readRecord('wallpaper.options.v1', isWallpaperOptions) ?? defaultOptions;
export const writeWallpaperOptions = (options: WallpaperOptions) =>
  writeRecord('wallpaper.options.v1', options);

export const readOfficeMotion = () =>
  readRecord(
    'office.motion.v1',
    (value): value is boolean => typeof value === 'boolean',
  );
export const writeOfficeMotion = (animate: boolean) =>
  writeRecord('office.motion.v1', animate);

// Undefined until the visitor uses the speaker button in the room.
export const readOfficeMuted = () =>
  readRecord(
    'office.muted.v1',
    (value): value is boolean => typeof value === 'boolean',
  );
export const writeOfficeMuted = (muted: boolean) =>
  writeRecord('office.muted.v1', muted);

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
