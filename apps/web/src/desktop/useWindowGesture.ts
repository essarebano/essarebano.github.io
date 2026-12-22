import {
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type RefObject,
} from 'react';
import {
  clampBounds,
  resizeBounds,
  type Bounds,
  type Edge,
  type Size,
} from '@portfolio/runtime';

interface Gesture {
  pointer: number;
  x: number;
  y: number;
  start: Bounds;
  edge?: Edge;
  next?: Bounds;
}

interface Options {
  rect: Bounds;
  minimum: Size;
  area: Size;
  enabled: boolean;
  takeControl: () => void;
  pickUp: () => void;
  place: (bounds: Bounds) => void;
  save: () => void;
}

// One pointer moves the window, or resizes it from an edge, until release.
// Escape and a cancelled pointer put it back where it was.
export function useWindowGesture(
  frame: RefObject<HTMLElement | null>,
  { rect, minimum, area, enabled, takeControl, pickUp, place, save }: Options,
) {
  const current = useRef<Gesture | null>(null);
  const dragged = useRef(false);
  const [phase, setPhase] = useState<'moving' | 'resizing'>();

  function end() {
    current.current = null;
    if (frame.current) frame.current.style.translate = '';
    setPhase(undefined);
  }
  function cancel() {
    const gesture = current.current;
    end();
    if (gesture?.edge && gesture.next) place(gesture.start);
  }
  useLayoutEffect(() => {
    if (!enabled) end();
  }, [enabled]);
  useLayoutEffect(() => {
    if (!phase) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      cancel();
    }
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [phase]);

  /** Handlers for the title, or for the given edge. */
  function handlers(edge?: Edge) {
    function abandon(event: PointerEvent) {
      if (current.current?.pointer === event.pointerId) cancel();
    }
    return {
      onPointerDown(event: PointerEvent) {
        dragged.current = false;
        if (event.button !== 0 || current.current || !enabled) return;
        takeControl();
        event.currentTarget.setPointerCapture(event.pointerId);
        current.current = {
          pointer: event.pointerId,
          x: event.clientX,
          y: event.clientY,
          start: rect,
          edge,
        };
      },
      onPointerMove(event: PointerEvent) {
        const gesture = current.current;
        if (gesture?.pointer !== event.pointerId) return;
        const { start } = gesture;
        const dx = event.clientX - gesture.x;
        const dy = event.clientY - gesture.y;
        if (!dragged.current) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 4) return;
          dragged.current = true;
          setPhase(edge ? 'resizing' : 'moving');
          pickUp();
        }
        if (edge) {
          gesture.next = resizeBounds(start, edge, dx, dy, minimum, area);
          place(gesture.next);
          return;
        }
        // Direct manipulation stays local to the compositor until release.
        const next = clampBounds(
          { ...start, x: start.x + dx, y: start.y + dy },
          minimum,
          area,
        );
        gesture.next = next;
        frame.current!.style.translate = `${next.x - start.x}px ${next.y - start.y}px`;
      },
      onPointerUp(event: PointerEvent) {
        const gesture = current.current;
        if (gesture?.pointer !== event.pointerId) return;
        end();
        if (!gesture.next) return;
        place(gesture.next);
        save();
      },
      onPointerCancel: abandon,
      onLostPointerCapture: abandon,
    };
  }
  return { phase, dragged, end, handlers };
}
