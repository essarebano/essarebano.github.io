import { icon } from './icons';

/** Point out a few objects on a first visit, until the visitor does anything. */
export function createMarkers(parent, keys, bounds) {
  const root = document.createElement('div');
  root.id = 'markers';
  root.setAttribute('aria-hidden', 'true');
  const stars = keys.map((key, i) => {
    const star = document.createElement('span');
    star.innerHTML = icon('spark');
    star.style.animationDelay = 0.6 + i * 0.25 + 's';
    root.append(star);
    return [star, key];
  });
  parent.append(root);
  const input = ['pointerdown', 'keydown'];
  function dismiss() {
    root.remove();
    for (const type of input) document.removeEventListener(type, dismiss, true);
  }
  for (const type of input) document.addEventListener(type, dismiss, true);
  function place() {
    if (!root.isConnected) return;
    for (const [star, key] of stars) {
      const { left, right, top, bottom } = bounds(key);
      star.style.left = (left + right) / 2 + 'px';
      star.style.top = top + (bottom - top) * 0.15 + 'px';
    }
  }
  place();
  return { place, dismiss };
}
