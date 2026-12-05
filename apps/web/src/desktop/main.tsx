import {
  lazy,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { createRoot } from 'react-dom/client';
import { createWindowRuntime, type Size } from '@portfolio/runtime';
import { DesktopClock } from './DesktopClock';
import { guestFiles } from '../adapters/guest-files';
import { FileExplorer, TextEditor, type FileRequest } from './FileApps';
import { Settings } from './Settings';
import {
  desktopHistory,
  hasStorageWarning,
  readGeometry,
  readPreferences,
  subscribeToStorage,
  writeGeometry,
  writePreferences,
  type Preferences,
} from './storage';
import { WindowFrame } from './WindowFrame';
import './desktop.css';

const Terminal = lazy(() => import('../App'));
const Architecture = lazy(() => import('./Architecture'));
const apps = [
  {
    id: 'terminal',
    title: 'Terminal',
    icon: '>_',
    initial: { x: 110, y: 74, width: 850, height: 550 },
    minimum: { width: 330, height: 230 },
  },
  {
    id: 'settings',
    title: 'Settings',
    icon: '',
    initial: { x: 45, y: 32, width: 420, height: 295 },
    minimum: { width: 280, height: 230 },
  },
  {
    id: 'architecture',
    title: 'Architecture',
    icon: '↔',
    initial: { x: 88, y: 54, width: 610, height: 490 },
    minimum: { width: 290, height: 220 },
  },
  {
    id: 'files',
    title: 'File explorer',
    icon: '▤',
    initial: { x: 65, y: 50, width: 420, height: 390 },
    minimum: { width: 285, height: 240 },
  },
  {
    id: 'editor',
    title: 'Text editor',
    icon: 'Aa',
    initial: { x: 175, y: 95, width: 575, height: 430 },
    minimum: { width: 290, height: 260 },
  },
];
const runtime = createWindowRuntime(apps);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const touchPointer = matchMedia('(pointer: coarse)');
const compactLayout = matchMedia(
  '(max-width: 600px), (pointer: coarse) and (max-width: 820px)',
);
const bootKey = 'portfolio.boot.v1';

function AppIcon({ app }: { app: (typeof apps)[number] }) {
  return (
    <span aria-hidden="true" className={'app-icon app-icon-' + app.id}>
      {app.icon}
    </span>
  );
}

function activeWindow(windows = runtime.getState()) {
  return windows.filter((win) => !win.minimized).at(-1);
}

function hasBooted() {
  try {
    return sessionStorage.getItem(bootKey) === 'done';
  } catch {
    return false;
  }
}

function setMobileHistory(id: string) {
  if (history.state?.portfolioApp === id) return;
  if (history.state?.portfolioApp)
    history.replaceState({ portfolioApp: id }, '');
  else history.pushState({ portfolioApp: id }, '');
}

function Desktop() {
  const windows = useSyncExternalStore(runtime.subscribe, runtime.getState);
  const warning = useSyncExternalStore(subscribeToStorage, hasStorageWarning);
  const active = activeWindow(windows);
  const [preferences, setPreferences] = useState(readPreferences);
  const [editor, setEditor] = useState<{ id: number; request: FileRequest }>();
  const editorSequence = useRef(0);
  const editorDirty = useRef(false);
  const editorBusy = useRef(false);
  const resetInProgress = useRef(false);
  const [resetting, setResetting] = useState(false);
  const [focusRequest, setFocusRequest] = useState<{ id: string }>();
  const [booting, setBooting] = useState(
    () => !preferences.reduceMotion && !reducedMotion.matches && !hasBooted(),
  );
  const [compact, setCompact] = useState(compactLayout.matches);
  const [keyboardViewport, setKeyboardViewport] = useState(false);
  const fullScreen = compact || keyboardViewport;
  const showSwitcher = !fullScreen || !active;
  const [area, setArea] = useState<Size>({ width: 0, height: 0 });
  const desktop = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const skip = useRef<HTMLButtonElement>(null);
  const homeButton = useRef<HTMLButtonElement>(null);
  const staleAppEntry = useRef(Boolean(history.state?.portfolioApp));

  function focusElement(id: string) {
    setFocusRequest({ id });
  }

  function showLauncher() {
    const current = activeWindow();
    if (!current) return;
    for (const win of runtime.getState()) {
      if (!win.minimized) runtime.minimize(win.id);
    }
    focusElement('launch-' + current.id);
  }

  useLayoutEffect(() => {
    if (focusRequest) {
      document.getElementById(focusRequest.id)?.focus({ preventScroll: true });
    }
  }, [focusRequest]);

  useEffect(() => {
    if (!booting) {
      try {
        sessionStorage.setItem(bootKey, 'done');
      } catch {
        // The next page load can show the short startup again.
      }
      return;
    }
    const finish = () => {
      const keepFocus = document.activeElement === skip.current;
      setBooting(false);
      if (keepFocus) focusElement('launch-terminal');
    };
    const timer = window.setTimeout(finish, 650);
    function followMotion() {
      if (reducedMotion.matches) finish();
    }
    reducedMotion.addEventListener('change', followMotion);
    return () => {
      window.clearTimeout(timer);
      reducedMotion.removeEventListener('change', followMotion);
    };
  }, [booting]);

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
      if (isCompact !== wasCompact) {
        const current = activeWindow();
        const focused = document.activeElement;
        if (current) {
          if (isCompact) setMobileHistory(current.id);
          if (
            (isCompact && focused?.closest('.desk-status')) ||
            (!isCompact && focused === homeButton.current)
          ) {
            focusElement('window-' + current.id);
          }
        }
      }
      wasCompact = isCompact;
      setCompact(isCompact);
      // Safari can resize only the visual viewport for its touch keyboard.
      const viewportHeight =
        (isCompact || touchPointer.matches) &&
        viewport?.scale === 1 &&
        viewport.height < innerHeight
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
  }, [booting]);

  useEffect(() => {
    function navigate(event: PopStateEvent) {
      // History can bring forward an app from this session. Reload starts empty.
      const id: unknown = event.state?.portfolioApp;
      const skipEmptyEntry = staleAppEntry.current && !id && !activeWindow();
      staleAppEntry.current = false;
      if (skipEmptyEntry) {
        // The app entry was current when the page reloaded. Back should pass
        // the duplicate launcher and continue to the preceding page.
        history.back();
        return;
      }
      if (
        typeof id === 'string' &&
        runtime.getState().some((win) => win.id === id)
      ) {
        runtime.focus(id);
        focusElement('window-' + id);
      } else {
        showLauncher();
      }
    }
    window.addEventListener('popstate', navigate);
    return () => window.removeEventListener('popstate', navigate);
  }, []);

  function launch(id: string) {
    staleAppEntry.current = false;
    if (compact) setMobileHistory(id);
    runtime.launch(id, readGeometry(id));
    focusElement('window-' + id);
  }

  function home() {
    showLauncher();
    if (history.state?.portfolioApp) history.back();
  }

  function openFile(request: FileRequest) {
    if (editorBusy.current || resetInProgress.current) return;
    if (editorDirty.current && !window.confirm('Discard unsaved changes?'))
      return;
    editorDirty.current = false;
    setEditor({ id: ++editorSequence.current, request });
    launch('editor');
  }

  async function resetFiles() {
    if (editorBusy.current || resetInProgress.current)
      return 'A file operation is running.';
    if (!window.confirm('Delete guest files and discard any open text edits?'))
      return '';
    resetInProgress.current = true;
    setResetting(true);
    try {
      const update = await guestFiles.resetGuest();
      editorDirty.current = false;
      setEditor({
        id: ++editorSequence.current,
        request: { path: '/home/guest/Untitled.txt', existing: false },
      });
      return update.persistence === 'durable'
        ? 'Guest files cleared.'
        : 'Session files cleared. Storage is unavailable.';
    } catch {
      return 'Guest files could not be cleared.';
    } finally {
      resetInProgress.current = false;
      setResetting(false);
    }
  }

  useEffect(() => {
    function protectDraft(event: BeforeUnloadEvent) {
      if (editorDirty.current || editorBusy.current || resetInProgress.current)
        event.preventDefault();
    }
    window.addEventListener('beforeunload', protectDraft);
    return () => window.removeEventListener('beforeunload', protectDraft);
  }, []);

  function stop(id: string, close: boolean) {
    if (close && id === 'editor') {
      if (editorBusy.current || resetInProgress.current) return;
      if (editorDirty.current && !window.confirm('Discard unsaved changes?'))
        return;
      editorDirty.current = false;
      setEditor(undefined);
    }
    if (close) runtime.close(id);
    else runtime.minimize(id);
    const next = activeWindow();
    if (compact) {
      if (next) setMobileHistory(next.id);
      else if (history.state?.portfolioApp) history.back();
    }
    focusElement(next ? 'window-' + next.id : 'launch-' + id);
  }

  function save(id: string) {
    const win = runtime.getState().find((w) => w.id === id);
    if (win) writeGeometry(id, win.bounds);
  }

  function changePreferences(next: Preferences) {
    writePreferences(next);
    setPreferences(next);
  }

  if (booting) {
    return (
      <main className="desk desk-boot" data-theme={preferences.theme}>
        <div className="desk-boot-panel">
          <h1>Essa’s desktop</h1>
          <button
            ref={skip}
            onClick={() => {
              setBooting(false);
              focusElement('launch-terminal');
            }}
          >
            Skip startup
          </button>
        </div>
      </main>
    );
  }

  return (
    <main
      className="desk"
      data-theme={preferences.theme}
      data-motion={preferences.reduceMotion ? 'reduced' : undefined}
      data-compact={compact || undefined}
      data-keyboard-viewport={keyboardViewport || undefined}
      ref={desktop}
    >
      <header className="desk-menu">
        <h1>Essa’s desktop</h1>
        <DesktopClock />
        {compact && active && (
          <button ref={homeButton} onClick={home}>
            Home
          </button>
        )}
      </header>
      <div className="desk-area" ref={stage}>
        {!active && (
          <nav className="desk-launcher" aria-label="Applications">
            {apps.map((app) => (
              <button
                key={app.id}
                id={'launch-' + app.id}
                className="desk-launch"
                onClick={() => launch(app.id)}
              >
                <AppIcon app={app} />
                {app.title}
              </button>
            ))}
          </nav>
        )}
        {apps.map((app) => {
          const layer = windows.findIndex((w) => w.id === app.id);
          if (layer < 0) return null;
          const win = windows[layer];
          let content;
          switch (app.id) {
            case 'terminal':
              content = <Terminal embedded historyStore={desktopHistory} />;
              break;
            case 'architecture':
              content = <Architecture />;
              break;
            case 'files':
              content = <FileExplorer open={openFile} reset={resetFiles} />;
              break;
            case 'editor':
              content = (
                <TextEditor
                  key={editor?.id ?? 0}
                  request={editor?.request}
                  resetting={resetting}
                  changed={(dirty) => {
                    editorDirty.current = dirty;
                  }}
                  busy={(running) => {
                    editorBusy.current = running;
                  }}
                />
              );
              break;
            default:
              content = (
                <Settings
                  preferences={preferences}
                  change={changePreferences}
                />
              );
          }
          return (
            <WindowFrame
              key={win.id}
              win={win}
              manifest={app}
              area={area}
              layer={layer + 1}
              compact={fullScreen}
              obscured={fullScreen && active?.id !== win.id}
              focus={() => runtime.focus(win.id)}
              stop={(close) => stop(win.id, close)}
              maximize={() => runtime.maximize(win.id)}
              place={(bounds) => runtime.place(win.id, bounds, area)}
              save={() => save(win.id)}
            >
              {content}
            </WindowFrame>
          );
        })}
      </div>
      {(showSwitcher || warning) && (
        <footer className="desk-status">
          {showSwitcher && (
            <>
              <span>
                {windows.length === 0
                  ? 'No open windows'
                  : windows.length +
                    (windows.length === 1 ? ' window' : ' windows')}
              </span>
              {apps.map((app) => {
                const win = windows.find((window) => window.id === app.id);
                if (!win && !active) return null;
                const action = win
                  ? win.minimized
                    ? 'Restore'
                    : 'Focus'
                  : 'Open';
                return (
                  <button key={app.id} onClick={() => launch(app.id)}>
                    <AppIcon app={app} />
                    {action} {app.title}
                  </button>
                );
              })}
            </>
          )}
          {warning && (
            <span role="status" className="desk-storage-warning">
              Local storage failed. Some changes last for this session only.
            </span>
          )}
        </footer>
      )}
    </main>
  );
}
createRoot(document.getElementById('root')!).render(<Desktop />);
