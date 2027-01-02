import type { Bounds } from '@portfolio/runtime';
import { isPeriod, type Period } from '../daytime.ts';
import {
  defaultOptions,
  isWallpaperOptions,
  type WallpaperOptions,
} from './wallpaper/options.ts';

const recordPrefix = 'portfolio.';
// Only what the browser refused to save. Everything else is read again each
// time, because another tab can change it.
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
  try {
    localStorage.setItem(recordPrefix + key, JSON.stringify(value));
    memory.delete(key);
  } catch {
    memory.set(key, value);
    warn();
  }
}

const forgetters = new Set<() => void>();
/** For modules that keep their own copy while storage is failing. */
export function onReset(forget: () => void) {
  forgetters.add(forget);
}

/**
 * Forgets every desktop and Terminal record. The office keeps its own choices,
 * which have their controls in the room. Returns false if storage refuses.
 */
export function clearDesktopRecords() {
  const office = 'office.';
  for (const key of memory.keys())
    if (!key.startsWith(office)) memory.delete(key);
  forgetters.forEach((forget) => forget());
  try {
    for (const key of Object.keys(localStorage))
      if (
        key.startsWith(recordPrefix) &&
        !key.startsWith(recordPrefix + office)
      )
        localStorage.removeItem(key);
  } catch {
    return false;
  }
  // A damaged record is gone too. The next failed write warns again.
  warning = false;
  listeners.forEach((listener) => listener());
  return true;
}

interface LegacyPreferences {
  theme: 'auto' | 'light' | 'dark';
  reduceMotion: boolean;
}

export interface Preferences extends LegacyPreferences {
  layout: 'floating' | 'tiled';
  /** The visitor asked for motion here, although the system reduces it. */
  animate?: boolean;
}
const defaults: Preferences = {
  theme: 'auto',
  reduceMotion: false,
  layout: 'floating',
};

function isLegacy(value: unknown): value is LegacyPreferences {
  if (!value || typeof value !== 'object') return false;
  const { theme, reduceMotion } = value as Partial<Preferences>;
  return (
    (theme === 'auto' || theme === 'light' || theme === 'dark') &&
    typeof reduceMotion === 'boolean'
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

/** Saves one choice and keeps the others, including those of another tab. */
export function writePreferences(change: Partial<Preferences>) {
  const preferences = { ...readPreferences(), ...change };
  writeRecord('preferences.v2', preferences);
  return preferences;
}

/** Reports choices made in another tab. */
export function followPreferences(changed: (saved: Preferences) => void) {
  function follow({ key }: StorageEvent) {
    // Clearing all storage gives no key.
    if (key === null || key === recordPrefix + 'preferences.v2')
      changed(readPreferences());
  }
  window.addEventListener('storage', follow);
  return () => window.removeEventListener('storage', follow);
}

// The Office remembers its view and an explicit motion choice on this device.
// Without a choice, motion follows the system and desktop settings.
type OfficeView = '2d' | '3d';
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
/** Saves one choice and keeps the others, including those of another tab. */
export function writeWallpaperOptions(change: Partial<WallpaperOptions>) {
  const options = { ...readWallpaperOptions(), ...change };
  writeRecord('wallpaper.options.v1', options);
  return options;
}

export const readOfficeMotion = () =>
  readRecord(
    'office.motion.v1',
    (value): value is boolean => typeof value === 'boolean',
  );
export const writeOfficeMotion = (animate: boolean) =>
  writeRecord('office.motion.v1', animate);

// Undefined until the visitor turns sound on or off. The room then starts muted.
export const readOfficeMuted = () =>
  readRecord(
    'office.muted.v1',
    (value): value is boolean => typeof value === 'boolean',
  );
export const writeOfficeMuted = (muted: boolean) =>
  writeRecord('office.muted.v1', muted);

// The music volume from 1 to 10, for the headphones and the car radio.
export const readOfficeVolume = () =>
  readRecord(
    'office.volume.v1',
    (value): value is number =>
      Number.isInteger(value) && Number(value) >= 1 && Number(value) <= 10,
  ) ?? 10;
export const writeOfficeVolume = (volume: number) =>
  writeRecord('office.volume.v1', volume);

// The best score in the race and the goals reached, with one bit for each. Other
// rules give other scores, so a score only counts with the rules it was driven
// under. Goals stay.
interface RaceBest {
  rules: number;
  score: number;
  goals?: number;
}
export function readRaceBest(rules: number) {
  const best = readRecord('office.race.v1', (value): value is RaceBest => {
    if (!value || typeof value !== 'object') return false;
    const { rules, score, goals = 0 } = value as Partial<RaceBest>;
    return [rules, score, goals].every(Number.isInteger);
  });
  return {
    score: best?.rules === rules ? best.score : 0,
    goals: best?.goals ?? 0,
  };
}
export const writeRaceBest = (rules: number, score: number, goals: number) =>
  writeRecord('office.race.v1', { rules, score, goals });

// The paint of Hammy's car, by its place in the list of coats.
export const readRacePaint = () =>
  readRecord(
    'office.race.paint.v1',
    (value): value is number => Number.isInteger(value) && Number(value) >= 0,
  ) ?? 0;
export const writeRacePaint = (coat: number) =>
  writeRecord('office.race.paint.v1', coat);

// Set once a visitor continues as a guest. Later starts skip the first trip.
export const readOfficeGuest = () =>
  readRecord('office.guest.v1', (value): value is true => value === true) ??
  false;
export const writeOfficeGuest = () => writeRecord('office.guest.v1', true);

// Set once the office has pointed out what a visitor can touch.
export const readOfficeMarked = () =>
  readRecord('office.marked.v1', (value): value is true => value === true) ??
  false;
export const writeOfficeMarked = () => writeRecord('office.marked.v1', true);

// Set once a visitor finished or closed the tips in the room.
export const readOfficeGuided = () =>
  readRecord('office.guided.v1', (value): value is true => value === true) ??
  false;
export const writeOfficeGuided = () => writeRecord('office.guided.v1', true);
// The same for the tips on the desktop.
export const readDesktopGuided = () =>
  readRecord('desktop.guided.v1', (value): value is true => value === true) ??
  false;
export const writeDesktopGuided = () => writeRecord('desktop.guided.v1', true);

// What one page hands to the next, once and in the same tab.
function leave(key: string, value: string) {
  try {
    sessionStorage.setItem(recordPrefix + key, value);
  } catch {
    // The next page then starts as it would from a link.
  }
}
function take(key: string) {
  try {
    const value = sessionStorage.getItem(recordPrefix + key);
    sessionStorage.removeItem(recordPrefix + key);
    return value;
  } catch {
    return null;
  }
}
// The office hands its time of day to the desktop.
export const leaveArrival = (period: Period) => leave('arrival.v1', period);
export function takeArrival(): Period | undefined {
  const period = take('arrival.v1');
  return isPeriod(period) ? period : undefined;
}
// The office hands the race its time of day, and whether its music was playing.
export const leaveForRace = (period: Period, music: boolean) =>
  leave('race.v1', period + (music ? ' music' : ''));
export function takeRaceArrival() {
  const [period, music] = take('race.v1')?.split(' ') ?? [];
  return isPeriod(period) ? { period, music: music === 'music' } : undefined;
}

// The desktop starts up once per tab. The office has its own startup, so it
// marks this one as done.
const bootKey = recordPrefix + 'boot.v1';
export function hasBooted() {
  try {
    return sessionStorage.getItem(bootKey) === 'done';
  } catch {
    return false;
  }
}
/** Returns false if the next page load can show the startup again. */
export function markBooted() {
  try {
    sessionStorage.setItem(bootKey, 'done');
    return true;
  } catch {
    return false;
  }
}

const historyLimit = 100;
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
