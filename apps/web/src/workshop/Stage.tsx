import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { Button } from '@portfolio/ui';
import { createTurntable, type Step, type Turntable } from './turntable';
import './workshop.css';

type Make = Parameters<typeof createTurntable>[1];

const motion = matchMedia('(prefers-reduced-motion: reduce)');
/** Follows the system setting while the page is open. */
export const useStill = () =>
  useSyncExternalStore(
    (changed) => {
      motion.addEventListener('change', changed);
      return () => motion.removeEventListener('change', changed);
    },
    () => motion.matches,
  );

/** Whether an element is on screen, so that hidden art costs nothing */
export function useSeen<Element extends HTMLElement>() {
  const place = useRef<Element>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver((entries) =>
      setSeen(entries.at(-1)!.isIntersecting),
    );
    observer.observe(place.current!);
    return () => observer.disconnect();
  }, []);
  return { place, seen };
}

/** Moves a drawing about twelve times a second while it can be seen. */
export function useFrames(draw: (now: number) => void, playing: boolean) {
  // Every new choice shows at once, also when nothing moves.
  useEffect(() => draw(performance.now()), [draw]);
  useEffect(() => {
    if (!playing) return;
    let before = 0;
    let request = requestAnimationFrame(function tick(now) {
      request = requestAnimationFrame(tick);
      if (now - before < 80) return;
      before = now;
      draw(performance.now());
    });
    return () => cancelAnimationFrame(request);
  }, [draw, playing]);
}

const eighth = Math.PI / 4;

/**
 * A turntable for 3D art. It starts when it scrolls into view and gives its
 * graphics memory back when it leaves, because browsers allow only a few 3D
 * canvases at a time.
 */
export function Turn({
  label,
  make,
  step = 'pixels',
  playing,
  frameTime,
  onYaw,
}: {
  /** Describes the picture for people who cannot see it */
  label: string;
  /** Keep it the same between renders, or the model is built again. */
  make: Make;
  step?: Step;
  playing: boolean;
  frameTime?: number;
  onYaw?: (yaw: number) => void;
}) {
  const { place, seen } = useSeen<HTMLDivElement>();
  const table = useRef<Turntable>(undefined);
  const yaw = useRef(0);
  const [turning, setTurning] = useState(false);
  const [failed, setFailed] = useState(false);
  const spin = turning && playing;
  const look = useRef({ step, playing, turning: spin, frameTime });
  const tell = useRef(onYaw);
  useEffect(() => {
    tell.current = onYaw;
  }, [onYaw]);
  useEffect(() => {
    look.current = { step, playing, turning: spin, frameTime };
    table.current?.set(look.current);
  }, [step, playing, spin, frameTime]);
  useEffect(() => {
    if (!seen) return;
    const made = createTurntable(
      place.current!,
      make,
      look.current,
      yaw.current,
      (next) => {
        yaw.current = next;
        tell.current?.(next);
      },
    );
    setFailed(!made);
    table.current = made;
    return () => {
      made?.dispose();
      table.current = undefined;
    };
  }, [seen, make, place]);
  const turn = (to: number, level?: boolean) => {
    setTurning(false);
    table.current?.face(to, level);
  };
  return (
    <div className="shop-turn">
      <div
        ref={place}
        className="shop-stage"
        data-turns
        role="img"
        aria-label={label}
      ></div>
      {failed && (
        <p role="status">
          3D needs WebGL 2, which this browser does not offer.
        </p>
      )}
      <div className="shop-bar" role="group" aria-label="Turntable">
        <Button onClick={() => turn(yaw.current - eighth)}>Turn left</Button>
        <Button onClick={() => turn(yaw.current + eighth)}>Turn right</Button>
        <Button
          aria-pressed={spin}
          disabled={!playing}
          onClick={() => setTurning(!turning)}
        >
          Keep turning
        </Button>
        <Button onClick={() => turn(0, true)}>Face front</Button>
      </div>
    </div>
  );
}

/** A pixel drawing, enlarged by a whole number so that its edges stay sharp */
export function Art({
  label,
  width,
  height,
  draw,
  playing,
  fill = 0.86,
}: {
  label: string;
  width: number;
  height: number;
  /** Keep it the same between renders, or every frame draws twice. */
  draw: (context: CanvasRenderingContext2D, now: number) => void;
  playing: boolean;
  /** The share of the stage that the drawing may cover */
  fill?: number;
}) {
  const { place, seen } = useSeen<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const stage = place.current!;
    const watch = new ResizeObserver(() => {
      const room =
        fill * Math.min(stage.clientWidth / width, stage.clientHeight / height);
      setScale(room >= 1 ? Math.min(7, Math.floor(room)) : room);
    });
    watch.observe(stage);
    return () => watch.disconnect();
  }, [place, width, height, fill]);
  const paint = useCallback(
    (now: number) => {
      const context = canvas.current!.getContext('2d')!;
      context.clearRect(0, 0, width, height);
      draw(context, now);
    },
    [draw, width, height],
  );
  useFrames(paint, playing && seen);
  return (
    <div ref={place} className="shop-stage">
      <canvas
        ref={canvas}
        width={width}
        height={height}
        role="img"
        aria-label={label}
        style={{ width: width * scale, height: height * scale }}
      />
    </div>
  );
}

/** Two pictures of the same thing, next to each other or under each other */
export function Pair({ children }: { children: ReactNode }) {
  return <div className="shop-pair">{children}</div>;
}
export function Side({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <figure className="shop-side">
      <figcaption className="app-label">{title}</figcaption>
      {children}
    </figure>
  );
}
