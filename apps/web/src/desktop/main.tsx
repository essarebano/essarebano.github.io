import {
  lazy,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { createRoot } from 'react-dom/client';
import {
  createWindowRuntime,
  type Bounds,
  type Size,
} from '@portfolio/runtime';
import { readGeometry, writeGeometry } from './geometry';
import { WindowFrame } from './WindowFrame';
import './desktop.css';

const apps = [
  {
    id: 'terminal',
    title: 'Terminal',
    initial: { x: 110, y: 74, width: 850, height: 550 },
    minimum: { width: 330, height: 230 },
    component: lazy(() => import('../App')),
  },
];
const runtime = createWindowRuntime(apps);

function Desktop() {
  const windows = useSyncExternalStore(runtime.subscribe, runtime.getState);
  const hasVisibleWindow = windows.some((win) => !win.minimized);
  const stage = useRef<HTMLDivElement>(null);
  const saved = useRef(new Map<string, Bounds>());
  const [warning, setWarning] = useState(false);
  const [focusRequest, setFocusRequest] = useState<{ id: string }>();
  const [area, setArea] = useState<Size>({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const element = stage.current!;
    const measure = () =>
      setArea({ width: element.clientWidth, height: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    if (focusRequest) {
      document.getElementById(focusRequest.id)?.focus({ preventScroll: true });
    }
  }, [focusRequest]);

  function focusElement(id: string) {
    setFocusRequest({ id });
  }
  function launch(id: string) {
    if (!saved.current.has(id)) {
      try {
        const bounds = readGeometry(id);
        if (bounds) saved.current.set(id, bounds);
      } catch {
        setWarning(true);
      }
    }
    runtime.launch(id, saved.current.get(id));
    focusElement('window-' + id);
  }
  function stop(id: string, close: boolean) {
    if (close) runtime.close(id);
    else runtime.minimize(id);
    const next = runtime
      .getState()
      .filter((w) => !w.minimized)
      .at(-1);
    focusElement(next ? 'window-' + next.id : 'launch-' + id);
  }
  function save(id: string) {
    const win = runtime.getState().find((w) => w.id === id);
    if (!win) return;
    saved.current.set(id, win.bounds);
    try {
      writeGeometry(id, win.bounds);
    } catch {
      setWarning(true);
    }
  }
  return (
    <main className="desk">
      <header className="desk-menu">
        <strong>Essa’s desktop</strong>
        <a href="./">Portfolio</a>
      </header>
      <div className="desk-area" ref={stage}>
        {!hasVisibleWindow &&
          apps.map((app) => (
            <button
              key={app.id}
              id={'launch-' + app.id}
              className="desk-launch"
              onClick={() => launch(app.id)}
            >
              <span aria-hidden="true" className="terminal-icon">
                &gt;_
              </span>
              {app.title}
            </button>
          ))}
        {apps.map((app) => {
          const layer = windows.findIndex((w) => w.id === app.id);
          if (layer < 0) return null;
          const win = windows[layer];
          return (
            <WindowFrame
              key={win.id}
              win={win}
              manifest={app}
              area={area}
              layer={layer + 1}
              focus={() => runtime.focus(win.id)}
              stop={(close) => stop(win.id, close)}
              maximize={() => runtime.maximize(win.id)}
              place={(b) => runtime.place(win.id, b, area)}
              save={() => save(win.id)}
            >
              <app.component embedded />
            </WindowFrame>
          );
        })}
      </div>
      <footer className="desk-status">
        <span>
          {windows.length === 0
            ? 'No open windows'
            : windows.length + ' window' + (windows.length === 1 ? '' : 's')}
        </span>
        {apps.map((app) => {
          const win = windows.find((window) => window.id === app.id);
          if (!win && !hasVisibleWindow) return null;
          const action = win ? (win.minimized ? 'Restore' : 'Focus') : 'Open';
          return (
            <button key={app.id} onClick={() => launch(app.id)}>
              {action} {app.title}
            </button>
          );
        })}
        {warning && (
          <span role="status">
            Window position is saved for this session only.
          </span>
        )}
      </footer>
    </main>
  );
}
createRoot(document.getElementById('root')!).render(<Desktop />);
