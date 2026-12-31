const gap = 10,
  edge = 8;
const clamp = (v, low, high) => Math.max(low, Math.min(v, high));
const overlap = (a, b) =>
  Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
  Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

/**
 * Put a box above, below, right or left of an object, inside the screen. The
 * first side that covers neither the object nor anything to avoid wins.
 */
export function beside(object, { width, height }, screen, avoid = []) {
  // Only the part of the object on screen counts.
  const target = {
    left: clamp(object.left, 0, screen.width),
    right: clamp(object.right, 0, screen.width),
    top: clamp(object.top, 0, screen.height),
    bottom: clamp(object.bottom, 0, screen.height),
  };
  const x = (target.left + target.right - width) / 2,
    y = (target.top + target.bottom - height) / 2;
  /** The first side covers a finite area, so one always wins.
   * @type {any} */
  let best;
  let least = Infinity;
  for (const [u, v] of [
    [x, target.top - gap - height],
    [x, target.bottom + gap],
    [target.right + gap, y],
    [target.left - gap - width, y],
  ]) {
    const left = clamp(u, edge, Math.max(edge, screen.width - width - edge)),
      top = clamp(v, edge, Math.max(edge, screen.height - height - edge));
    const box = { left, top, right: left + width, bottom: top + height };
    let covered = overlap(box, target);
    for (const other of avoid) covered += overlap(box, other);
    if (covered < least) {
      best = box;
      least = covered;
    }
    if (!covered) break;
  }
  return best;
}

/** Keep elements beside their objects and clear of the main controls. */
export function createPlacement(controls, bounds) {
  let screen, taken;
  // Read the layout only when it changes, not on every step of a drag.
  function measure() {
    const { clientWidth: width, clientHeight: height } =
      document.documentElement;
    screen = { width, height };
    taken = controls.map((control) => control.getBoundingClientRect());
  }
  measure();
  window.addEventListener('resize', measure);
  return {
    measure,
    put(element, key, size, avoid = []) {
      const box = beside(bounds(key), size, screen, [...taken, ...avoid]);
      element.style.left = box.left + 'px';
      element.style.top = box.top + 'px';
      return box;
    },
  };
}
