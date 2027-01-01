import {
  readPreferences,
  reducesMotion as followsDesktop,
  readOfficeMotion,
} from '../desktop/storage';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
/** A choice made in the room wins over the system setting. */
export function reducesMotion() {
  const animate = readOfficeMotion();
  return animate === undefined
    ? followsDesktop(readPreferences(), reduced.matches)
    : !animate;
}
/** Report when the system, another tab or another page may have changed it. */
export function onMotionChange(listener) {
  reduced.addEventListener('change', listener);
  window.addEventListener('storage', listener);
  window.addEventListener('pageshow', listener);
}
