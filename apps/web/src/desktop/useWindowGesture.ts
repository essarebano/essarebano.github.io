import {
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type RefObject,
} from 'react';
import {
  clampBounds,
  liftBounds,
  resizeBounds,
  shownBounds,
  snapZone,
  type AppWindow,
  type Bounds,
  type Edge,
  type Size,
  type SnapTarget,
} from '@portfolio/runtime';

interface Gesture {
  pointer: number;
  x: number;
  y: number;
  stage: DOMRect;
  origin: AppWindow;
  start: Bounds;
  edge?: Edge;
  next?: Bounds;
  // The zone under the press counts only after the pointer has left it.
  pressed?: SnapTarget;
  target?: SnapTarget;
}

interface Options {
  win: AppWindow;
  minimum: Size;
  area: Size;
  enabled: boolean;
  hold: () => void;
  release: (from?: Bounds) => void;
  pickUp: () => void;
  /** Exact bounds are kept as they are, even where they do not fit now. */
  place: (bounds: Bounds, exact?: boolean) => void;
  snap: (target: SnapTarget) => void;
  save: () => void;
}

// One pointer moves the window, or resizes it from an edge, until release.
// Escape and a cancelled pointer put it back where it was.
export function useWindowGesture(
  frame: RefObject<HTMLElement | null>,
  {
    win,
    minimum,
    area,
    enabled,
    hold,
    release,
    pickUp,
    place,
    snap,
    save,
  }: Options,
) {
  const current = useRef<Gesture | null>(null);
  const dragged = useRef(false);
  const [phase, setPhase] = useState<'moving' | 'resizing'>();
  const [target, setTarget] = useState<SnapTarget>();

  function end(from?: Bounds) {
    current.current = null;
    release(from);
    setTarget(undefined);
    if (frame.current) frame.current.style.translate = '';
    setPhase(undefined);
  }
  function putBack({ bounds, snapped }: AppWindow) {
    place(bounds, true);
    if (snapped) snap(snapped);
  }
  function cancel() {
    const gesture = current.current;
    end(gesture?.next);
    if (gesture?.next) putBack(gesture.origin);
  }
  useLayoutEffect(() => {
    if (!enabled) end();
  }, [enabled]);
  // A drag is measured against the stage it started on.
  useLayoutEffect(() => {
    if (current.current) cancel();
  }, [area.width, area.height]);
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
        hold();
        event.currentTarget.setPointerCapture(event.pointerId);
        const stage = frame.current!.parentElement!.getBoundingClientRect();
        current.current = {
          pointer: event.pointerId,
          x: event.clientX,
          y: event.clientY,
          stage,
          origin: win,
          start: shownBounds(win, minimum, area),
          edge,
          pressed: snapZone(
            event.clientX - stage.left,
            event.clientY - stage.top,
            area,
          ),
        };
      },
      onPointerMove(event: PointerEvent) {
        const gesture = current.current;
        if (gesture?.pointer !== event.pointerId) return;
        const { stage, origin } = gesture;
        const dx = event.clientX - gesture.x;
        const dy = event.clientY - gesture.y;
        if (!dragged.current) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 4) return;
          dragged.current = true;
          setPhase(edge ? 'resizing' : 'moving');
          pickUp();
          if (!edge && origin.snapped) {
            gesture.start = liftBounds(
              gesture.start,
              origin.bounds,
              gesture.x - stage.left,
              minimum,
              area,
            );
            place(gesture.start);
          }
        }
        const { start } = gesture;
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

        const zone = snapZone(
          event.clientX - stage.left,
          event.clientY - stage.top,
          area,
        );
        if (zone !== gesture.pressed) gesture.pressed = undefined;
        const target = gesture.pressed ? undefined : zone;
        if (target !== gesture.target) {
          gesture.target = target;
          setTarget(target);
        }
      },
      onPointerUp(event: PointerEvent) {
        const gesture = current.current;
        if (gesture?.pointer !== event.pointerId) return;
        end(gesture.target && gesture.next);
        if (!gesture.next) return;
        if (gesture.target) {
          // A snapped window keeps its earlier size and position to return to.
          putBack(gesture.origin);
          snap(gesture.target);
          return;
        }
        place(gesture.next);
        save();
      },
      onPointerCancel: abandon,
      onLostPointerCapture: abandon,
    };
  }
  return { phase, target, dragged, end, handlers };
}
