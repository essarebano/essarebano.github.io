import { validProgress, type Progress } from './dialogue.ts';

export const key = 'portfolio.terminal.discovery.v1';
let fallback: Progress | null | undefined;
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
