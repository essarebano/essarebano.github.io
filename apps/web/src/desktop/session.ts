import {
  createWindowRuntime,
  type Bounds,
  type Size,
} from '@portfolio/runtime';
import { apps as catalog } from './apps';

// Lettering doubles on an unscaled 4K screen or a TV, and windows with it.
const far = matchMedia('(min-width: 3000px) and (min-height: 1600px)').matches;
const twice = ({ x = 0, y = 0, width, height }: Partial<Bounds> & Size) => ({
  x: 2 * x,
  y: 2 * y,
  width: 2 * width,
  height: 2 * height,
});
export const apps = far
  ? catalog.map((app) => ({
      ...app,
      initial: twice(app.initial),
      minimum: twice(app.minimum),
    }))
  : catalog;
/** The windows of this visit */
export const runtime = createWindowRuntime(apps);

export function activeWindow(windows = runtime.getState()) {
  return windows.filter((win) => !win.minimized).at(-1);
}
export const isRunning = (id: string) =>
  runtime.getState().some((win) => win.id === id);
