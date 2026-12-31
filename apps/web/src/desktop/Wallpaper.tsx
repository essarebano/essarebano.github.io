import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type RefObject,
} from 'react';
import { Gradient } from './Gradient';
import { isDarkPeriod, timeOfDay, type Period } from '../daytime';
import type { WallpaperView } from './storage';
import { dayOf, isChristmas } from './wallpaper/calendar';
import { createFlat, height, width } from './wallpaper/flat';
import type { WallpaperOptions } from './wallpaper/options';
import {
  arrange,
  createPacer,
  createScreen,
  newPlayback,
  play,
  rest,
} from './wallpaper/player';
import type { Solid } from './wallpaper/solid';
import { createWorld } from './wallpaper/world';

/** Milliseconds to wait for a browser to say that its shaders are ready */
const patience = 8000;

/** A context on a real graphics card. Drawing 3D in software is too slow. */
function graphics() {
  const context = document.createElement('canvas').getContext('webgl2', {
    alpha: false,
    antialias: false,
    failIfMajorPerformanceCaveat: true,
    // A picture that dissolves into the next one is copied from here.
    preserveDrawingBuffer: true,
    powerPreference: 'low-power',
  });
  // Some browsers draw in software without saying so.
  const details = context?.getExtension('WEBGL_debug_renderer_info');
  const name =
    details && context?.getParameter(details.UNMASKED_RENDERER_WEBGL);
  if (/swiftshader|llvmpipe|softpipe|basic render/i.test(String(name))) {
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return null;
  }
  return context;
}

/**
 * The period that the day starts in: the one in the office a moment ago, or
 * the visitor's own. A theme that disagrees brings its own hour.
 */
function arrive(theme: 'light' | 'dark', office?: Period) {
  if (office) return office;
  const period = timeOfDay(new Date());
  if (isDarkPeriod(period) === (theme === 'dark')) return period;
  return theme === 'dark' ? 'night' : 'morning';
}
/** The still picture closest to the first live one */
function stillFor(
  period: Period,
  theme: 'light' | 'dark',
  { time }: WallpaperOptions,
  reduced: boolean,
): Period {
  if (time === 'clock') return timeOfDay(new Date());
  if (time === 'sunrise' || time === 'morning') return 'morning';
  if (time === 'afternoon') return 'day';
  if (time === 'sunset') return 'sunset';
  if (time === 'evening') return 'night';
  if (reduced) return theme === 'dark' ? 'night' : 'morning';
  return period;
}

/** The picture behind the desktop. Its time of day survives a new style. */
export function Wallpaper({
  view,
  ...rest
}: Omit<ComponentProps<typeof Makati>, 'last' | 'view'> & {
  view: WallpaperView;
}) {
  const last = useRef<number>(undefined);
  return view === 'gradient' ? (
    <Gradient {...rest} last={last} />
  ) : (
    <Makati {...rest} view={view} last={last} />
  );
}

/** Living pixel art of Makati. Decorative, so it has no name. */
function Makati({
  theme,
  view,
  options,
  reduced,
  covered,
  arrived,
  last,
}: {
  theme: 'light' | 'dark';
  view: '2d' | '3d';
  options: WallpaperOptions;
  reduced: boolean;
  /** A full-size window hides the picture, so it can wait. */
  covered: boolean;
  /** The time of day in the office, for a visitor who comes from there */
  arrived?: Period;
  /** The time of day that the other wallpaper continues from */
  last: RefObject<number | undefined>;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  /** Holds the canvas of the 3D view, below the one for 2D and dissolves */
  const stage = useRef<HTMLDivElement>(null);
  // Every visit gets its own people, traffic and events.
  const [world] = useState(() =>
    createWorld({
      seed: Math.floor(Math.random() * 1e5),
      festive: isChristmas(new Date()),
    }),
  );
  const flat = useRef<ReturnType<typeof createFlat>>(undefined);
  // Undefined while 3D is loading. False means that this visit uses 2D.
  const [solid, setSolid] = useState<Solid | false | undefined>(
    view === '3d' ? undefined : false,
  );
  const [now] = useState(newPlayback);
  const [period] = useState(() => arrive(theme, arrived));
  const [still] = useState(() => stillFor(period, theme, options, reduced));
  // The visitor's own clock counts days from here.
  const [arrival] = useState(() => dayOf(new Date()));

  // The desktop does not wait for 3D. Until it is ready, a still picture of
  // about the same hour shows. If it cannot run, the 2D picture takes its place.
  useEffect(() => {
    const context = view === '3d' && graphics();
    if (!context) {
      setSolid(false);
      return;
    }
    let gone = false;
    let failed = false;
    const drop = (reason: unknown) => {
      if (gone || failed) return;
      failed = true;
      console.warn('The 3D wallpaper stopped. Showing 2D.', reason);
      setSolid(false);
    };
    setSolid(undefined);
    import('./wallpaper/solid')
      .then(async ({ createSolid }) => {
        if (gone) return;
        const made = createSolid(world, context, drop);
        // Some browsers may never answer. The first picture then waits instead.
        await Promise.race([
          made.warm().catch(drop),
          new Promise((resolve) => setTimeout(resolve, patience)),
        ]);
        // A context that was lost meanwhile would only show a blank picture.
        if (gone || failed) made.dispose();
        else setSolid(made);
      })
      .catch(drop);
    return () => {
      gone = true;
    };
  }, [view, world]);

  useEffect(() => {
    // Without a canvas, the desktop keeps its plain background color.
    const element = canvas.current;
    const context = element?.getContext('2d');
    if (!element || !context || solid === undefined) return;
    if (solid) stage.current?.append(solid.canvas);
    const settings = { theme, options, reduced, covered, arrival, period };
    const screen = createScreen({
      context,
      world,
      solid,
      flat: () => (flat.current ??= createFlat(world)),
      now,
      seen(progress) {
        last.current = progress;
      },
    });
    arrange(now, settings, world, screen, last.current);
    screen.draw();
    if (reduced || covered)
      return rest(now, settings, world, screen, solid && element);
    const pacer = createPacer(solid, () => setSolid(false));
    return play(now, settings, world, screen, pacer);
  }, [
    world,
    now,
    solid,
    theme,
    options,
    reduced,
    covered,
    arrival,
    last,
    period,
  ]);

  // This runs after the frames above have stopped.
  useEffect(() => {
    if (solid) return () => solid.dispose();
  }, [solid]);

  return (
    <>
      <div
        ref={stage}
        className="desk-scene"
        data-still={solid === undefined ? still : undefined}
        aria-hidden="true"
      />
      <canvas
        ref={canvas}
        className="desk-wallpaper"
        data-view={solid ? '3d' : solid === false ? '2d' : undefined}
        width={width}
        height={height}
        aria-hidden="true"
      />
    </>
  );
}
