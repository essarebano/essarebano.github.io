import { apps, launcherApps, recoveryLink } from './apps';
import { version } from '../../../../package.json';
import { Icon, Shortcut, Menu, AppLoading } from '@portfolio/ui';
import {
  type ComponentType,
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { createRoot } from 'react-dom/client';
import {
  createWindowRuntime,
  tileWindows,
  type Size,
} from '@portfolio/runtime';
import { DesktopClock } from './DesktopClock';
import { guestFiles } from '../adapters/guest-files';
import { FileExplorer, TextEditor, type FileRequest } from './FileApps';
import { Settings } from './Settings';
import {
  desktopHistory,
  hasStorageWarning,
  readGeometry,
  readPreferences,
  readWallpaperOptions,
  readWallpaperView,
  reducesMotion,
  subscribeToStorage,
  writeGeometry,
  writePreferences,
  writeWallpaperOptions,
  writeWallpaperView,
  type Preferences,
} from './storage';
import { Wallpaper } from './Wallpaper';
import { WindowFrame } from './WindowFrame';
import './desktop.css';

// A rejected React.lazy promise is cached. Remounting this wrapper on retry
// creates a fresh loader while the rest of the desktop stays mounted.
function lazyWindow<P extends object>(
  load: () => Promise<{ default: ComponentType<P> }>,
) {
  return function PendingWindow({ title, ...props }: P & { title: string }) {
    const [View] = useState(() => lazy(load));
    return (
      <Suspense fallback={<AppLoading title={title} />}>
        <View {...(props as P)} />
      </Suspense>
    );
  };
}
const Portfolio = lazyWindow(() => import('../portfolio/Portfolio'));
const Terminal = lazyWindow(() => import('../terminal/Terminal'));
const Architecture = lazyWindow(() => import('./Architecture'));
const runtime = createWindowRuntime(apps);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
function subscribeToMotion(listener: () => void) {
  reducedMotion.addEventListener('change', listener);
  return () => reducedMotion.removeEventListener('change', listener);
}
const touchPointer = matchMedia('(pointer: coarse)');
const compactLayout = matchMedia(
  '(max-width: 600px), (pointer: coarse) and (max-width: 820px), (max-height: 400px) and (max-width: 920px), (pointer: coarse) and (max-height: 480px) and (max-width: 899px)',
);
const bootKey = 'portfolio.boot.v1';

function activeWindow(windows = runtime.getState()) {
  return windows.filter((win) => !win.minimized).at(-1);
}

function hasBooted() {
  if (location.hash === '#office') return true;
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

const destinations = [
  ['About', '/about/'],
  ['Projects', '/projects/'],
  ['GitHub', 'https://github.com/essarebano'],
];

function PortfolioLinks({ menu = false }: { menu?: boolean }) {
  return (
    <nav aria-label={menu ? 'Portfolio links' : 'Quick links'}>
      {destinations.map(([label, href]) =>
        menu ? (
          <a key={href} href={href} target="_blank" rel="noopener noreferrer">
            {label} (new tab)
          </a>
        ) : (
          <a key={href} href={href}>
            {label}
          </a>
        ),
      )}
    </nav>
  );
}

function Desktop() {
  const [demoRequest, setDemoRequest] = useState(0);
  const [traceRequest, setTraceRequest] = useState(0);
  const windows = useSyncExternalStore(runtime.subscribe, runtime.getState);
  const warning = useSyncExternalStore(subscribeToStorage, hasStorageWarning);
  const active = activeWindow(windows);
  const [preferences, setPreferences] = useState(readPreferences);
  const [wallpaper, setWallpaper] = useState(readWallpaperView);
  const [scene, setScene] = useState(readWallpaperOptions);
  const systemReduced = useSyncExternalStore(
    subscribeToMotion,
    () => reducedMotion.matches,
  );
  const reduceMotion = reducesMotion(preferences, systemReduced);
  // Without this note, a still desktop looks broken.
  const heldBySystem = reduceMotion && !preferences.reduceMotion;
  const [editor, setEditor] = useState<{ id: number; request: FileRequest }>();
  const editorSequence = useRef(0);
  const editorDirty = useRef(false);
  const editorBusy = useRef(false);
  const resetInProgress = useRef(false);
  const [resetting, setResetting] = useState(false);
  const [focusRequest, setFocusRequest] = useState<{
    id: string;
    source?: DOMRect;
  }>();
  const [booting, setBooting] = useState(() => !reduceMotion && !hasBooted());
  const [compact, setCompact] = useState(compactLayout.matches);
  const [keyboardViewport, setKeyboardViewport] = useState(false);
  const fullScreen = compact || keyboardViewport;
  const showSwitcher = !fullScreen || !active;
  const [area, setArea] = useState<Size>({ width: 0, height: 0 });
  const tiled = preferences.layout === 'tiled' && !fullScreen;
  const tiles = tiled
    ? tileWindows(
        apps.filter((app) =>
          windows.some((win) => win.id === app.id && !win.minimized),
        ),
        area,
      )
    : undefined;
  const singleWindow = fullScreen || (tiled && !tiles);
  const desktop = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const skip = useRef<HTMLButtonElement>(null);
  const homeButton = useRef<HTMLButtonElement>(null);
  const staleAppEntry = useRef(Boolean(history.state?.portfolioApp));

  function focusElement(id: string, source?: DOMRect) {
    setFocusRequest({ id, source });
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
      const target = document.getElementById(focusRequest.id);
      target?.focus({ preventScroll: true });
      if (target?.closest('.desk-launcher'))
        target.scrollIntoView({ block: 'nearest' });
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
      if (reducesMotion(readPreferences(), reducedMotion.matches)) finish();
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

  function launch(id: string, button?: HTMLButtonElement) {
    staleAppEntry.current = false;
    if (compact) setMobileHistory(id);
    const source = button?.querySelector('svg')?.getBoundingClientRect();
    const initial = apps.find((app) => app.id === id)?.initial;
    let bounds = readGeometry(id);
    if (
      !bounds &&
      initial &&
      active &&
      !fullScreen &&
      !tiled &&
      !active.maximized
    ) {
      // Leave the previous title bar exposed when the new window fits below it.
      const y = Math.max(initial.y, active.bounds.y + 48);
      if (y + initial.height <= area.height) bounds = { ...initial, y };
    }
    runtime.launch(id, bounds);
    focusElement('window-' + id, source);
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
    if (close && id === 'terminal') setDemoRequest(0);
    if (close && id === 'architecture') setTraceRequest(0);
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
      data-motion={reduceMotion ? 'reduced' : undefined}
      data-compact={compact || undefined}
      data-keyboard-viewport={keyboardViewport || undefined}
      ref={desktop}
    >
      <header className="desk-menu">
        <Menu
          label="About PortfolioOS"
          icon={
            <span className="desk-mark">
              <Icon name="desktop" />
            </span>
          }
        >
          <p>
            <strong>PortfolioOS · v{version}</strong>
          </p>
          <p>
            Essa’s interactive portfolio runs in your browser. Refresh to start
            with an empty desktop.
          </p>
          <button onClick={() => launch('architecture')}>
            Explore architecture
          </button>
          <a href="/storybook/" target="_blank" rel="noopener">
            Storybook (new tab)
          </a>
          <a href="/">Back to office</a>
        </Menu>
        <h1>Essa’s desktop</h1>
        <Menu label="Portfolio">
          <PortfolioLinks menu />
        </Menu>
        {!fullScreen && (
          <Menu label="Window">
            {windows.map((win) => (
              <button
                key={win.id}
                aria-current={win.id === active?.id || undefined}
                onClick={() => launch(win.id)}
              >
                {win.minimized ? 'Restore ' : ''}
                {apps.find((app) => app.id === win.id)?.title}
              </button>
            ))}
            <button disabled={!active} onClick={showLauncher}>
              Show desktop
            </button>
            <button onClick={() => launch('settings')}>Window layout…</button>
          </Menu>
        )}
        <DesktopClock />
        {compact && active && (
          <button ref={homeButton} onClick={home}>
            Home
          </button>
        )}
      </header>
      <div className="desk-area" ref={stage}>
        <Wallpaper
          theme={preferences.theme}
          view={wallpaper}
          options={scene}
          reduced={reduceMotion}
          covered={Boolean(
            active && (singleWindow || (active.maximized && !tiled)),
          )}
        />
        <nav
          className="desk-launcher"
          aria-label="Applications"
          inert={Boolean(active)}
        >
          {launcherApps.map((app) => (
            <Shortcut
              key={app.id}
              id={'launch-' + app.id}
              label={app.title}
              icon={<Icon name={app.id} />}
              onClick={(event) => launch(app.id, event.currentTarget)}
            />
          ))}
        </nav>
        {apps.map((app) => {
          const layer = windows.findIndex((w) => w.id === app.id);
          if (layer < 0) return null;
          const win = windows[layer];
          let content;
          switch (app.id) {
            case 'profile':
            case 'projects':
              content = (
                <Portfolio
                  title={app.title}
                  view={app.id}
                  onDemo={() => {
                    setDemoRequest((value) => value + 1);
                    launch('terminal');
                  }}
                />
              );
              break;
            case 'terminal':
              content = (
                <Terminal
                  title={app.title}
                  embedded
                  demoRequest={demoRequest}
                  onProject={() => launch('projects')}
                  onTrace={() => {
                    setTraceRequest((value) => value + 1);
                    launch('architecture');
                  }}
                  historyStore={desktopHistory}
                  active={!win.minimized && active?.id === win.id}
                  reduced={reduceMotion}
                />
              );
              break;
            case 'architecture':
              content = (
                <Architecture title={app.title} traceRequest={traceRequest} />
              );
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
            case 'settings':
              content = (
                <Settings
                  systemReduced={systemReduced}
                  preferences={preferences}
                  reset={resetFiles}
                  resetting={resetting}
                  change={changePreferences}
                  wallpaper={wallpaper}
                  changeWallpaper={(view) => {
                    writeWallpaperView(view);
                    setWallpaper(view);
                  }}
                  options={scene}
                  changeOptions={(options) => {
                    writeWallpaperOptions(options);
                    setScene(options);
                  }}
                />
              );
          }
          return (
            <WindowFrame
              key={win.id}
              win={win}
              manifest={app}
              recovery={recoveryLink(app.id, demoRequest > 0)}
              area={area}
              layer={layer + 1}
              compact={singleWindow}
              hasHome={compact}
              active={active?.id === win.id}
              tile={tiles?.get(win.id)}
              obscured={singleWindow && active?.id !== win.id && !win.minimized}
              reduced={reduceMotion}
              source={
                focusRequest?.id === 'window-' + win.id
                  ? focusRequest.source
                  : undefined
              }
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
          {showSwitcher && heldBySystem && !windows.length && (
            <button onClick={() => launch('settings')}>Motion is off</button>
          )}
          {showSwitcher && (
            <>
              <span>
                {windows.length === 0
                  ? 'No open windows'
                  : windows.length +
                    (windows.length === 1 ? ' window' : ' windows')}
              </span>
              {!windows.length && <PortfolioLinks />}
              {launcherApps.map((app) => {
                const win = windows.find((window) => window.id === app.id);
                if (!win && (fullScreen || !windows.length)) return null;
                const action = win
                  ? win.minimized
                    ? 'Restore'
                    : 'Focus'
                  : 'Open';
                return (
                  <Shortcut
                    key={app.id}
                    id={'switch-' + app.id}
                    action={action}
                    label={app.title}
                    icon={<Icon name={app.id} />}
                    aria-current={active?.id === app.id || undefined}
                    onClick={(event) => launch(app.id, event.currentTarget)}
                  />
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
