import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { Run } from './canvas';

const query = () => window.matchMedia('(prefers-reduced-motion: reduce)');
function watch(changed: () => void) {
  const motion = query();
  motion.addEventListener('change', changed);
  return () => motion.removeEventListener('change', changed);
}
/** Follows the system setting while the page is open. */
export const useReducedMotion = () =>
  useSyncExternalStore(watch, () => query().matches);

/** A clock for a drawing. It only runs while the drawing can be seen. */
export function useMotion(play: boolean, frame: number, until = Infinity) {
  const [time, setTime] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(true);
  const figure = useRef<HTMLDivElement>(null);
  const running = play && !paused && visible && time < until;
  useEffect(() => {
    const observer = new IntersectionObserver((entries) =>
      setVisible(entries.at(-1)!.isIntersecting),
    );
    observer.observe(figure.current!);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    // Animation frames stop by themselves while the page is hidden.
    let request = requestAnimationFrame(function tick(now) {
      request = requestAnimationFrame(tick);
      const passed = now - last;
      if (passed < frame) return;
      last = now;
      // Carry on from the same place after a pause or a slow frame.
      setTime((time) => time + Math.min(passed, frame * 3));
    });
    return () => cancelAnimationFrame(request);
  }, [running, frame]);
  return { time, figure, running, paused, setPaused };
}

export function Rows({ rows }: { rows: Run[][] }) {
  return rows.map((runs, y) => (
    <span key={y}>
      {runs.map(({ role, text }, i) => (
        <span key={i} data-role={role}>
          {text}
        </span>
      ))}
      {'\n'}
    </span>
  ));
}

/** WCAG 2.2.2 asks for a pause control on motion that lasts. */
export function PauseButton({
  paused,
  setPaused,
  resume,
  name,
}: {
  paused: boolean;
  setPaused: (paused: boolean) => void;
  resume: string;
  name: string;
}) {
  return (
    <button
      type="button"
      className="scene-control"
      onClick={() => setPaused(!paused)}
    >
      {paused ? resume : 'Pause'}
      <span className="sr-only"> {name}</span>
    </button>
  );
}
