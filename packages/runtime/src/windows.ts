import { createStore } from 'zustand/vanilla';
import {
  clampBounds,
  snapBounds,
  type Bounds,
  type Size,
  type SnapSide,
  type SnapTarget,
} from './geometry.ts';

export * from './geometry.ts';

export interface AppManifest {
  id: string;
  title: string;
  initial: Bounds;
  minimum: Size;
}
export interface AppWindow {
  readonly id: string;
  readonly bounds: Bounds;
  readonly minimized: boolean;
  readonly maximized: boolean;
  readonly snapped?: SnapSide;
}

/** Where a floating window appears. Its own bounds survive snap and maximize. */
export function shownBounds(win: AppWindow, minimum: Size, area: Size): Bounds {
  const target = win.maximized ? 'full' : win.snapped;
  return target
    ? snapBounds(target, minimum, area)
    : clampBounds(win.bounds, minimum, area);
}

// Back-to-front order is authoritative. Minimizing keeps the mounted instance alive.
export function createWindowRuntime(manifests: readonly AppManifest[]) {
  const registry = new Map(manifests.map((app) => [app.id, app]));
  const store = createStore<readonly AppWindow[]>(() => []);
  function replace(id: string, transform: (win: AppWindow) => AppWindow) {
    store.setState(
      (windows) => windows.map((win) => (win.id === id ? transform(win) : win)),
      true,
    );
  }
  function focus(id: string) {
    const windows = store.getState();
    const win = windows.find((w) => w.id === id);
    if (!win || (windows.at(-1) === win && !win.minimized)) return;
    store.setState(
      [...windows.filter((w) => w !== win), { ...win, minimized: false }],
      true,
    );
  }
  return {
    getState: store.getState,
    subscribe: store.subscribe,
    focus,
    launch(id: string, saved?: Bounds) {
      const app = registry.get(id);
      if (!app) return false;
      if (store.getState().some((w) => w.id === id)) {
        focus(id);
        return true;
      }
      const bounds = { ...(saved ?? app.initial) };
      store.setState(
        [
          ...store.getState(),
          { id, bounds, minimized: false, maximized: false },
        ],
        true,
      );
      return true;
    },
    close(id: string) {
      store.setState((windows) => windows.filter((w) => w.id !== id), true);
    },
    minimize(id: string) {
      replace(id, (w) => ({ ...w, minimized: true }));
    },
    maximize(id: string) {
      focus(id);
      replace(id, (w) => ({ ...w, maximized: !w.maximized }));
    },
    snap(id: string, target: SnapTarget) {
      focus(id);
      replace(id, (w) =>
        target === 'full'
          ? { ...w, maximized: true }
          : { ...w, maximized: false, snapped: target },
      );
    },
    /** Undo maximize first, then snap. */
    restore(id: string) {
      focus(id);
      replace(id, (w) =>
        w.maximized ? { ...w, maximized: false } : { ...w, snapped: undefined },
      );
    },
    /** Without an area the bounds are kept whole, to fit again when shown. */
    place(id: string, bounds: Bounds, area?: Size) {
      const app = registry.get(id);
      if (app)
        replace(id, (w) =>
          w.maximized
            ? w
            : {
                ...w,
                snapped: undefined,
                bounds: area ? clampBounds(bounds, app.minimum, area) : bounds,
              },
        );
    },
  };
}

// Keep slots in registry order so focus changes never move a target under the pointer.
// If no grid fits, the host presents one window at a time with its app switcher.
export function tileWindows(apps: readonly AppManifest[], area: Size) {
  if (!apps.length) return new Map<string, Bounds>();
  const minimumWidth = Math.max(...apps.map((app) => app.minimum.width));
  const minimumHeight = Math.max(...apps.map((app) => app.minimum.height));
  let columns = 0;
  let score = Infinity;
  for (let count = 1; count <= apps.length; count++) {
    const width = area.width / count;
    const height = area.height / Math.ceil(apps.length / count);
    if (width < minimumWidth || height < minimumHeight) continue;
    const distance = Math.abs(Math.log(width / height / 1.4));
    if (distance < score) {
      columns = count;
      score = distance;
    }
  }
  if (!columns) return undefined;
  const rows = Math.ceil(apps.length / columns);
  return new Map(
    apps.map(({ id }, index) => {
      const row = Math.floor(index / columns);
      const col = index % columns;
      const rowSize = Math.min(columns, apps.length - row * columns);
      const x = Math.floor((col * area.width) / rowSize);
      const y = Math.floor((row * area.height) / rows);
      return [
        id,
        {
          x,
          y,
          width: Math.floor(((col + 1) * area.width) / rowSize) - x,
          height: Math.floor(((row + 1) * area.height) / rows) - y,
        },
      ];
    }),
  );
}
