import {
  Component,
  Suspense,
  useRef,
  useLayoutEffect,
  useState,
  type ReactNode,
  type PointerEvent,
  type KeyboardEvent,
} from 'react';
import {
  clampBounds,
  type AppManifest,
  type AppWindow,
  type Bounds,
  type Size,
} from '@portfolio/runtime';
class AppBoundary extends Component<
  { children: ReactNode; title: string },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <p role="alert">
        {this.props.title} couldn’t open. Close the window and reload the
        desktop to try again.
      </p>
    ) : (
      this.props.children
    );
  }
}

type Operation = 'move' | 'resize';
const directions = [
  ['ArrowLeft', -1, 0],
  ['ArrowRight', 1, 0],
  ['ArrowUp', 0, -1],
  ['ArrowDown', 0, 1],
] as const;
interface FrameProps {
  win: AppWindow;
  manifest: AppManifest;
  area: Size;
  layer: number;
  compact: boolean;
  tile?: Bounds;
  obscured: boolean;
  children: ReactNode;
  place: (bounds: Bounds) => void;
  save: () => void;
  focus: () => void;
  maximize: () => void;
  stop: (close: boolean) => void;
}
export function WindowFrame({
  win,
  manifest,
  area,
  layer,
  compact,
  tile,
  obscured,
  children,
  place,
  save,
  focus,
  maximize,
  stop,
}: FrameProps) {
  const { title } = manifest;

  const [panel, setPanel] = useState<Operation | null>(null);
  const bounds = clampBounds(win.bounds, manifest.minimum, area);
  const fixed = compact || Boolean(tile);
  const rect =
    tile ?? (compact || win.maximized ? { ...area, x: 0, y: 0 } : bounds);
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    bounds: Bounds;
  } | null>(null);
  const suppressClick = useRef(false);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const frameRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const lastFocused = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (fixed) {
      if (panel) setPanel(null);
      if (
        lastFocused.current?.isConnected === false &&
        document.activeElement === document.body
      ) {
        frameRef.current?.focus({ preventScroll: true });
      }
    } else if (panel) {
      panelRef.current?.querySelector('button')?.focus();
    }
  }, [panel, fixed]);
  useLayoutEffect(() => {
    const focused = document.activeElement;
    if (
      focused instanceof HTMLElement &&
      focused.matches('input, textarea, select') &&
      frameRef.current?.contains(focused)
    ) {
      focused.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }, [area.height]);

  function closePanel() {
    setPanel(null);
    trigger.current?.focus();
  }
  function change(start: Bounds, op: Operation, dx: number, dy: number) {
    place(
      op === 'move'
        ? { ...start, x: start.x + dx, y: start.y + dy }
        : {
            ...start,
            width: Math.min(area.width - start.x, start.width + dx),
            height: Math.min(area.height - start.y, start.height + dy),
          },
    );
  }
  function step(op: Operation, dx: number, dy: number) {
    change(bounds, op, dx * 16, dy * 16);
    save();
  }
  function dismiss(close: boolean) {
    drag.current = null;
    setPanel(null);
    stop(close);
  }
  function endGesture(e: PointerEvent<HTMLButtonElement>) {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    if (suppressClick.current) save();
  }
  function handle(operation: Operation) {
    return {
      'aria-expanded': panel === operation,
      onClick(e: React.MouseEvent<HTMLButtonElement>) {
        trigger.current = e.currentTarget;
        if (!suppressClick.current)
          setPanel(panel === operation ? null : operation);
        suppressClick.current = false;
      },
      onPointerDown(e: PointerEvent<HTMLButtonElement>) {
        if (e.button !== 0 || drag.current) return;
        suppressClick.current = false;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, bounds };
      },
      onPointerMove(e: PointerEvent<HTMLButtonElement>) {
        const g = drag.current;
        if (!g || g.id !== e.pointerId) return;
        const dx = e.clientX - g.x,
          dy = e.clientY - g.y;
        if (!suppressClick.current && Math.max(Math.abs(dx), Math.abs(dy)) < 4)
          return;
        suppressClick.current = true;
        setPanel(null);
        change(g.bounds, operation, dx, dy);
      },
      onPointerUp: endGesture,
      onLostPointerCapture: endGesture,
      onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
        suppressClick.current = false;
        const d = directions.find(([key]) => key === e.key);
        if (!d) return;
        e.preventDefault();
        step(operation, d[1], d[2]);
      },
    };
  }
  return (
    <section
      ref={frameRef}
      id={'window-' + win.id}
      tabIndex={-1}
      className="desk-frame"
      aria-label={title + ' window'}
      onFocusCapture={(event) => {
        lastFocused.current = event.target;
        focus();
      }}
      onPointerDownCapture={focus}
      hidden={win.minimized || obscured}
      style={{
        zIndex: layer,
        left: rect.x,
        top: rect.y,
        width: rect.width,
        height: rect.height,
      }}
    >
      <header className="desk-title">
        {fixed ? (
          <strong className="compact-title">{title}</strong>
        ) : (
          <button
            aria-label={'Move ' + title}
            aria-describedby={win.id + '-geometry-help'}
            disabled={win.maximized}
            {...handle('move')}
          >
            {title}
          </button>
        )}
        <button aria-label={'Minimize ' + title} onClick={() => dismiss(false)}>
          <span aria-hidden="true">−</span>
        </button>
        {!fixed && (
          <button
            aria-label={
              win.maximized ? 'Restore ' + title + ' size' : 'Maximize ' + title
            }
            onClick={() => {
              setPanel(null);
              maximize();
            }}
          >
            <span aria-hidden="true">{win.maximized ? '❐' : '□'}</span>
          </button>
        )}
        <button aria-label={'Close ' + title} onClick={() => dismiss(true)}>
          <span aria-hidden="true">×</span>
        </button>
      </header>
      {panel && !fixed && (
        <div
          className="geometry-panel"
          ref={panelRef}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              closePanel();
            }
          }}
          role="group"
          aria-label={panel === 'move' ? 'Move window' : 'Resize window'}
        >
          {directions.map(([key, dx, dy], index) => (
            <button key={key} onClick={() => step(panel, dx, dy)}>
              {
                (panel === 'move'
                  ? ['Left', 'Right', 'Up', 'Down']
                  : ['Narrower', 'Wider', 'Shorter', 'Taller'])[index]
              }
            </button>
          ))}
          <button onClick={closePanel}>Done</button>
        </div>
      )}
      <div
        className={
          win.id === 'terminal'
            ? 'desk-content desk-content-terminal'
            : 'desk-content'
        }
      >
        <AppBoundary title={title}>
          <Suspense fallback={<p role="status">Opening {title}…</p>}>
            {children}
          </Suspense>
        </AppBoundary>
      </div>
      {!fixed && (
        <footer className="desk-grip">
          <span id={win.id + '-geometry-help'}>
            Drag, use arrow keys, or select a handle
          </span>
          <button
            aria-label={'Resize ' + title}
            aria-describedby={win.id + '-geometry-help'}
            disabled={win.maximized}
            {...handle('resize')}
          >
            Resize
          </button>
        </footer>
      )}
    </section>
  );
}
