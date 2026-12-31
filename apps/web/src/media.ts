import { useCallback, useSyncExternalStore } from 'react';

// The questions about a device that more than one file asks.
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
/** A finger is the main pointer. */
export const touchPointer = matchMedia('(pointer: coarse)');
/** A mouse or a trackpad is the main pointer. */
export const finePointer = matchMedia('(pointer: fine)');
/** The device replaces our colors, so faint text would look typed. */
export const forcedColors = matchMedia('(forced-colors: active)');

/** Whether a query matches, also after it changes. */
export function useMedia(query: MediaQueryList) {
  const subscribe = useCallback(
    (changed: () => void) => {
      query.addEventListener('change', changed);
      return () => query.removeEventListener('change', changed);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => query.matches);
}
