import { setDissolve } from '../dissolve';
import { apps as catalog, recoveryLink } from './apps';
import { version } from '../../../../package.json';
import {
  AppLoading,
  Button,
  Icon,
  Menu,
  MenuOptions,
  Shortcut,
} from '@portfolio/ui';
import {
  type ComponentType,
  lazy,
  type MouseEvent,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { createRoot } from 'react-dom/client';
import {
  createWindowRuntime,
  placeWindow,
  shownBounds,
  tileWindows,
  type AppManifest,
  type AppWindow,
  type Bounds,
  type Size,
  type SnapTarget,
} from '@portfolio/runtime';
import { DesktopClock } from './DesktopClock';
import { documentIds, documents, type DocumentId } from './documents';
import { guestFiles } from '../adapters/guest-files';
import type { FileRequest } from './FileApps';
import { linkTo, readLink } from './links';
import { isPaletteKey, Palette, PaletteButton, type Command } from './Palette';
import { layouts, Settings, themes } from './Settings';
import {
  clearDesktopRecords,
  desktopHistory,
  followPreferences,
  hasStorageWarning,
  readDesktopGuided,
  readGeometry,
  readPreferences,
  readWallpaperOptions,
  readWallpaperView,
  reducesMotion,
  subscribeToStorage,
  takeArrival,
  writeDesktopGuided,
  writeGeometry,
  writePreferences,
  writeWallpaperOptions,
  writeWallpaperView,
  type Preferences,
} from './storage';
import {
  applyTheme,
  isDarkNow,
  resolveTheme,
  subscribeToDaylight,
} from './theme';
import { Wallpaper } from './Wallpaper';
import { WindowFrame, type Operation } from './WindowFrame';
import { focusLoadedApp, focusWindow } from './windowFocus';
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
        <FocusOnLoad />
      </Suspense>
    );
  };
}
function FocusOnLoad() {
  useLayoutEffect(focusLoadedApp, []);
  return null;
}
const Portfolio = lazyWindow(() => import('../portfolio/Portfolio'));
const Terminal = lazyWindow(() => import('../terminal/Terminal'));
const Architecture = lazyWindow(() => import('./Architecture'));
const FileExplorer = lazyWindow(async () => ({
  default: (await import('./FileApps')).FileExplorer,
}));
const TextEditor = lazyWindow(async () => ({
  default: (await import('./FileApps')).TextEditor,
}));
// Lettering doubles on an unscaled 4K screen or a TV, and windows with it.
const far = matchMedia('(min-width: 3000px) and (min-height: 1600px)').matches;
const twice = ({ x = 0, y = 0, width, height }: Partial<Bounds> & Size) => ({
  x: 2 * x,
  y: 2 * y,
  width: 2 * width,
  height: 2 * height,
});
const apps = far
  ? catalog.map((app) => ({
      ...app,
      initial: twice(app.initial),
      minimum: twice(app.minimum),
    }))
  : catalog;
const runtime = createWindowRuntime(apps);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
function subscribeToMotion(listener: () => void) {
  reducedMotion.addEventListener('change', listener);
  return () => reducedMotion.removeEventListener('change', listener);
}
const touchPointer = matchMedia('(pointer: coarse)');
// The launcher then has room for Start here above the apps.
const tallScreen = matchMedia('(min-height: 481px), (max-width: 549px)');
function subscribeToHeight(listener: () => void) {
  tallScreen.addEventListener('change', listener);
  return () => tallScreen.removeEventListener('change', listener);
}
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

// Only an address that was typed or followed makes an entry without a state.
// Marking it tells such a visit from a later return to it.
function claimEntry() {
  if (!history.state) history.replaceState({ portfolioApp: '' }, '');
}

const emptyTitle = document.title;
function showAddress(address: string) {
  // An address that opened nothing stays until there is something to show.
  if (location.hash === address || (!address && !readLink(location.hash)))
    return;
  try {
    history.replaceState(
      history.state,
      '',
      location.pathname + location.search + address,
    );
  } catch {
    // Browsers limit how often an address can change. The next change retries.
  }
}

// Set while the page itself goes back. What is on screen is already right, so
// only the address of the entry has to follow it.
let returning = false;
function goBack() {
  returning = true;
  history.back();
}

const isRunning = (id: string) =>
  runtime.getState().some((win) => win.id === id);

function setMobileHistory(id: string) {
  const { portfolioApp, below, picture } = history.state ?? {};
  // An open picture keeps the last entry until it closes.
  if (picture || portfolioApp === id) return;
  if (portfolioApp) {
    // The app a visitor arrived at has its own entry to return to.
    if (below === id) goBack();
    else history.replaceState({ portfolioApp: id, below }, '');
    return;
  }
  const { href } = location;
  let linked: string | undefined = readLink(location.hash)?.app;
  if (linked && (linked === id || !isRunning(linked))) {
    // Two entries for one app would make Back seem to do nothing, and an entry
    // for a closed one would open it again.
    linked = undefined;
    showAddress('');
  }
  history.pushState({ portfolioApp: id, below: linked }, '', href);
}

function PortfolioLinks({
  menu = false,
  launch,
}: {
  menu?: boolean;
  launch: (id: string) => void;
}) {
  return (
    <nav aria-label={menu ? 'Portfolio links' : 'Quick links'}>
      <button onClick={() => launch('profile')}>Profile</button>
      <button onClick={() => launch('projects')}>Projects</button>
      {menu && (
        <a href="/about/" target="_blank" rel="noopener noreferrer">
          Profile web page (new tab)
        </a>
      )}
      <a
        href="https://github.com/essarebano"
        target="_blank"
        rel="noopener noreferrer"
      >
        GitHub (new tab)
      </a>
    </nav>
  );
}

// Part of the wallpaper. Windows cover it and nothing about it is saved.
function StartCard({ launch }: { launch: (id: string) => void }) {
  return (
    <section className="desk-start" aria-labelledby="start-here">
      <h2 id="start-here">Start here</h2>
      <div>
        <Button tone="primary" onClick={() => launch('profile')}>
          View profile
        </Button>
        <Button onClick={() => launch('projects')}>See projects</Button>
      </div>
      <p id="about-terminal">
        <strong>Terminal</strong> answers questions about the work.
      </p>
      <p id="about-architecture">
        <strong>Architecture</strong> shows how this site is built.
      </p>
    </section>
  );
}

/** Two tips for real windows, one at a time, until they are done or closed. */
function DesktopTip({
  windows,
  searched,
  close,
}: {
  windows: readonly AppWindow[];
  searched: boolean;
  close: () => void;
}) {
  const [arranged, setArranged] = useState(false);
  const arranging = windows.some((win) => win.snapped || win.maximized);
  if (arranging && !arranged) setArranged(true);
  useEffect(() => {
    if (searched) close();
  }, [searched, close]);
  return (
    <aside className="desk-tip" aria-label="Desktop tips">
      <p aria-live="polite">
        {arranged
          ? touchPointer.matches
            ? 'Commands, in the menu bar, finds any app, window or document.'
            : 'Press Ctrl or Cmd+K to find any app, window or document.'
          : 'Drag a window’s title to the side of the screen to fill that half.'}
      </p>
      <button aria-label="Close tips" title="Close tips" onClick={close}>
        ×
      </button>
    </aside>
  );
}

const titleOf = (id: string) => apps.find((app) => app.id === id)?.title;

// A hidden or removed control can still be what the page last had in focus.
function focusIsVisible() {
  const focused = document.activeElement;
  return focused !== document.body && Boolean(focused?.getClientRects().length);
}

// Asks before the editor drops text. Escape and Back keep it.
function DiscardDialog({
  keep,
  discard,
  closed,
}: {
  keep: () => void;
  discard: () => void;
  closed: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => dialog.current?.showModal(), []);
  function choose(action: () => void) {
    dialog.current?.close();
    action();
  }
  return (
    <dialog
      ref={dialog}
      className="desk-dialog"
      aria-labelledby="discard-title"
      aria-describedby="discard-lost"
      onClose={closed}
    >
      <h2 id="discard-title">Discard unsaved changes?</h2>
      <p id="discard-lost">
        Text editor has changes that aren’t saved. You can’t get them back.
      </p>
      <footer>
        <Button onClick={() => choose(keep)}>Keep editing</Button>
        <Button tone="danger" onClick={() => choose(discard)}>
          Discard changes
        </Button>
      </footer>
    </dialog>
  );
}

// Menu alternatives for dragging, snapping and double-clicking the title.
function WindowActions({
  win,
  title,
  adjust,
  arranged,
}: {
  win: AppWindow;
  title?: string;
  adjust: (operation: Operation) => void;
  arranged: () => void;
}) {
  function snap(target: SnapTarget) {
    runtime.snap(win.id, target);
    arranged();
  }
  return (
    <div role="group" aria-label={title}>
      {!win.maximized && (
        <>
          <button onClick={() => adjust('move')}>Move window…</button>
          <button onClick={() => adjust('resize')}>Resize window…</button>
        </>
      )}
      <button onClick={() => snap('left')}>Snap to left half</button>
      <button onClick={() => snap('right')}>Snap to right half</button>
      {!win.maximized && (
        <button onClick={() => snap('full')}>Maximize window</button>
      )}
      {(win.maximized || win.snapped) && (
        <button
          onClick={() => {
            runtime.restore(win.id);
            arranged();
          }}
        >
          Restore size
        </button>
      )}
    </div>
  );
}

function Desktop() {
  const [demoRequest, setDemoRequest] = useState(0);
  const [architecture, setArchitecture] = useState<{
    request: number;
    doc: DocumentId;
  }>({ request: 0, doc: 'overview' });
  const [link, setLink] = useState(() => readLink(location.hash));
  // Counts moves through history. Each entry can hold an older address.
  const [entry, setEntry] = useState(0);
  const windows = useSyncExternalStore(runtime.subscribe, runtime.getState);
  const warning = useSyncExternalStore(subscribeToStorage, hasStorageWarning);
  const active = activeWindow(windows);
  const [preferences, setPreferences] = useState(readPreferences);
  useEffect(() => followPreferences(setPreferences), []);
  // The office dissolved into this page. Links from here open at once.
  useEffect(() => setDissolve(false), []);
  const dark = useSyncExternalStore(subscribeToDaylight, isDarkNow);
  const theme = resolveTheme(preferences.theme, dark);
  useLayoutEffect(() => applyTheme(theme), [theme]);
  const [wallpaper, setWallpaper] = useState(readWallpaperView);
  const [scene, setScene] = useState(readWallpaperOptions);
  const [arrived] = useState(takeArrival);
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
  // Closing the editor keeps these files, but leaving the page loses them.
  const sessionFiles = useRef(false);
  const resetInProgress = useRef(false);
  const [resetting, setResetting] = useState(false);
  const [notice, setNotice] = useState('');
  const [discarding, setDiscarding] = useState<{ proceed: () => void }>();
  const [palette, setPalette] = useState(false);
  const [guided, setGuided] = useState(readDesktopGuided);
  const [searched, setSearched] = useState(false);
  const endTips = useCallback(() => {
    writeDesktopGuided();
    setGuided(true);
  }, []);
  const [focusRequest, setFocusRequest] = useState<{
    id: string;
    source?: DOMRect;
  }>();
  const [adjusting, setAdjusting] = useState<{
    id: string;
    operation: Operation;
  }>();
  const [booting, setBooting] = useState(() => !reduceMotion && !hasBooted());
  const [compact, setCompact] = useState(compactLayout.matches);
  const [keyboardViewport, setKeyboardViewport] = useState(false);
  const tall = useSyncExternalStore(
    subscribeToHeight,
    () => tallScreen.matches,
  );
  const startFirst = compact && tall;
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
  const unplaced = useRef(new Set<string>());
  const focusBefore = useRef<Element | null>(null);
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
    if (!focusRequest) return;
    const target = document.getElementById(focusRequest.id);
    if (target?.matches('.desk-frame')) focusWindow(target);
    else {
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: 'nearest' });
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
  }, [booting]);

  // Apps opened full screen get their place once there is room to float.
  useLayoutEffect(() => {
    const waiting = unplaced.current;
    if (fullScreen || !area.width || !waiting.size) return;
    const placed: Bounds[] = [];
    const late: AppManifest[] = [];
    for (const win of runtime.getState()) {
      const app = apps.find((app) => app.id === win.id)!;
      if (waiting.has(win.id)) late.push(app);
      else placed.push(shownBounds(win, app.minimum, area));
    }
    for (const app of late) {
      const bounds = placeWindow(app, placed, area);
      runtime.place(app.id, bounds, area);
      placed.push(bounds);
    }
    // Dragging the browser wider passes many sizes. Only the last one counts.
    const settled = window.setTimeout(() => waiting.clear(), 500);
    return () => window.clearTimeout(settled);
  }, [fullScreen, area]);

  // Each layout leaves out some controls, and one of them can have had focus.
  useLayoutEffect(() => {
    if (
      !focusBefore.current ||
      focusBefore.current === document.body ||
      focusIsVisible()
    )
      return;
    const last = windows.at(-1)?.id ?? 'terminal';
    focusElement(active ? 'window-' + active.id : 'launch-' + last);
  }, [fullScreen]);

  // A window needs the measured stage for its first position.
  const measured = area.width > 0;
  useLayoutEffect(() => {
    if (!link || booting || !measured) return;
    setLink(undefined);
    if (link.doc) showDocument(link.doc);
    openApp(link.app);
  }, [link, booting, measured]);

  const address = active ? linkTo(active.id, architecture.doc) : '';
  const shownAddress = useRef(address);
  useEffect(() => {
    shownAddress.current = address;
    if (link) return;
    document.title = active
      ? titleOf(active.id) + ' · Essa’s desktop'
      : emptyTitle;
    showAddress(address);
  }, [link, address, entry]);

  useEffect(() => {
    claimEntry();
    // A refresh closed the picture that this entry was for.
    if (history.state.picture) goBack();
    function navigate(event: PopStateEvent) {
      // Nothing behind an open dialog can take focus.
      document.querySelector<HTMLDialogElement>('dialog[open]')?.close();
      setEntry((count) => count + 1);
      if (!event.state) {
        claimEntry();
        staleAppEntry.current = false;
      }
      if (event.state?.picture) {
        // Forward does not open a closed picture again.
        goBack();
        return;
      }
      if (returning) {
        returning = false;
        return;
      }
      const next = readLink(location.hash);
      if (next) {
        // Back from a picture finds its app already open, at the same place.
        if (location.hash === shownAddress.current)
          focusElement('window-' + next.app);
        else setLink(next);
        return;
      }
      // History can bring forward an app that is still running.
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

  // The first press of a double-click can open a window and move focus into it.
  // The second lands on the desktop or a taskbar button, and must leave it there.
  function keepFocus(event: MouseEvent<HTMLElement>) {
    const { currentTarget, target } = event;
    if (
      event.detail > 1 &&
      active &&
      (target === currentTarget ||
        (target as Element).closest('.desk-status button'))
    )
      event.preventDefault();
  }

  function launch(id: string, button?: HTMLButtonElement) {
    if (compact) setMobileHistory(id);
    openApp(id, button);
  }

  function openApp(id: string, button?: HTMLButtonElement) {
    staleAppEntry.current = false;
    setNotice('');
    const source = button?.querySelector('svg')?.getBoundingClientRect();
    const saved = readGeometry(id);
    if (fullScreen && !saved && !runtime.getState().some((w) => w.id === id))
      unplaced.current.add(id);
    runtime.launch(id, saved ?? firstBounds(id));
    focusElement('window-' + id, source);
  }

  function firstBounds(id: string) {
    const app = apps.find((app) => app.id === id);
    if (!app || fullScreen) return;
    const open = runtime
      .getState()
      .filter((win) => !win.minimized)
      .map((win) => {
        const { minimum } = apps.find((app) => app.id === win.id)!;
        return shownBounds(win, minimum, area);
      });
    return placeWindow(app, open, area);
  }

  function showDocument(doc: DocumentId) {
    setArchitecture(({ request }) => ({ request: request + 1, doc }));
  }

  function openArchitecture(doc: DocumentId) {
    showDocument(doc);
    launch('architecture');
  }

  function home() {
    showLauncher();
    if (history.state?.portfolioApp) goBack();
  }

  // Runs the action now, or after the visitor agrees to lose unsaved text.
  function unlessUnsaved(action: () => void) {
    if (!editorDirty.current) {
      action();
      return;
    }
    setDiscarding({
      proceed() {
        editorDirty.current = false;
        action();
      },
    });
  }

  function openFile(request: FileRequest) {
    if (editorBusy.current || resetInProgress.current) return;
    unlessUnsaved(() => {
      setEditor({ id: ++editorSequence.current, request });
      launch('editor');
    });
  }

  async function clearFiles() {
    resetInProgress.current = true;
    setResetting(true);
    try {
      const update = await guestFiles.resetGuest();
      editorDirty.current = false;
      sessionFiles.current = false;
      return update.persistence;
    } catch {
      return;
    } finally {
      resetInProgress.current = false;
      setResetting(false);
    }
  }

  function closeWindows() {
    for (const win of runtime.getState()) runtime.close(win.id);
    setEditor(undefined);
    setAdjusting(undefined);
    setDemoRequest(0);
    showDocument('overview');
    if (compact && history.state?.portfolioApp) goBack();
  }

  function closeAll() {
    if (editorBusy.current || resetInProgress.current) return;
    const id = active?.id ?? windows.at(-1)?.id;
    unlessUnsaved(() => {
      closeWindows();
      focusElement('launch-' + id);
    });
  }

  async function resetDesktop() {
    if (editorBusy.current || resetInProgress.current)
      return 'A file operation is running. Try again when it finishes.';
    const files = await clearFiles();
    if (!files) return 'Nothing was reset. Your files could not be cleared.';
    closeWindows();
    const records = clearDesktopRecords();
    setPreferences(readPreferences());
    setWallpaper(readWallpaperView());
    setScene(readWallpaperOptions());
    setGuided(readDesktopGuided());
    setSearched(false);
    setNotice(
      records && files === 'durable'
        ? 'Desktop reset.'
        : 'Some saved data could not be cleared. To remove it, clear this site’s data in your browser.',
    );
    focusElement('launch-settings');
    return '';
  }

  useEffect(() => {
    function protectDraft(event: BeforeUnloadEvent) {
      if (
        editorDirty.current ||
        editorBusy.current ||
        sessionFiles.current ||
        resetInProgress.current
      )
        event.preventDefault();
    }
    window.addEventListener('beforeunload', protectDraft);
    return () => window.removeEventListener('beforeunload', protectDraft);
  }, []);

  useEffect(() => {
    if (booting) return;
    function openByKey(event: KeyboardEvent) {
      if (!isPaletteKey(event)) return;
      event.preventDefault();
      // An open question or picture keeps the keyboard until it is answered.
      if (!document.querySelector('dialog[open]')) openPalette();
    }
    window.addEventListener('keydown', openByKey);
    return () => window.removeEventListener('keydown', openByKey);
  }, [booting]);

  function openPalette() {
    // An open menu gives focus back first, so closing the palette can too.
    document
      .querySelector<HTMLElement>('.menu-panel:popover-open')
      ?.hidePopover();
    setPalette(true);
    setSearched(true);
  }

  function commands(): Command[] {
    const running = apps.flatMap(({ id, title }) => {
      const win = windows.find((win) => win.id === id);
      return win ? [{ id, title, minimized: win.minimized }] : [];
    });
    return [
      ...running.map(({ id, title, minimized }) => ({
        group: 'Open windows',
        label: title,
        note: minimized ? 'Minimized' : 'Open',
        run: () => launch(id),
      })),
      ...(running.length
        ? [{ group: 'Open windows', label: 'Close all windows', run: closeAll }]
        : []),
      ...apps
        .filter(({ id }) => !running.some((win) => win.id === id))
        .map(({ id, title }) => ({
          group: 'Apps',
          label: title,
          run: () => launch(id),
        })),
      ...themes.map(([theme, text]) => ({
        group: 'Theme',
        label: text + ' theme',
        note: theme === preferences.theme ? 'Current' : undefined,
        run: () => changePreferences({ theme }),
      })),
      ...(compact ? [] : layouts).map(([layout, text]) => ({
        group: 'Window layout',
        label: text + ' layout',
        note: layout === preferences.layout ? 'Current' : undefined,
        run: () => changePreferences({ layout }),
      })),
      {
        group: 'Settings',
        label: 'Reduce motion',
        note: !reduceMotion
          ? 'Off'
          : heldBySystem
            ? 'On, set by your device'
            : 'On',
        // Turning it off also overrides the device.
        run: () =>
          changePreferences({
            reduceMotion: !reduceMotion,
            animate: reduceMotion && systemReduced,
          }),
      },
      {
        group: 'Settings',
        label: 'Reset this desktop…',
        run: () => {
          launch('settings');
          focusElement('reset-desktop');
        },
      },
      ...[
        {
          label: 'Source on GitHub',
          href: 'https://github.com/essarebano/essarebano.github.io',
        },
        { label: 'Storybook', href: '/storybook/' },
        ...['profile', 'projects', 'terminal'].map((id) =>
          recoveryLink(id, false)!,
        ),
      ].map(({ label, href }) => ({
        group: 'Links',
        label: label + ' (new tab)',
        href,
        newTab: true,
      })),
      { group: 'Links', label: 'Back to office', href: '/' },
      ...documentIds.map((doc) => ({
        group: 'Architecture documents',
        label: documents[doc],
        run: () => openArchitecture(doc),
      })),
    ];
  }

  function stop(id: string, close: boolean) {
    if (close && id === 'editor') {
      if (editorBusy.current || resetInProgress.current) return;
      if (editorDirty.current) {
        unlessUnsaved(() => stop(id, true));
        return;
      }
      setEditor(undefined);
    }
    if (close && id === 'terminal') setDemoRequest(0);
    if (close && id === 'architecture') showDocument('overview');
    if (close) runtime.close(id);
    else runtime.minimize(id);
    const next = activeWindow();
    if (compact) {
      if (next) setMobileHistory(next.id);
      else if (history.state?.portfolioApp) goBack();
    }
    focusElement(next ? 'window-' + next.id : 'launch-' + id);
  }

  function save(id: string) {
    const win = runtime.getState().find((w) => w.id === id);
    if (win) writeGeometry(id, win.bounds);
  }

  function changePreferences(change: Partial<Preferences>) {
    setPreferences(writePreferences(change));
  }

  // On phones the menu bar is also the title bar of the open app.
  const app = compact ? apps.find((app) => app.id === active?.id) : undefined;

  if (booting) {
    return (
      <main className="desk desk-boot" data-theme={theme}>
        <div className="desk-boot-panel">
          <img src="/favicon.svg" alt="" width="64" height="64" />
          <h1>Essa’s desktop</h1>
          <button
            className="action"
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
      data-theme={theme}
      data-motion={reduceMotion ? 'reduced' : undefined}
      data-compact={compact || undefined}
      data-keyboard-viewport={keyboardViewport || undefined}
      ref={desktop}
    >
      <header className="desk-menu" data-app={app ? '' : undefined}>
        {app && (
          <>
            <button className="action" onClick={home}>
              Home
            </button>
            <Menu label={app.title + ' menu'} icon={app.title}>
              <button onClick={() => stop(app.id, true)}>
                Close {app.title}
              </button>
            </Menu>
          </>
        )}
        <Menu
          label="About Portfolio OS"
          icon={
            <img
              className="desk-mark"
              src="/favicon.svg"
              alt=""
              width="32"
              height="32"
            />
          }
        >
          <p>
            <strong>Portfolio OS · v{version}</strong>
          </p>
          <p>
            Essa’s interactive portfolio runs in your browser. Refresh keeps the
            app in front and closes the rest.
          </p>
          <button disabled={!windows.length} onClick={closeAll}>
            Close all windows
          </button>
          <button onClick={() => launch('architecture')}>Architecture</button>
          <a href="/storybook/" target="_blank" rel="noopener">
            Storybook (new tab)
          </a>
          <a href="/">Back to office</a>
        </Menu>
        <h1>Essa’s desktop</h1>
        <Menu label="Portfolio">
          <PortfolioLinks menu launch={launch} />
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
                {titleOf(win.id)}
              </button>
            ))}
            <button disabled={!active} onClick={showLauncher}>
              Show desktop
            </button>
            {active && !tiled && (
              <WindowActions
                win={active}
                title={titleOf(active.id)}
                adjust={(operation) =>
                  setAdjusting({ id: active.id, operation })
                }
                arranged={() => focusElement('window-' + active.id)}
              />
            )}
          </Menu>
        )}
        <Menu label="View">
          <MenuOptions
            label="Appearance"
            options={themes}
            value={preferences.theme}
            onChange={(theme) => changePreferences({ theme })}
          />
          {!fullScreen && (
            <MenuOptions
              label="Windows"
              options={layouts}
              value={preferences.layout}
              onChange={(layout) => changePreferences({ layout })}
            />
          )}
        </Menu>
        <PaletteButton open={openPalette} />
        <DesktopClock />
      </header>
      <div className="desk-area" ref={stage} onMouseDown={keepFocus}>
        <Wallpaper
          theme={theme}
          view={wallpaper}
          options={scene}
          reduced={reduceMotion}
          arrived={arrived}
          covered={Boolean(
            active && (singleWindow || (active.maximized && !tiled)),
          )}
        />
        <div className="desk-home" inert={Boolean(active)}>
          {startFirst && <StartCard launch={launch} />}
          <nav className="desk-launcher" aria-label="Applications">
            {apps.map((app) => (
              <Shortcut
                key={app.id}
                id={'launch-' + app.id}
                label={app.title}
                icon={<Icon name={app.id} />}
                aria-describedby={
                  app.id === 'terminal' || app.id === 'architecture'
                    ? 'about-' + app.id
                    : undefined
                }
                onClick={(event) => launch(app.id, event.currentTarget)}
              />
            ))}
          </nav>
          {!startFirst && <StartCard launch={launch} />}
        </div>
        {!guided && active && !fullScreen && !tiled && (
          <DesktopTip windows={windows} searched={searched} close={endTips} />
        )}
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
                  onArchitecture={openArchitecture}
                  onProjects={() => launch('projects')}
                  onTerminal={() => launch('terminal')}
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
                  onTrace={() => openArchitecture('file')}
                  historyStore={desktopHistory}
                  active={!win.minimized && active?.id === win.id}
                  reduced={reduceMotion}
                />
              );
              break;
            case 'architecture':
              content = (
                <Architecture
                  title={app.title}
                  selection={architecture.doc}
                  request={architecture.request}
                  select={(doc) =>
                    setArchitecture((last) => ({ ...last, doc }))
                  }
                />
              );
              break;
            case 'files':
              content = <FileExplorer title={app.title} open={openFile} />;
              break;
            case 'editor':
              content = (
                <TextEditor
                  key={editor?.id ?? 0}
                  title={app.title}
                  request={editor?.request}
                  resetting={resetting}
                  active={!win.minimized && active?.id === win.id}
                  changed={(dirty) => {
                    editorDirty.current = dirty;
                  }}
                  savedForSession={() => {
                    sessionFiles.current = true;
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
                  reset={resetDesktop}
                  unsaved={() => editorDirty.current}
                  resetting={resetting}
                  change={changePreferences}
                  wallpaper={wallpaper}
                  changeWallpaper={(view) => {
                    writeWallpaperView(view);
                    setWallpaper(view);
                  }}
                  options={scene}
                  changeOptions={(change) =>
                    setScene(writeWallpaperOptions(change))
                  }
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
              keyboard={keyboardViewport}
              hasHome={compact}
              active={active?.id === win.id}
              tile={tiles?.get(win.id)}
              obscured={singleWindow && active?.id !== win.id && !win.minimized}
              reduced={reduceMotion}
              panel={adjusting?.id === win.id ? adjusting.operation : undefined}
              setPanel={(operation) =>
                setAdjusting(operation && { id: win.id, operation })
              }
              source={
                focusRequest?.id === 'window-' + win.id
                  ? focusRequest.source
                  : undefined
              }
              focus={() => runtime.focus(win.id)}
              stop={(close) => stop(win.id, close)}
              maximize={() => runtime.maximize(win.id)}
              snap={(target) => runtime.snap(win.id, target)}
              place={(bounds, exact) =>
                runtime.place(win.id, bounds, exact ? undefined : area)
              }
              save={() => save(win.id)}
            >
              {content}
            </WindowFrame>
          );
        })}
      </div>
      {(showSwitcher || warning || notice) && (
        <footer className="desk-status" onMouseDown={keepFocus}>
          {showSwitcher && heldBySystem && !windows.length && (
            <button onClick={() => launch('settings')}>Motion is off</button>
          )}
          {showSwitcher && (
            <>
              <span data-empty={!windows.length || undefined}>
                {windows.length === 0
                  ? 'No open windows'
                  : windows.length +
                    (windows.length === 1 ? ' window' : ' windows')}
              </span>
              {(fullScreen || !windows.length) && (
                <PortfolioLinks launch={launch} />
              )}
              {apps.map((app) => {
                // The launcher above a full-screen switcher has these icons.
                if (fullScreen || !windows.length) return null;
                const win = windows.find((window) => window.id === app.id);
                const current = active?.id === app.id;
                const action = !win
                  ? 'Open'
                  : win.minimized
                    ? 'Restore'
                    : current
                      ? 'Minimize'
                      : 'Focus';
                return (
                  <Shortcut
                    key={app.id}
                    id={'switch-' + app.id}
                    action={action}
                    label={app.title}
                    icon={<Icon name={app.id} />}
                    aria-current={current || undefined}
                    onClick={(event) => {
                      if (!current) launch(app.id, event.currentTarget);
                      // A double-click that opened the app must not hide it.
                      else if (event.detail < 2) stop(app.id, false);
                    }}
                  />
                );
              })}
            </>
          )}
          <span role="status" className="desk-notice">
            {notice}
          </span>
          {warning && (
            <span role="status" className="desk-notice">
              Local storage failed. Some changes last for this session only.
            </span>
          )}
        </footer>
      )}
      {palette && (
        <Palette commands={commands()} closed={() => setPalette(false)} />
      )}
      {discarding && (
        <DiscardDialog
          keep={() => launch('editor')}
          discard={discarding.proceed}
          closed={() => {
            setDiscarding(undefined);
            // Rotating the device can take away the button that asked.
            if (!focusIsVisible()) focusElement('window-editor');
          }}
        />
      )}
    </main>
  );
}
createRoot(document.getElementById('root')!).render(<Desktop />);
