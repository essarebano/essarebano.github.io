export interface Size {
  readonly width: number;
  readonly height: number;
}
export interface Bounds extends Size {
  readonly x: number;
  readonly y: number;
}

// Matches the title bar in the UI package, borders included.
const titleHeight = 48;
const cascadeShift = 32;
const edgeGap = 8;

export function clampBounds(bounds: Bounds, minimum: Size, area: Size): Bounds {
  const width = Math.min(area.width, Math.max(minimum.width, bounds.width));
  const height = Math.min(area.height, Math.max(minimum.height, bounds.height));
  return {
    width,
    height,
    x: Math.max(0, Math.min(area.width - width, bounds.x)),
    y: Math.max(0, Math.min(area.height - height, bounds.y)),
  };
}

export const edges = ['n', 'e', 's', 'w', 'ne', 'se', 'sw', 'nw'] as const;
export type Edge = (typeof edges)[number];

/** Resize from one edge or corner. The opposite side stays where it is. */
export function resizeBounds(
  start: Bounds,
  edge: Edge,
  dx: number,
  dy: number,
  minimum: Size,
  area: Size,
): Bounds {
  const right = start.x + start.width;
  const bottom = start.y + start.height;
  const within = (size: number, least: number, room: number) =>
    Math.min(room, Math.max(least, size));
  let { x, y, width, height } = start;
  if (edge.includes('e'))
    width = within(width + dx, minimum.width, area.width - x);
  if (edge.includes('s'))
    height = within(height + dy, minimum.height, area.height - y);
  if (edge.includes('w')) {
    width = within(width - dx, minimum.width, right);
    x = right - width;
  }
  if (edge.includes('n')) {
    height = within(height - dy, minimum.height, bottom);
    y = bottom - height;
  }
  return { x, y, width, height };
}

export type SnapSide = 'left' | 'right';
export type SnapTarget = SnapSide | 'full';

export function snapBounds(
  target: SnapTarget,
  minimum: Size,
  area: Size,
): Bounds {
  if (target === 'full') return { ...area, x: 0, y: 0 };
  const half = Math.floor(area.width / 2);
  return clampBounds(
    {
      x: target === 'left' ? 0 : area.width - Math.max(half, minimum.width),
      y: 0,
      width: half,
      height: area.height,
    },
    minimum,
    area,
  );
}

/** The snap target for a pointer dragging a title, measured from the stage. */
export function snapZone(
  x: number,
  y: number,
  area: Size,
): SnapTarget | undefined {
  // A window can touch the top without its title reaching this zone.
  if (y < 4) return 'full';
  if (x < 12) return 'left';
  if (x >= area.width - 12) return 'right';
}

/** Give a snapped window its floating size back under the pointer. */
export function liftBounds(
  shown: Bounds,
  floating: Bounds,
  pointerX: number,
  minimum: Size,
  area: Size,
): Bounds {
  const along = (pointerX - shown.x) / shown.width;
  return clampBounds(
    {
      ...floating,
      x: Math.round(pointerX - along * floating.width),
      y: shown.y,
    },
    minimum,
    area,
  );
}

function titleOverlap(bounds: Bounds, behind: Bounds) {
  const across =
    Math.min(bounds.x + bounds.width, behind.x + behind.width) -
    Math.max(bounds.x, behind.x);
  const down =
    Math.min(bounds.y + bounds.height, behind.y + titleHeight) -
    Math.max(bounds.y, behind.y);
  return Math.max(0, across) * Math.max(0, down);
}

// Fill a portrait tablet and centre on a large screen. Elsewhere the app's
// own first position leaves room for the cascade.
function firstBounds(initial: Bounds, area: Size): Bounds {
  const portrait = area.height > area.width;
  if (portrait && area.width < 1200) {
    const width = Math.round(area.width * 0.9);
    return {
      x: Math.round((area.width - width) / 2),
      y: 24,
      width,
      height: Math.round(area.height * 0.75),
    };
  }
  if (!portrait && area.width < 1800) return initial;
  return {
    ...initial,
    x: Math.round((area.width - initial.width) / 2),
    y: Math.max(0, Math.round((area.height - initial.height) / 2)),
  };
}

/**
 * Cascade a new window from the active one, the last in `open`. Shorten it
 * rather than push it back up over the titles behind it.
 */
export function placeWindow(
  app: { readonly initial: Bounds; readonly minimum: Size },
  open: readonly Bounds[],
  area: Size,
): Bounds {
  const { minimum } = app;
  const initial = firstBounds(app.initial, area);
  const fit = (x: number, y: number) =>
    clampBounds(
      {
        x,
        y,
        width: initial.width,
        height: Math.min(initial.height, area.height - edgeGap - y),
      },
      minimum,
      area,
    );
  const active = open.at(-1);
  if (!active) return fit(initial.x, initial.y);

  const x = active.x + cascadeShift;
  const lowest = Math.max(...open.map((bounds) => bounds.y));
  let best = fit(x, active.y + titleHeight);
  let least = Infinity;
  for (const y of [
    active.y + titleHeight,
    lowest + titleHeight,
    initial.y,
    0,
  ]) {
    const bounds = fit(x, y);
    const hidden = open.reduce(
      (sum, behind) => sum + titleOverlap(bounds, behind),
      0,
    );
    if (hidden < least) {
      best = bounds;
      least = hidden;
    }
  }
  return best;
}
