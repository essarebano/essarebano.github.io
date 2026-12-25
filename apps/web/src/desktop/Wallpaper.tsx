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
import {
  dayOf,
  heldHour,
  isChristmas,
  nextStart,
  progressAt,
  progressBy,
} from './wallpaper/calendar';
import { createFlat, height, width } from './wallpaper/flat';
import { isHeld, optionKeys, type WallpaperOptions } from './wallpaper/options';
import { arrivals, parts, starts } from './wallpaper/palette';
import type { Solid } from './wallpaper/solid';
import { createWorld } from './wallpaper/world';

/** Milliseconds between pictures: smooth, and then kinder to slow devices */
const paces = [1000 / 30, 1000 / 20, 1000 / 12];
/** The longest step in time after a pause or a slow frame, in seconds */
const leap = 0.25;
const day = parts.length;
/** Seconds that one picture takes to dissolve into another moment */
const dissolve = 0.9;
/** Seconds until a held hour moves on to the plans of the next day */
const turn = 300;
/** Frames to time before deciding whether a device keeps up */
const trial = 40;
/** How much longer than planned those frames may take */
const slack = 1.35;
/** Only a device that struggles from the start changes to 2D. */
const trials = 5;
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

/** The canvas pixels of a 3D view, about as large as those in 2D */
function fit(canvas: HTMLCanvasElement) {
  const { clientWidth, clientHeight } = canvas;
  const screen = window.devicePixelRatio || 1;
  const size = Math.sqrt((clientWidth * clientHeight) / (width * height));
  const step = Math.max(1, Math.round(Math.max(1.3, size) * screen)) / screen;
  return [
    Math.max(1, Math.ceil(clientWidth / step)),
    Math.max(1, Math.ceil(clientHeight / step)),
  ] as const;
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
  const moment = useRef<{
    theme?: 'light' | 'dark';
    reduced?: boolean;
    options?: WallpaperOptions;
    progress: number;
    ahead: number;
    seconds: number;
    /** Seconds at a held hour since the day last changed */
    held: number;
    /** The picture before a jump, and how much of it still shows */
    old?: HTMLCanvasElement;
    fade: number;
  }>({ progress: 0, ahead: 0, seconds: 40, held: 0, fade: 0 });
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
    const now = moment.current;
    let image: ImageData | undefined;
    // The 3D picture shows directly. Copying it here in every frame would make
    // some browsers wait for the graphics card.
    if (solid) stage.current?.append(solid.canvas);
    const clocked = options.time === 'clock';
    const held = isHeld(options);
    const draw = () => {
      last.current = now.progress % day;
      const picture = world.draw(now.progress, now.seconds);
      const [wide, tall] = solid ? fit(element) : [width, height];
      if (element.width !== wide) element.width = wide;
      if (element.height !== tall) element.height = tall;
      if (solid) {
        solid.resize(wide, tall);
        solid.paint(picture);
        context.clearRect(0, 0, wide, tall);
        blend();
        return;
      }
      flat.current ??= createFlat(world);
      image ??= context.createImageData(width, height);
      flat.current(image.data, picture, now.progress);
      context.putImageData(image, 0, 0);
      blend();
    };
    const blend = () => {
      if (!now.old || now.fade <= 0) return;
      context.globalAlpha = now.fade;
      context.drawImage(now.old, 0, 0, element.width, element.height);
      context.globalAlpha = 1;
    };
    /** The day and hour that the settings call for */
    const placeAt = (today: number) =>
      clocked
        ? // A race comes on the first of two days. Crews dig on the second.
          ((options.event === 'roadwork' ? 5 : 4) +
            dayOf(new Date()) -
            arrival) *
            day +
          progressBy(new Date())
        : held
          ? today * day + progressAt(heldHour(options.time, world.plan(today)))
          : now.progress;
    /** Shows another moment at once, with everyone already there */
    const jump = (progress: number, soft: boolean) => {
      now.old = undefined;
      now.fade = 0;
      if (soft) {
        now.old = document.createElement('canvas');
        now.old.width = element.width;
        now.old.height = element.height;
        const copy = now.old.getContext('2d');
        if (solid) copy?.drawImage(solid.canvas, 0, 0);
        copy?.drawImage(element, 0, 0);
        now.fade = 1;
      }
      now.progress = progress;
      now.ahead = 0;
      now.held = 0;
      world.settle(progress);
    };
    const before = now.options;
    const first = now.theme === undefined;
    if (before !== options || reduced !== now.reduced)
      world.configure(options, reduced || held);
    // A new length only changes how fast the hours go by.
    const changed =
      before !== undefined &&
      optionKeys.some(
        (key) => key !== 'minutes' && before[key] !== options[key],
      );
    if (
      first ||
      changed ||
      (reduced && now.theme !== theme) ||
      // The hour can pass while a window covers a still picture.
      (reduced && clocked && !covered) ||
      reduced !== now.reduced
    ) {
      const soft = !first && !reduced && !covered;
      const today = reduced ? 0 : Math.max(1, Math.floor(now.progress / day));
      const { event } = options;
      if (clocked || held) jump(placeAt(today), soft);
      else if (reduced || first || reduced !== now.reduced)
        // A still picture shows an ordinary day unless the visitor chose an
        // event. The first random one can come on the day after it.
        jump(
          reduced
            ? starts[theme]
            : day +
                (first ? (last.current ?? arrivals[period]) : starts[theme]),
          soft,
        );
      else if (
        event !== before?.event &&
        event !== 'random' &&
        event !== 'none'
      )
        jump(nextStart(event, now.progress), soft);
      else jump(now.progress, soft);
    } else if (now.theme !== theme && !clocked && !held) {
      // Sweep the short way around the day to the chosen theme.
      const apart = starts[theme] - (now.progress % day);
      now.ahead = apart - Math.round(apart / day) * day;
    }
    now.options = options;
    now.theme = theme;
    now.reduced = reduced;
    draw();
    if (reduced || covered) {
      // A new window size needs a new 3D picture.
      const resized = new ResizeObserver(draw);
      if (solid) resized.observe(element);
      // A still picture by the visitor's clock needs a new hour now and then.
      const timer =
        clocked && !covered
          ? setInterval(() => {
              jump(placeAt(0), false);
              draw();
            }, 600_000)
          : undefined;
      return () => {
        resized.disconnect();
        clearInterval(timer);
      };
    }

    let latest = performance.now();
    let frames = -4;
    let spent = 0;
    let waited = 0;
    let level = 0;
    let round = 0;
    /** Gives up a little beauty when the device falls behind. */
    const relax = () => {
      const pace = paces[solid ? Math.max(0, level - 1) : level];
      const late = waited > trial * pace * slack;
      const busy = spent > trial * pace * (solid ? 0.45 : 0.3);
      round++;
      frames = spent = waited = 0;
      if (!late && !busy) return;
      if (level < 2) {
        level++;
        // First the shadows of people and cars go, then every third picture.
        if (solid && level === 1) solid.simplify();
      } else if (solid && round <= trials) setSolid(false);
    };
    // Animation frames stop by themselves while the page is hidden.
    let request = requestAnimationFrame(function tick(time) {
      request = requestAnimationFrame(tick);
      const pace = paces[solid ? Math.max(0, level - 1) : level];
      const passed = time - latest;
      // Screens do not refresh at exact times, so a frame may come early.
      if (passed < pace - 4) return;
      latest = time;
      const started = performance.now();
      const seconds = Math.min(passed / 1000, leap);
      const sweep = now.ahead * Math.min(1, seconds * 2);
      now.ahead -= sweep;
      now.seconds += seconds;
      now.fade -= seconds / dissolve;
      if (now.fade <= 0) now.old = undefined;
      now.held += seconds;
      if (clocked) {
        const next = placeAt(0);
        // The computer slept, or the page was hidden for a while.
        if (Math.abs(next - now.progress) > 0.05) jump(next, true);
        now.progress = next;
      } else if (!held)
        now.progress += sweep + seconds / ((+options.minutes * 60) / day);
      else if (now.held > turn) {
        const next = placeAt(Math.floor(now.progress / day) + 1);
        const same = world.scene(next) === world.scene(now.progress);
        if (same) now.progress = next;
        else jump(next, true);
        now.held = 0;
      }
      world.step(seconds, now.progress);
      draw();
      spent += performance.now() - started;
      waited += Math.min(passed, 500);
      // The first frames also compile, so they do not count.
      if (++frames === 0) spent = waited = 0;
      // A device that is already late does not need the whole trial.
      const behind = frames > 0 && waited > trial * pace * slack;
      if (frames === trial || behind) relax();
    });
    return () => cancelAnimationFrame(request);
  }, [world, solid, theme, options, reduced, covered, arrival, last, period]);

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
