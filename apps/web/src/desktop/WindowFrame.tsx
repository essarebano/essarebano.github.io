import { AppNotice, Button, WindowTitle } from '@portfolio/ui';
import { useWindowMotion } from './useWindowMotion';
import { focusWindow, rememberControl, scrollWindow } from './windowFocus';
import {
  Component,
  useRef,
  useLayoutEffect,
  useState,
  type ReactNode,
  type PointerEvent,
  type KeyboardEvent,
} from 'react';
import {
  clampBounds,
  shownBounds,
  type AppManifest,
  type AppWindow,
  type Bounds,
  type Size,
} from '@portfolio/runtime';
import type { RecoveryLink } from './apps';

class AppBoundary extends Component<
  { children: ReactNode; title: string; id: string; recovery?: RecoveryLink },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    const { recovery } = this.props;
    return this.state.failed ? (
      <AppNotice urgent title={this.props.title + ' couldn’t open.'}>
        <p>Other windows are still available.</p>
        <Button
          onClick={() => {
            document
              .getElementById('window-' + this.props.id)
              ?.focus({ preventScroll: true });
            this.setState({ failed: false });
          }}
        >
          Try again
        </Button>
        {recovery && (
          <p>
            <a target="_blank" rel="noopener" href={recovery.href}>
              {recovery.label} (new tab)
            </a>
          </p>
        )}
        <p>Reloading closes all windows and clears drafts and transcripts.</p>
        <Button onClick={() => location.reload()}>Reload desktop</Button>
      </AppNotice>
    ) : (
      this.props.children
    );
  }
}

export type Operation = 'move' | 'resize';
const directions = [
  ['ArrowLeft', -1, 0],
  ['ArrowRight', 1, 0],
  ['ArrowUp', 0, -1],
  ['ArrowDown', 0, 1],
] as const;
interface FrameProps {
  win: AppWindow;
  manifest: AppManifest;
  recovery?: RecoveryLink;
  area: Size;
  layer: number;
  compact: boolean;
  hasHome: boolean;
  active: boolean;
  tile?: Bounds;
  obscured: boolean;
  reduced: boolean;
  panel?: Operation;
  setPanel: (operation?: Operation) => void;
  source?: DOMRect;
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
  recovery,
  area,
  layer,
  compact,
  hasHome,
  active,
  tile,
  obscured,
  reduced,
  panel,
  setPanel,
  source,
  children,
  place,
  save,
  focus,
  maximize,
  stop,
}: FrameProps) {
  const { title } = manifest;
  // Keep the outgoing tile intact after the runtime releases its slot.
  const lastTile = useRef<Bounds | undefined>(undefined);
  useLayoutEffect(() => {
    if (!win.minimized) lastTile.current = tile;
  }, [tile, win.minimized]);
  const visibleTile = win.minimized ? lastTile.current : tile;
  const fixed = compact || Boolean(visibleTile);
  const rect =
    visibleTile ??
    (compact
      ? { ...area, x: 0, y: 0 }
      : shownBounds(win, manifest.minimum, area));
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    bounds: Bounds;
    preview?: Bounds;
  } | null>(null);
  const suppressClick = useRef(false);
  const pressedWith = useRef('');
  const trigger = useRef<HTMLButtonElement | null>(null);
  const frameRef = useRef<HTMLElement>(null);
  const [gesture, setGesture] = useState<Operation | null>(null);
  const motion = useWindowMotion(
    frameRef,
    win.id,
    {
      rect,
      minimized: win.minimized,
      maximized: win.maximized,
      compact,
      obscured,
      tiled: Boolean(visibleTile),
    },
    reduced,
    source,
  );
  const panelRef = useRef<HTMLDivElement>(null);
  const lastFocused = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (fixed) {
      if (panel) setPanel();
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

  function clearGesture() {
    drag.current = null;
    if (frameRef.current) frameRef.current.style.translate = '';
    setGesture(null);
  }
  useLayoutEffect(() => {
    if (fixed || win.maximized || win.minimized) clearGesture();
  }, [fixed, win.maximized, win.minimized, area.width, area.height]);
  function closePanel() {
    setPanel();
    if (trigger.current) trigger.current.focus();
    else focusWindow(frameRef.current!);
    trigger.current = null;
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
    change(rect, op, dx * 16, dy * 16);
    save();
  }
  function dismiss(close: boolean) {
    clearGesture();
    setPanel();
    stop(close);
  }
  function endGesture(e: PointerEvent<HTMLButtonElement>) {
    if (drag.current?.id !== e.pointerId) return;
    const { preview } = drag.current;
    clearGesture();
    if (preview) place(preview);
    if (suppressClick.current) save();
  }
  function handle(operation: Operation) {
    return {
      'aria-expanded': panel === operation,
      onClick(e: React.MouseEvent<HTMLButtonElement>) {
        const dragged = suppressClick.current;
        suppressClick.current = false;
        if (dragged || win.maximized) return;
        // A mouse can drag, so clicking a title only brings the window forward.
        // Keyboards and assistive technology report no click count.
        const adjust =
          panel !== operation &&
          (operation === 'resize' ||
            e.detail === 0 ||
            pressedWith.current !== 'mouse');
        trigger.current = adjust ? e.currentTarget : null;
        setPanel(adjust ? operation : undefined);
      },
      onPointerDown(e: PointerEvent<HTMLButtonElement>) {
        if (e.button !== 0 || drag.current || win.maximized) return;
        motion.takeControl();
        suppressClick.current = false;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          bounds: rect,
        };
      },
      onPointerMove(e: PointerEvent<HTMLButtonElement>) {
        const g = drag.current;
        if (!g || g.id !== e.pointerId) return;
        const dx = e.clientX - g.x,
          dy = e.clientY - g.y;
        if (!suppressClick.current && Math.max(Math.abs(dx), Math.abs(dy)) < 4)
          return;
        if (!suppressClick.current) {
          suppressClick.current = true;
          setGesture(operation);
          setPanel();
        }
        if (operation === 'move') {
          // Direct manipulation stays local to the compositor until release.
          const next = clampBounds(
            { ...g.bounds, x: g.bounds.x + dx, y: g.bounds.y + dy },
            manifest.minimum,
            area,
          );
          g.preview = next;
          frameRef.current!.style.translate = `${next.x - g.bounds.x}px ${next.y - g.bounds.y}px`;
        } else change(g.bounds, operation, dx, dy);
      },
      onPointerUp: endGesture,
      onPointerCancel: endGesture,
      onLostPointerCapture: endGesture,
      onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
        suppressClick.current = false;
        const d = directions.find(([key]) => key === e.key);
        if (!d || win.maximized) return;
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
        rememberControl(event.currentTarget, event.target);
        focus();
      }}
      onKeyDown={(event) => scrollWindow(event, !reduced)}
      onPointerDownCapture={(event) => {
        pressedWith.current = event.pointerType;
        focus();
      }}
      onMouseDown={(event) => {
        if (
          pressedWith.current !== 'mouse' ||
          !(event.target instanceof Element) ||
          !event.target.closest('.desk-title > :first-child')
        )
          return;
        // Leave the keyboard in the app instead of on its title.
        event.preventDefault();
        focusWindow(event.currentTarget);
      }}
      hidden={obscured || (win.minimized && motion.phase === 'minimized')}
      inert={win.minimized}
      data-phase={
        gesture === 'move'
          ? 'moving'
          : gesture === 'resize'
            ? 'resizing'
            : motion.phase
      }
      style={{
        zIndex: layer,
        left: rect.x,
        top: rect.y,
        width: compact ? '100%' : rect.width,
        height: compact ? '100%' : rect.height,
      }}
    >
      <WindowTitle
        title={title}
        active={active}
        maximized={win.maximized}
        move={
          fixed
            ? undefined
            : {
                'aria-describedby': win.id + '-geometry-help',
                ...handle('move'),
              }
        }
        minimize={hasHome ? undefined : () => dismiss(false)}
        maximize={
          fixed
            ? undefined
            : () => {
                setPanel();
                maximize();
              }
        }
        close={() => dismiss(true)}
      />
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
        <AppBoundary title={title} id={win.id} recovery={recovery}>
          {children}
        </AppBoundary>
      </div>
      {!fixed && (
        <footer className="desk-grip">
          <span
            className={panel ? '' : 'sr-only'}
            id={win.id + '-geometry-help'}
          >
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
