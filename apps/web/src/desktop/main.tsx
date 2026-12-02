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
import { openGeometry } from './geometry';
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
const geometry = openGeometry().catch(() => undefined);
function Desktop() {
  const windows = useSyncExternalStore(runtime.subscribe, runtime.getState);
  const stage = useRef<HTMLDivElement>(null);
  const saved = useRef(new Map<string, Bounds>());
  const [warning, setWarning] = useState(false);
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
  function focusWindow(id: string) {
    requestAnimationFrame(() =>
      document.getElementById('window-' + id)?.focus({ preventScroll: true }),
    );
  }
  async function launch(id: string) {
    if (!runtime.getState().some((w) => w.id === id)) {
      const db = await geometry;
      if (!db) setWarning(true);
      try {
        const bounds = await db?.read(id);
        if (bounds && !saved.current.has(id)) saved.current.set(id, bounds);
      } catch {
        setWarning(true);
      }
    }
    runtime.launch(id, area, saved.current.get(id));
    focusWindow(id);
  }
  function stop(id: string, close: boolean) {
    if (close) runtime.close(id);
    else runtime.minimize(id);
    const next = runtime
      .getState()
      .filter((w) => !w.minimized)
      .at(-1);
    if (next) focusWindow(next.id);
    else document.getElementById('launch-' + id)?.focus();
  }
  async function save(id: string) {
    const win = runtime.getState().find((w) => w.id === id);
    if (!win) return;
    saved.current.set(id, win.bounds);
    try {
      await (await geometry)?.write(id, win.bounds);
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
        {apps.map((app) => (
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
        {windows.map((win) => (
          <button key={win.id} onClick={() => launch(win.id)}>
            {win.minimized ? 'Restore' : 'Focus'}{' '}
            {apps.find((app) => app.id === win.id)?.title}
          </button>
        ))}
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
