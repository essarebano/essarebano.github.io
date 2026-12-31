import { useEffect, useLayoutEffect, useRef, useState } from 'react';

export interface DiagramImage {
  image: string;
  alt: string;
  /** The size of the exported file, so its space is reserved before it loads. */
  width: number;
  height: number;
}
interface Point {
  x: number;
  y: number;
}

/** Zooms a picture inside a scrolling area around the point being looked at. */
function useZoom(least: number, most: number) {
  const [zoom, setZoom] = useState(1);
  const viewport = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLImageElement>(null);
  const kept = useRef<{ part: Point; at?: Point }>(undefined);

  const center = () => ({
    x: viewport.current!.clientWidth / 2,
    y: viewport.current!.clientHeight / 2,
  });
  /** Which part of the picture, from 0 to 1, is at this point of the area. */
  function partAt({ x, y }: Point) {
    const view = viewport.current!;
    const image = picture.current!;
    return {
      x: (view.scrollLeft + x - image.offsetLeft) / image.offsetWidth,
      y: (view.scrollTop + y - image.offsetTop) / image.offsetHeight,
    };
  }
  function show(part: Point, at = center()) {
    const image = picture.current!;
    viewport.current!.scrollTo(
      image.offsetLeft + part.x * image.offsetWidth - at.x,
      image.offsetTop + part.y * image.offsetHeight - at.y,
    );
  }
  // The area can grow with the picture, so its center is read again later.
  function zoomTo(next: number, at?: Point, part = partAt(at ?? center())) {
    kept.current = { part, at };
    setZoom(Math.min(most, Math.max(least, next)));
  }
  useLayoutEffect(() => {
    if (kept.current) show(kept.current.part, kept.current.at);
    kept.current = undefined;
  }, [zoom]);
  return {
    zoom,
    viewport,
    picture,
    partAt,
    center,
    show,
    zoomTo,
    canZoomIn: zoom < most,
    canZoomOut: zoom > least,
  };
}
type Zoom = ReturnType<typeof useZoom>;

function ZoomButtons({ view, fit }: { view: Zoom; fit: () => void }) {
  return (
    <div className="zoom-actions" role="group" aria-label="Diagram zoom">
      <button
        aria-disabled={!view.canZoomOut}
        onClick={() => view.zoomTo(view.zoom / 2)}
        aria-label="Zoom out"
      >
        −
      </button>
      <output aria-label="Zoom level">{Number(view.zoom.toFixed(1))}×</output>
      <button
        aria-disabled={!view.canZoomIn}
        onClick={() => view.zoomTo(view.zoom * 2)}
        aria-label="Zoom in"
      >
        +
      </button>
      <button onClick={fit}>Fit</button>
    </div>
  );
}

/** Opens at actual size, where every label can be read. */
function FullScreen({
  item,
  title,
  start,
  closed,
}: {
  item: DiagramImage;
  title: string;
  start: Point;
  closed: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [least, setLeast] = useState(1);
  const view = useZoom(least, 4);
  const latest = useRef(view);
  useLayoutEffect(() => {
    latest.current = view;
  });

  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    latest.current.show(start);
    try {
      // Back closes the picture and stays in the app.
      history.pushState({ ...history.state, picture: true }, '');
    } catch {
      // Browsers limit new entries. Back then leaves the app, as elsewhere.
    }
    return () => element.close();
  }, [start]);

  // Turning a phone changes the size that fits.
  useLayoutEffect(() => {
    const observer = new ResizeObserver(() => setLeast(fitScale()));
    observer.observe(view.viewport.current!);
    return () => observer.disconnect();
  }, []);

  // React listens passively, and a pinch has to stop the page from zooming.
  useEffect(() => {
    const area = latest.current.viewport.current!;
    let pinch: { apart: number; zoom: number; part: Point } | undefined;
    function read(touches: TouchList) {
      const [a, b] = touches;
      const box = area.getBoundingClientRect();
      return {
        apart: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
        at: {
          x: (a.clientX + b.clientX) / 2 - box.left,
          y: (a.clientY + b.clientY) / 2 - box.top,
        },
      };
    }
    function begin({ touches }: TouchEvent) {
      if (touches.length !== 2) return (pinch = undefined);
      const { apart, at } = read(touches);
      const { zoom, partAt } = latest.current;
      pinch = { apart: Math.max(1, apart), zoom, part: partAt(at) };
    }
    function move(event: TouchEvent) {
      if (!pinch || event.touches.length !== 2) return;
      if (event.cancelable) event.preventDefault();
      const { apart, at } = read(event.touches);
      latest.current.zoomTo((pinch.zoom * apart) / pinch.apart, at, pinch.part);
    }
    area.addEventListener('touchstart', begin, { passive: true });
    area.addEventListener('touchend', begin);
    area.addEventListener('touchmove', move, { passive: false });
    return () => {
      area.removeEventListener('touchstart', begin);
      area.removeEventListener('touchend', begin);
      area.removeEventListener('touchmove', move);
    };
  }, []);

  function fitScale() {
    const area = view.viewport.current!;
    return Math.min(
      1,
      area.clientWidth / item.width,
      area.clientHeight / item.height,
    );
  }
  return (
    <dialog
      ref={dialog}
      className="diagram-dialog"
      aria-label={title + ', full screen'}
      onClose={() => {
        // After Back the entry is already gone.
        if (history.state?.picture) history.back();
        closed();
      }}
    >
      <div className="diagram-bar">
        <button onClick={() => dialog.current!.close()}>Close</button>
        <ZoomButtons view={view} fit={() => view.zoomTo(fitScale())} />
      </div>
      <div
        ref={view.viewport}
        className="diagram-viewport"
        tabIndex={0}
        role="region"
        aria-label="Full-screen diagram"
      >
        <img
          ref={view.picture}
          style={{ width: item.width * view.zoom }}
          src={item.image}
          alt={item.alt}
          width={item.width}
          height={item.height}
        />
      </div>
    </dialog>
  );
}

export function DiagramPreview({
  item,
  title,
}: {
  /** The picture, its size and the text that describes it. */
  item: DiagramImage;
  /** Names the full-screen view. */
  title: string;
}) {
  const view = useZoom(1, 16);
  const [start, setStart] = useState<Point>();
  const opener = useRef<HTMLButtonElement>(null);
  return (
    <>
      <div className="diagram-bar">
        <ZoomButtons
          view={view}
          fit={() =>
            view.zoom === 1
              ? view.viewport.current!.scrollTo(0, 0)
              : view.zoomTo(1, { x: 0, y: 0 }, { x: 0, y: 0 })
          }
        />
        <button
          ref={opener}
          onClick={() => setStart(view.partAt(view.center()))}
        >
          Full screen
        </button>
      </div>
      <div
        ref={view.viewport}
        className="diagram-viewport"
        tabIndex={0}
        role="region"
        aria-label="Diagram preview"
      >
        {/* The button above does the same for a keyboard. */}
        <img
          ref={view.picture}
          style={{ width: view.zoom * 100 + '%' }}
          src={item.image}
          alt={item.alt}
          width={item.width}
          height={item.height}
          onClick={({ clientX, clientY }) => {
            const box = view.viewport.current!.getBoundingClientRect();
            // Closing returns focus to whatever had it.
            opener.current!.focus({ preventScroll: true });
            setStart(
              view.partAt({ x: clientX - box.left, y: clientY - box.top }),
            );
          }}
        />
      </div>
      {start && (
        <FullScreen
          item={item}
          title={title}
          start={start}
          closed={() => setStart(undefined)}
        />
      )}
    </>
  );
}
