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

function titleOverlap(bounds: Bounds, behind: Bounds) {
  const across =
    Math.min(bounds.x + bounds.width, behind.x + behind.width) -
    Math.max(bounds.x, behind.x);
  const down =
    Math.min(bounds.y + bounds.height, behind.y + titleHeight) -
    Math.max(bounds.y, behind.y);
  return Math.max(0, across) * Math.max(0, down);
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
  const { initial, minimum } = app;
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
