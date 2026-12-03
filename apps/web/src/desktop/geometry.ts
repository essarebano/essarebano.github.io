import type { Bounds } from '@portfolio/runtime';

// A completed gesture must survive an immediate navigation. Store only the
// four floating bounds here. Open windows and app state are session-only.
function key(id: string) {
  return 'portfolio.geometry.v1.' + id;
}
export function readGeometry(id: string): Bounds | undefined {
  const value = localStorage.getItem(key(id));
  if (value === null) return;
  const bounds = JSON.parse(value);
  if (
    !bounds ||
    ![bounds.x, bounds.y, bounds.width, bounds.height].every(Number.isFinite) ||
    bounds.width <= 0 ||
    bounds.height <= 0
  )
    return;
  return bounds;
}
export function writeGeometry(id: string, bounds: Bounds) {
  localStorage.setItem(key(id), JSON.stringify(bounds));
}
