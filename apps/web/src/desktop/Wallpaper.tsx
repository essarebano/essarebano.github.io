import { useEffect, useRef, useState } from 'react';
import type { Preferences } from './storage';
import { hourAt, parts } from './wallpaper/palette';
import { createScene, height, width } from './wallpaper/scene';

const frame = 1000 / 12;
/** How long sunrise, morning, afternoon, sunset and evening each last */
const partSeconds = 36;
/**
 * Where each theme starts, and where it stays under Reduce motion, counted in
 * parts of the day from sunrise. Light is mid-morning and dark is early evening.
 */
const starts = { light: 1.3, dark: 4.15 };

/** Live pixel art of Metro Manila. Decorative, so it has no name. */
export function Wallpaper({
  theme,
  reduced,
  covered,
}: {
  theme: Preferences['theme'];
  reduced: boolean;
  /** A full-size window hides the picture, so it can wait. */
  covered: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [scene] = useState(createScene);
  const moment = useRef<{
    theme?: Preferences['theme'];
    progress: number;
    ahead: number;
    seconds: number;
  }>({ progress: 0, ahead: 0, seconds: 40 });

  useEffect(() => {
    // Without a canvas, the desktop keeps its plain background color.
    const context = canvas.current?.getContext('2d');
    if (!context) return;
    const image = context.createImageData(width, height);
    const now = moment.current;
    const draw = () => {
      scene.paint(image.data, hourAt(now.progress), now.seconds);
      context.putImageData(image, 0, 0);
    };
    if (reduced || !now.theme) {
      now.progress = starts[theme];
      now.ahead = 0;
      scene.settle(hourAt(now.progress));
    } else if (now.theme !== theme) {
      // Sweep the short way around the day to the chosen theme.
      const half = parts.length / 2;
      now.ahead =
        ((starts[theme] - now.progress + parts.length + half) % parts.length) -
        half;
    }
    now.theme = theme;
    draw();
    if (reduced || covered) return;

    let last = performance.now();
    // Animation frames stop by themselves while the page is hidden.
    let request = requestAnimationFrame(function tick(time) {
      request = requestAnimationFrame(tick);
      const passed = time - last;
      if (passed < frame) return;
      last = time;
      // Carry on from the same place after a pause or a slow frame.
      const seconds = Math.min(passed, frame * 3) / 1000;
      const sweep = now.ahead * Math.min(1, seconds * 2);
      now.ahead -= sweep;
      now.seconds += seconds;
      now.progress =
        (now.progress + sweep + seconds / partSeconds + parts.length) %
        parts.length;
      scene.step(seconds, hourAt(now.progress));
      draw();
    });
    return () => cancelAnimationFrame(request);
  }, [scene, theme, reduced, covered]);

  return (
    <canvas
      ref={canvas}
      className="desk-wallpaper"
      width={width}
      height={height}
      aria-hidden="true"
    />
  );
}
