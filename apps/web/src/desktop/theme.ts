import { isDark, nextPeriod } from '../daytime';
import type { Preferences } from './storage';

/** Auto follows the clock, like the light in the office. */
export function resolveTheme(choice: Preferences['theme'], dark: boolean) {
  return choice === 'auto' ? (dark ? 'dark' : 'light') : choice;
}

// The page around the desktop, and the browser's own bars and scrollbars.
export function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'dark' ? '#212f3c' : '#fffdf4');
}

export const isDarkNow = () => isDark(new Date());

/** Wakes at the next change of period, and when the visitor comes back. */
export function subscribeToDaylight(changed: () => void) {
  let timer = 0;
  function wait() {
    window.clearTimeout(timer);
    const now = new Date();
    if (!document.hidden)
      timer = window.setTimeout(refresh, nextPeriod(now).getTime() - +now);
  }
  function refresh() {
    changed();
    wait();
  }
  wait();
  window.addEventListener('focus', refresh);
  document.addEventListener('visibilitychange', refresh);
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener('focus', refresh);
    document.removeEventListener('visibilitychange', refresh);
  };
}
