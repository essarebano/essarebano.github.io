import { useEffect, useRef, type RefObject } from 'react';
import { heldHour, progressAt, progressBy, quiet } from './wallpaper/calendar';
import { gradientAt, paintOf } from './wallpaper/gradient';
import { isHeld, type WallpaperOptions } from './wallpaper/options';
import { blend, hourAt, parts, starts, type Rgb } from './wallpaper/palette';

const frame = 1000 / 12;

/** A plain pastel wallpaper that follows the day. Decorative, without a name. */
export function Gradient({
  theme,
  options,
  reduced,
  covered,
  last,
}: {
  theme: 'light' | 'dark';
  options: WallpaperOptions;
  reduced: boolean;
  covered: boolean;
  /** The time of day that the other wallpaper continues from */
  last: RefObject<number | undefined>;
}) {
  const element = useRef<HTMLDivElement>(null);
  const shown = useRef<Rgb[]>(undefined);
  const before = useRef(theme);

  useEffect(() => {
    const { time, minutes } = options;
    const cycle = time === 'cycle';
    if (reduced || before.current !== theme || last.current === undefined)
      last.current = starts[theme];
    before.current = theme;
    const now = () =>
      time === 'clock'
        ? progressBy(new Date())
        : isHeld(options)
          ? progressAt(heldHour(time, quiet))
          : last.current!;
    let painted = '';
    /** Moves the colors toward this hour. Returns whether they are there. */
    const paint = (share: number) => {
      const goal = gradientAt(hourAt(now()));
      const from = shown.current ?? goal;
      shown.current = goal.map((color, i) => blend(from[i], color, share));
      const next = paintOf(shown.current);
      if (next !== painted) element.current!.style.backgroundImage = next;
      painted = next;
      return goal.every((color, i) =>
        color.every(
          (channel, j) => Math.abs(channel - shown.current![i][j]) < 0.5,
        ),
      );
    };
    paint(shown.current && !reduced && !covered ? 0 : 1);
    if (reduced || covered) {
      // By the visitor's clock, a still picture needs a new hour now and then.
      const timer = setInterval(() => paint(1), 600_000);
      return () => clearInterval(timer);
    }
    let at = performance.now();
    let request = requestAnimationFrame(function tick(moment) {
      request = requestAnimationFrame(tick);
      const passed = moment - at;
      if (passed < frame) return;
      at = moment;
      const seconds = Math.min(passed, frame * 3) / 1000;
      if (cycle)
        last.current =
          (last.current! + (seconds * parts.length) / (+minutes * 60)) %
          parts.length;
      // A jump to another hour takes about a second.
      const there = paint(1 - Math.exp(-seconds * 3.5));
      // A held hour needs no more frames.
      if (there && isHeld(options)) cancelAnimationFrame(request);
    });
    return () => cancelAnimationFrame(request);
  }, [theme, options, reduced, covered, last]);

  return (
    <div
      ref={element}
      className="desk-wallpaper"
      data-view="gradient"
      aria-hidden="true"
    />
  );
}
