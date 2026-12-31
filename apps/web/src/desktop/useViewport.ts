import type { Size } from '@portfolio/runtime';
import { useLayoutEffect, useRef, useState } from 'react';
import { touchPointer } from '../media';
import { setMobileHistory } from './address';
import { activeWindow } from './session';

const compactLayout = matchMedia(
  '(max-width: 600px), (pointer: coarse) and (max-width: 820px), (max-height: 400px) and (max-width: 920px), (pointer: coarse) and (max-height: 480px) and (max-width: 899px)',
);

/** The room there is for windows, on any screen and above any keyboard.
 * @param ready whether the desktop is on screen, so it can be measured */
export function useViewport(ready: boolean) {
  const desktop = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  /** What had focus before the last change of layout */
  const focusBefore = useRef<Element | null>(null);
  const [compact, setCompact] = useState(compactLayout.matches);
  const [keyboardViewport, setKeyboardViewport] = useState(false);
  const [area, setArea] = useState<Size>({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const element = stage.current;
    const root = desktop.current;
    if (!element || !root) return;
    const measure = () =>
      setArea({ width: element.clientWidth, height: element.clientHeight });
    const viewport = window.visualViewport;
    let wasCompact = compactLayout.matches;
    const fitViewport = () => {
      const isCompact = compactLayout.matches;
      const current = activeWindow();
      if (isCompact && !wasCompact && current) setMobileHistory(current.id);
      wasCompact = isCompact;
      focusBefore.current = document.activeElement;
      setCompact(isCompact);
      // Safari can resize only the visual viewport for its touch keyboard. A
      // difference under a pixel is Chromium rounding innerHeight up on a
      // screen with a fractional pixel ratio.
      const viewportHeight =
        (isCompact || touchPointer.matches) &&
        viewport?.scale === 1 &&
        viewport.height < innerHeight - 1
          ? viewport.height
          : undefined;
      root.style.height =
        viewportHeight === undefined ? '' : viewportHeight + 'px';
      setKeyboardViewport(viewportHeight !== undefined);
      measure();
    };
    fitViewport();
    let pendingMeasure = 0;
    const observer = new ResizeObserver(() => {
      // Measuring and updating window bounds during resize delivery can
      // trigger another delivery in the same frame.
      window.cancelAnimationFrame(pendingMeasure);
      pendingMeasure = window.requestAnimationFrame(measure);
    });
    observer.observe(element);
    compactLayout.addEventListener('change', fitViewport);
    viewport?.addEventListener('resize', fitViewport);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(pendingMeasure);
      compactLayout.removeEventListener('change', fitViewport);
      viewport?.removeEventListener('resize', fitViewport);
    };
  }, [ready]);

  return {
    desktop,
    stage,
    focusBefore,
    /** The phone layout: one app at a time, with Home and Back */
    compact,
    /** A touch keyboard covers part of the screen. */
    keyboardViewport,
    area,
  };
}
