import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { Bounds, SnapSide } from '@portfolio/runtime';

type Phase =
  | 'idle'
  | 'opening'
  | 'minimizing'
  | 'minimized'
  | 'restoring'
  | 'maximizing'
  | 'unmaximizing'
  | 'snapping'
  | 'tiling';
interface Layout {
  rect: Bounds;
  minimized: boolean;
  maximized: boolean;
  snapped?: SnapSide;
  tiled: boolean;
  compact: boolean;
  obscured: boolean;
}

function transition(
  before: Layout | undefined,
  next: Layout,
): Phase | undefined {
  if (!before) return 'opening';
  if (before.minimized !== next.minimized)
    return next.minimized ? 'minimizing' : 'restoring';
  if (
    next.minimized ||
    before.compact !== next.compact ||
    before.obscured !== next.obscured
  )
    return;
  if (before.maximized !== next.maximized)
    return next.maximized ? 'maximizing' : 'unmaximizing';
  if (before.snapped !== next.snapped) return 'snapping';
  if (
    before.tiled !== next.tiled ||
    (next.tiled && !sameBounds(before.rect, next.rect))
  )
    return 'tiling';
}

function sameBounds(a: Bounds, b: Bounds) {
  return (
    a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height
  );
}

// Project a window onto a shortcut or an interrupted on-screen box.
function project(rect: Bounds, from: Bounds) {
  return `translate(${from.x - rect.x}px,${from.y - rect.y}px) scale(${from.width / rect.width},${from.height / rect.height})`;
}

function shortcutBox(
  frame: HTMLElement,
  id: string,
  rect: Bounds,
  source?: DOMRect,
): Bounds {
  const stage = frame.parentElement!.getBoundingClientRect();
  const icon =
    source ??
    document
      .getElementById('switch-' + id)
      ?.querySelector('svg')
      ?.getBoundingClientRect();
  const width = Math.min(52, rect.width * 0.12);
  const height = (width * rect.height) / rect.width;
  return {
    x:
      (icon ? icon.left + icon.width / 2 - stage.left : stage.width / 2) -
      width / 2,
    y:
      Math.min(
        stage.height,
        icon ? icon.top + icon.height / 2 - stage.top : stage.height,
      ) -
      height / 2,
    width,
    height,
  };
}

// React owns presentation only. Runtime focus, visibility and bounds change
// immediately. Each frame has at most one interruptible layout animation.
export function useWindowMotion(
  ref: RefObject<HTMLElement | null>,
  id: string,
  layout: Layout,
  reduced: boolean,
  source?: DOMRect,
) {
  const [phase, setPhase] = useState<Phase>('idle');
  const previous = useRef<Layout | undefined>(undefined);
  const running = useRef<Animation | null>(null);
  const held = useRef(false);

  function cancel() {
    running.current?.cancel();
    running.current = null;
  }
  // While a pointer holds the window, layout changes apply without animation.
  function hold() {
    held.current = true;
    cancel();
    setPhase('idle');
  }
  function release(from?: Bounds) {
    held.current = false;
    if (from && previous.current)
      previous.current = { ...previous.current, rect: from };
  }
  useLayoutEffect(() => cancel, []);
  useLayoutEffect(() => {
    const frame = ref.current!;
    const before = previous.current;
    previous.current = layout;
    const { rect, minimized, compact, obscured } = layout;
    const resting = minimized ? 'minimized' : 'idle';
    const action = transition(before, layout);
    if (
      reduced ||
      held.current ||
      !frame.animate ||
      !rect.width ||
      !rect.height ||
      (minimized ? before?.obscured : obscured)
    ) {
      cancel();
      setPhase(resting);
      return;
    }
    if (!action) {
      // Keep the final transparent frame until React commits hidden.
      if (phase === 'minimized') cancel();
      if (
        before &&
        (before.compact !== compact ||
          (!compact && !minimized && !sameBounds(rect, before.rect)))
      ) {
        cancel();
        setPhase(resting);
      }
      return;
    }
    let start = before?.rect ?? rect;
    let opacity = 1;
    const interrupted = running.current !== null;
    if (interrupted) {
      // An interrupted animation's transform is still relative to its old layout.
      const style = getComputedStyle(frame);
      const matrix = new DOMMatrixReadOnly(
        style.transform === 'none' ? undefined : style.transform,
      );
      const resizing =
        phase === 'maximizing' ||
        phase === 'unmaximizing' ||
        phase === 'snapping' ||
        phase === 'tiling';
      start = {
        x: start.x + matrix.e,
        y: start.y + matrix.f,
        width: (resizing ? parseFloat(style.width) : start.width) * matrix.a,
        height: (resizing ? parseFloat(style.height) : start.height) * matrix.d,
      };
      opacity = Number(style.opacity);
      cancel();
    }

    const end = { transform: 'translate(0px,0px) scale(1,1)', opacity: 1 };
    let from: Keyframe = { transform: project(rect, start), opacity };
    let to: Keyframe = end;
    let duration = 235;
    let easing = 'cubic-bezier(.2,.8,.2,1)';
    if (
      action === 'opening' ||
      (compact && action === 'restoring' && !interrupted)
    ) {
      from = {
        transform: `translate(${rect.width * 0.025}px,${compact ? 24 : 14}px) scale(.95,.95)`,
        opacity: 0.2,
      };
      duration = 205;
      easing = 'cubic-bezier(.2,.85,.25,1.06)';
    } else if (action === 'minimizing' || action === 'restoring') {
      const dock = {
        transform: project(
          rect,
          shortcutBox(frame, id, rect, minimized ? undefined : source),
        ),
        opacity: 0,
      };
      if (minimized) {
        to = dock;
        duration = 190;
        easing = 'cubic-bezier(.45,0,.65,.95)';
      } else if (!interrupted) from = { ...dock, opacity: 0.2 };
    } else {
      // Changing aspect ratio via scale would stretch type and hit targets.
      // Resize only this frame, keeping its chrome at natural proportions.
      from = {
        transform: `translate(${start.x - rect.x}px,${start.y - rect.y}px)`,
        width: `${start.width}px`,
        height: `${start.height}px`,
        opacity,
      };
      to = {
        transform: 'translate(0px,0px)',
        width: `${rect.width}px`,
        height: `${rect.height}px`,
        opacity: 1,
      };
    }
    const animation = frame.animate([from, to], {
      duration,
      easing,
      fill: 'both',
    });
    running.current = animation;
    setPhase(action);
    animation.onfinish = () => {
      if (running.current !== animation) return;
      if (!minimized) cancel();
      setPhase(resting);
    };
  });
  return { phase, hold, release };
}
