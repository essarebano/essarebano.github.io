import { AppNotice, Button, WindowTitle } from '@portfolio/ui';
import { useWindowGesture } from './useWindowGesture';
import { useWindowMotion } from './useWindowMotion';
import { focusWindow, rememberControl, scrollWindow } from './windowFocus';
import {
  Component,
  useRef,
  useLayoutEffect,
  type ReactNode,
  type KeyboardEvent,
} from 'react';
import {
  edges,
  resizeBounds,
  shownBounds,
  snapBounds,
  type AppManifest,
  type AppWindow,
  type Bounds,
  type Size,
  type SnapTarget,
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
        <p>
          Reloading closes all windows but this one and clears drafts and
          transcripts.
        </p>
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
  /** The window as the runtime knows it. */
  win: AppWindow;
  /** The app, with its title and its smallest size. */
  manifest: AppManifest;
  /** A plain page to offer when the app fails. */
  recovery?: RecoveryLink;
  /** The space that windows have. */
  area: Size;
  /** The place in the stack. A higher number is closer to the front. */
  layer: number;
  /** Fills the space, without handles. */
  compact: boolean;
  /** Whether an on-screen keyboard is open. The field in use then scrolls into view. */
  keyboard: boolean;
  /** Whether the menu bar has Home, which replaces the title bar. */
  hasHome: boolean;
  /** Whether this is the window in front. */
  active: boolean;
  /** The place that a tiled layout gives it. */
  tile?: Bounds;
  /** Hides the window while another one fills the space. */
  obscured: boolean;
  /** Changes place at once, without animation. */
  reduced: boolean;
  /** Shows the buttons that move or resize step by step. */
  panel?: Operation;
  /** Asks to show those buttons, or to hide them when nothing is given. */
  setPanel: (operation?: Operation) => void;
  /** The box of the button that brought it back, where the motion starts. */
  source?: DOMRect;
  /** The app. */
  children: ReactNode;
  /** Moves or resizes the window. Exact bounds are kept as they are, also outside the space. */
  place: (bounds: Bounds, exact?: boolean) => void;
  /** Runs when a move or resize is finished. */
  save: () => void;
  /** Brings the window to the front. */
  focus: () => void;
  /** Fills the space, or goes back to the earlier size. */
  maximize: () => void;
  /** Fills one half, or all of the space. */
  snap: (target: SnapTarget) => void;
  /** Closes the window, or minimizes it. */
  stop: (close: boolean) => void;
}
export function WindowFrame({
  win,
  manifest,
  recovery,
  area,
  layer,
  compact,
  keyboard,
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
  snap,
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
  const pressedWith = useRef('');
  const trigger = useRef<HTMLButtonElement | null>(null);
  const frameRef = useRef<HTMLElement>(null);
  const motion = useWindowMotion(
    frameRef,
    win.id,
    {
      rect,
      minimized: win.minimized,
      maximized: win.maximized,
      snapped: win.snapped,
      compact,
      obscured,
      tiled: Boolean(visibleTile),
    },
    reduced,
    source,
  );
  const gesture = useWindowGesture(frameRef, {
    win,
    minimum: manifest.minimum,
    area,
    enabled: !fixed && !win.maximized && !win.minimized,
    hold: motion.hold,
    release: motion.release,
    pickUp: () => setPanel(),
    place,
    snap,
    save,
  });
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
  // Only an on-screen keyboard hides what is being typed. Scrolling for any
  // other height, such as a new taskbar, would cut off what just opened.
  useLayoutEffect(() => {
    const focused = document.activeElement;
    if (
      keyboard &&
      focused instanceof HTMLElement &&
      focused.matches('input, textarea, select') &&
      frameRef.current?.contains(focused)
    ) {
      focused.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }, [area.height, keyboard]);

  function closePanel() {
    setPanel();
    if (trigger.current) trigger.current.focus();
    else focusWindow(frameRef.current!);
    trigger.current = null;
  }
  function step(op: Operation, dx: number, dy: number) {
    const x = dx * 16;
    const y = dy * 16;
    place(
      op === 'move'
        ? { ...rect, x: rect.x + x, y: rect.y + y }
        : resizeBounds(rect, 'se', x, y, manifest.minimum, area),
    );
    save();
  }
  function dismiss(close: boolean) {
    gesture.end();
    setPanel();
    stop(close);
  }
  function handle(operation: Operation) {
    return {
      'aria-expanded': panel === operation,
      onClick(e: React.MouseEvent<HTMLButtonElement>) {
        if (win.maximized || (e.detail > 0 && gesture.dragged.current)) return;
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
      ...gesture.handlers(operation === 'resize' ? 'se' : undefined),
      onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
        const d = directions.find(([key]) => key === e.key);
        // Alt or Cmd with an arrow is the browser’s own shortcut, such as Back.
        if (!d || win.maximized || e.altKey || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        step(operation, d[1], d[2]);
      },
    };
  }
  function toggleSize() {
    setPanel();
    maximize();
  }
  const help = (
    <span className={panel ? '' : 'sr-only'} id={win.id + '-geometry-help'}>
      Drag, use arrow keys, or select a handle
    </span>
  );
  const preview =
    gesture.target && snapBounds(gesture.target, manifest.minimum, area);
  return (
    <>
      {preview && (
        <div
          className="snap-preview"
          aria-hidden="true"
          style={{
            zIndex: layer,
            left: preview.x,
            top: preview.y,
            width: preview.width,
            height: preview.height,
          }}
        />
      )}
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
            !event.target.closest('.desk-title > :first-child, .desk-edge')
          )
            return;
          // Leave the keyboard in the app, and select no text during a drag.
          event.preventDefault();
          focusWindow(event.currentTarget);
        }}
        hidden={obscured || (win.minimized && motion.phase === 'minimized')}
        inert={win.minimized}
        data-phase={gesture.phase ?? motion.phase}
        style={{
          zIndex: layer,
          left: rect.x,
          top: rect.y,
          width: compact ? '100%' : rect.width,
          height: compact ? '100%' : rect.height,
        }}
      >
        {!hasHome && (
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
                    onDoubleClick() {
                      if (
                        pressedWith.current === 'mouse' &&
                        !gesture.dragged.current
                      )
                        toggleSize();
                    },
                  }
            }
            minimize={() => dismiss(false)}
            maximize={fixed ? undefined : toggleSize}
            close={() => dismiss(true)}
          />
        )}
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
            {help}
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
          <>
            {!panel && help}
            <button
              className="desk-grip"
              aria-label={'Resize ' + title}
              aria-describedby={win.id + '-geometry-help'}
              disabled={win.maximized}
              {...handle('resize')}
            >
              <svg aria-hidden="true" viewBox="0 0 12 12">
                <path d="M10 0h2v2h-2zM5 5h2v2H5zM10 5h2v2h-2zM0 10h2v2H0zM5 10h2v2H5zM10 10h2v2h-2z" />
              </svg>
            </button>
          </>
        )}
        {!fixed &&
          !win.maximized &&
          edges.map((edge) => (
            <div
              key={edge}
              aria-hidden="true"
              className="desk-edge"
              data-edge={edge}
              {...gesture.handlers(edge)}
            />
          ))}
      </section>
    </>
  );
}
