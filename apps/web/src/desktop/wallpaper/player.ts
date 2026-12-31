import {
  dayOf,
  heldHour,
  progressAt,
  progressBy,
  nextStart,
} from './calendar.ts';
import { height, width, type createFlat } from './flat.ts';
import { isHeld, optionKeys, type WallpaperOptions } from './options.ts';
import { arrivals, parts, starts } from './palette.ts';
import type { Period } from '../../daytime.ts';
import type { Solid } from './solid.ts';
import type { World } from './world.ts';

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

/** The moment on screen. It outlives a change of settings or of view. */
export interface Playback {
  /** The settings that it was arranged for */
  theme?: 'light' | 'dark';
  reduced?: boolean;
  options?: WallpaperOptions;
  progress: number;
  /** How much of the day is left to sweep through to the chosen theme */
  ahead: number;
  seconds: number;
  /** Seconds at a held hour since the day last changed */
  held: number;
  /** The picture before a jump, and how much of it still shows */
  old?: HTMLCanvasElement;
  fade: number;
}
export const newPlayback = (): Playback => ({
  progress: 0,
  ahead: 0,
  seconds: 40,
  held: 0,
  fade: 0,
});

export interface Settings {
  theme: 'light' | 'dark';
  options: WallpaperOptions;
  reduced: boolean;
  covered: boolean;
  /** The day of the visit. The visitor's own clock counts days from here. */
  arrival: number;
  /** The period that the day starts in */
  period: Period;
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

/** Draws the moment, and changes it to another one. */
export function createScreen({
  context,
  world,
  solid,
  flat,
  now,
  seen,
}: {
  context: CanvasRenderingContext2D;
  world: World;
  solid: Solid | false;
  flat: () => ReturnType<typeof createFlat>;
  now: Playback;
  /** Hears the time of day in each picture. */
  seen: (progress: number) => void;
}) {
  const element = context.canvas;
  let image: ImageData | undefined;
  function blend() {
    if (!now.old || now.fade <= 0) return;
    context.globalAlpha = now.fade;
    context.drawImage(now.old, 0, 0, element.width, element.height);
    context.globalAlpha = 1;
  }
  function draw() {
    seen(now.progress % day);
    const picture = world.draw(now.progress, now.seconds);
    const [wide, tall] = solid ? fit(element) : [width, height];
    if (element.width !== wide) element.width = wide;
    if (element.height !== tall) element.height = tall;
    if (solid) {
      // The 3D picture shows directly. Copying it here in every frame would
      // make some browsers wait for the graphics card.
      solid.resize(wide, tall);
      solid.paint(picture);
      context.clearRect(0, 0, wide, tall);
    } else {
      image ??= context.createImageData(width, height);
      flat()(image.data, picture, now.progress);
      context.putImageData(image, 0, 0);
    }
    blend();
  }
  /** Shows another moment at once, with everyone already there */
  function jump(progress: number, soft: boolean) {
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
  }
  return { draw, jump };
}
type Screen = ReturnType<typeof createScreen>;

const isClocked = ({ time }: WallpaperOptions) => time === 'clock';

/** The day and hour that the settings call for */
function placeAt(
  today: number,
  world: World,
  { options, arrival }: Settings,
  now: Playback,
) {
  if (isClocked(options)) {
    // A race comes on the first of two days. Crews dig on the second.
    const first = options.event === 'roadwork' ? 5 : 4;
    return (first + dayOf(new Date()) - arrival) * day + progressBy(new Date());
  }
  if (isHeld(options))
    return today * day + progressAt(heldHour(options.time, world.plan(today)));
  return now.progress;
}

/**
 * Bring the moment in line with new settings. Most changes jump to another
 * moment. A new theme sweeps there through the hours between.
 * @param last the time of day that the other wallpaper left at
 */
export function arrange(
  now: Playback,
  settings: Settings,
  world: World,
  { jump }: Screen,
  last?: number,
) {
  const { theme, options, reduced, covered, period } = settings;
  const clocked = isClocked(options);
  const held = isHeld(options);
  const before = now.options;
  const first = now.theme === undefined;
  const stilled = reduced !== now.reduced;
  const themed = now.theme !== theme;
  now.options = options;
  now.theme = theme;
  now.reduced = reduced;
  if (before !== options || stilled) world.configure(options, reduced || held);
  // A new length only changes how fast the hours go by.
  const changed =
    before !== undefined &&
    optionKeys.some((key) => key !== 'minutes' && before[key] !== options[key]);
  const jumps =
    first ||
    changed ||
    stilled ||
    (reduced && themed) ||
    // The hour can pass while a window covers a still picture.
    (reduced && clocked && !covered);
  if (!jumps) {
    if (!themed || clocked || held) return;
    // Sweep the short way around the day to the chosen theme.
    const apart = starts[theme] - (now.progress % day);
    now.ahead = apart - Math.round(apart / day) * day;
    return;
  }
  const soft = !first && !reduced && !covered;
  const today = reduced ? 0 : Math.max(1, Math.floor(now.progress / day));
  const { event } = options;
  if (clocked || held) jump(placeAt(today, world, settings, now), soft);
  // A still picture shows an ordinary day unless the visitor chose an event.
  // The first random one can come on the day after it.
  else if (reduced) jump(starts[theme], soft);
  else if (first) jump(day + (last ?? arrivals[period]), soft);
  else if (stilled) jump(day + starts[theme], soft);
  else if (event !== before?.event && event !== 'random' && event !== 'none')
    jump(nextStart(event, now.progress), soft);
  else jump(now.progress, soft);
}

/** Keep a still picture right without redrawing it. Returns how to stop. */
export function rest(
  now: Playback,
  settings: Settings,
  world: World,
  { draw, jump }: Screen,
  /** A new window size needs a new 3D picture. */
  resizes: HTMLElement | false,
) {
  const resized = new ResizeObserver(draw);
  if (resizes) resized.observe(resizes);
  // A still picture by the visitor's clock needs a new hour now and then.
  const timer =
    isClocked(settings.options) && !settings.covered
      ? setInterval(() => {
          jump(placeAt(0, world, settings, now), false);
          draw();
        }, 600_000)
      : undefined;
  return () => {
    resized.disconnect();
    clearInterval(timer);
  };
}

/**
 * Times the frames and gives up a little beauty when the device falls behind:
 * in 3D the shadows of people and cars, then every third picture, then 3D.
 */
export function createPacer(
  solid: Pick<Solid, 'simplify'> | false,
  giveUp: () => void,
) {
  let frames = -4;
  let spent = 0;
  let waited = 0;
  let level = 0;
  let round = 0;
  const pace = () => paces[solid ? Math.max(0, level - 1) : level];
  function relax() {
    const late = waited > trial * pace() * slack;
    const busy = spent > trial * pace() * (solid ? 0.45 : 0.3);
    round++;
    frames = spent = waited = 0;
    if (!late && !busy) return;
    if (level < 2) {
      level++;
      if (solid && level === 1) solid.simplify();
    } else if (solid && round <= trials) giveUp();
  }
  return {
    /** Milliseconds until the next picture is due */
    pace,
    /** Count a frame by the milliseconds since the last one and its own. */
    count(passed: number, took: number) {
      spent += took;
      waited += Math.min(passed, 500);
      // The first frames also compile, so they do not count.
      if (++frames === 0) spent = waited = 0;
      // A device that is already late does not need the whole trial.
      const behind = frames > 0 && waited > trial * pace() * slack;
      if (frames === trial || behind) relax();
    },
  };
}

/** Move the day on by some seconds. */
function advance(
  now: Playback,
  seconds: number,
  settings: Settings,
  world: World,
  { jump }: Screen,
) {
  const { options } = settings;
  const sweep = now.ahead * Math.min(1, seconds * 2);
  now.ahead -= sweep;
  now.seconds += seconds;
  now.fade -= seconds / dissolve;
  if (now.fade <= 0) now.old = undefined;
  now.held += seconds;
  if (isClocked(options)) {
    const next = placeAt(0, world, settings, now);
    // The computer slept, or the page was hidden for a while.
    if (Math.abs(next - now.progress) > 0.05) jump(next, true);
    now.progress = next;
  } else if (!isHeld(options))
    now.progress += sweep + seconds / ((+options.minutes * 60) / day);
  else if (now.held > turn) {
    const today = Math.floor(now.progress / day) + 1;
    const next = placeAt(today, world, settings, now);
    if (world.scene(next) === world.scene(now.progress)) now.progress = next;
    else jump(next, true);
    now.held = 0;
  }
  world.step(seconds, now.progress);
}

/** Play the day from this moment on. Returns how to stop. */
export function play(
  now: Playback,
  settings: Settings,
  world: World,
  screen: Screen,
  pacer: ReturnType<typeof createPacer>,
) {
  let latest = performance.now();
  // Animation frames stop by themselves while the page is hidden.
  let request = requestAnimationFrame(function tick(time) {
    request = requestAnimationFrame(tick);
    const passed = time - latest;
    // Screens do not refresh at exact times, so a frame may come early.
    if (passed < pacer.pace() - 4) return;
    latest = time;
    const started = performance.now();
    advance(now, Math.min(passed / 1000, leap), settings, world, screen);
    screen.draw();
    pacer.count(passed, performance.now() - started);
  });
  return () => cancelAnimationFrame(request);
}
