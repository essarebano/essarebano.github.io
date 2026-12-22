import { memo, useEffect, useState } from 'react';
import { duration, skyline } from './skyline';

const frame = 80;

/** Plays once in under five seconds, then holds still. Decorative throughout. */
export const Scene = memo(function Scene({
  play,
  goodnight = false,
  typed = 0,
  friend = false,
}: {
  play: boolean;
  goodnight?: boolean;
  typed?: number;
  friend?: boolean;
}) {
  const [hour] = useState(() => {
    const now = new Date();
    return now.getHours() + now.getMinutes() / 60;
  });
  const [time, setTime] = useState(play ? 0 : duration);
  const running = time < duration;
  useEffect(() => {
    if (!running) return;
    // A hidden or minimized terminal skips to the finished scene.
    if (!play) {
      const finish = requestAnimationFrame(() => setTime(duration));
      return () => cancelAnimationFrame(finish);
    }
    const start = performance.now();
    const timer = setInterval(() => {
      setTime(
        document.hidden
          ? duration
          : Math.min(duration, performance.now() - start),
      );
    }, frame);
    return () => clearInterval(timer);
  }, [play, running]);

  return (
    <pre className="ascii skyline" aria-hidden="true">
      {skyline({ time, hour, typed, goodnight, friend }).map((runs, y) => (
        <span key={y}>
          {runs.map(({ role, text }, i) => (
            <span key={i} data-role={role}>
              {text}
            </span>
          ))}
          {'\n'}
        </span>
      ))}
    </pre>
  );
});
