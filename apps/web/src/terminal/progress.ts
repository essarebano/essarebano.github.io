import { onReset } from '../desktop/storage.ts';
import { validProgress, type Progress } from './dialogue.ts';

export const key = 'portfolio.terminal.discovery.v1';
export const voiceKey = 'portfolio.terminal.voice.v1';
// Remember only an explicit mute. Opening Dedenne has sound by default.
let mutedHere: boolean | undefined;
export function readMuted() {
  if (mutedHere !== undefined) return mutedHere;
  try {
    return localStorage.getItem(voiceKey) === 'off';
  } catch {
    return false;
  }
}
export function saveMuted(muted: boolean) {
  try {
    if (muted) localStorage.setItem(voiceKey, 'off');
    else localStorage.removeItem(voiceKey);
    mutedHere = undefined;
  } catch {
    mutedHere = muted;
  }
}
let fallback: Progress | null | undefined;
onReset(() => {
  mutedHere = undefined;
  fallback = undefined;
});
export function readProgress() {
  if (fallback !== undefined) return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    return validProgress(value) ? value : null;
  } catch {
    return null;
  }
}
export function saveProgress(value: Progress | null) {
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
    fallback = undefined;
    return true;
  } catch {
    fallback = value;
    return false;
  }
}
