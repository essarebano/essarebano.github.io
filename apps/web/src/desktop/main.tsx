import { Icon, Shortcut } from '@portfolio/ui';
import {
  type MouseEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { createRoot } from 'react-dom/client';
import {
  placeWindow,
  shownBounds,
  tileWindows,
  type AppManifest,
  type Bounds,
} from '@portfolio/runtime';
import { setDissolve } from '../dissolve';
import { reducedMotion, useMedia } from '../media';
import { goBack, setMobileHistory, useAddress } from './address';
import { AppContent, type Host } from './AppContent';
import { recoveryLink } from './apps';
import { listCommands } from './commands';
import { MenuBar, StatusBar } from './DesktopBars';
import { DesktopTip, DiscardDialog, StartCard, Startup } from './DesktopParts';
import type { DocumentId } from './documents';
import type { FileRequest } from './FileApps';
import { isPaletteKey, Palette } from './Palette';
import { activeWindow, apps, isRunning, runtime } from './session';
import {
  clearDesktopRecords,
  followPreferences,
  hasBooted,
  hasStorageWarning,
  markBooted,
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
import { useEditor } from './useEditor';
import { useViewport } from './useViewport';
import { Wallpaper } from './Wallpaper';
import { WindowFrame, type Operation } from './WindowFrame';
import { focusWindow } from './windowFocus';
import './desktop.css';

// The launcher then has room for Start here above the apps.
const tallScreen = matchMedia('(min-height: 481px), (max-width: 549px)');

// The office asks for this when it could not mark the startup as done.
const fromOffice = location.hash === '#office';

// A hidden or removed control can still be what the page last had in focus.
function focusIsVisible() {
  const focused = document.activeElement;
  return focused !== document.body && Boolean(focused?.getClientRects().length);
}

function Desktop() {
  const [demoRequest, setDemoRequest] = useState(0);
  const [architecture, setArchitecture] = useState<{
    request: number;
    doc: DocumentId;
  }>({ request: 0, doc: 'overview' });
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
  const systemReduced = useMedia(reducedMotion);
  const reduceMotion = reducesMotion(preferences, systemReduced);
  // Without this note, a still desktop looks broken.
  const heldBySystem = reduceMotion && !preferences.reduceMotion;
  const editor = useEditor();
  const [notice, setNotice] = useState('');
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
  const [booting, setBooting] = useState(
    () => !reduceMotion && !fromOffice && !hasBooted(),
  );
  const { desktop, stage, focusBefore, compact, keyboardViewport, area } =
    useViewport(!booting);
  const startFirst = useMedia(tallScreen) && compact;
  const fullScreen = compact || keyboardViewport;
  const showSwitcher = !fullScreen || !active;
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
  const unplaced = useRef(new Set<string>());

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
      markBooted();
      return;
    }
    const finish = () => {
      const keepFocus = document.activeElement?.closest('.desk-boot');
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

  const { link, takeLink, renewEntry } = useAddress({
    active: active?.id,
    doc: architecture.doc,
    focusElement,
    showLauncher,
  });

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
    takeLink();
    if (link.doc) showDocument(link.doc);
    openApp(link.app);
  }, [link, booting, measured]);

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
    renewEntry();
    setNotice('');
    const source = button?.querySelector('svg')?.getBoundingClientRect();
    const saved = readGeometry(id);
    if (fullScreen && !saved && !isRunning(id)) unplaced.current.add(id);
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

  function openFile(request: FileRequest) {
    if (editor.isBusy()) return;
    editor.unlessUnsaved(() => {
      editor.show(request);
      launch('editor');
    });
  }

  function closeWindows() {
    for (const win of runtime.getState()) runtime.close(win.id);
    editor.empty();
    setAdjusting(undefined);
    setDemoRequest(0);
    showDocument('overview');
    if (compact && history.state?.portfolioApp) goBack();
  }

  function closeAll() {
    if (editor.isBusy()) return;
    const id = active?.id ?? windows.at(-1)?.id;
    editor.unlessUnsaved(() => {
      closeWindows();
      focusElement('launch-' + id);
    });
  }

  async function resetDesktop() {
    if (editor.isBusy())
      return 'A file operation is running. Try again when it finishes.';
    const files = await editor.clearFiles();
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

  function openReset() {
    launch('settings');
    focusElement('reset-desktop');
  }

  function stop(id: string, close: boolean) {
    if (close && id === 'editor') {
      if (editor.isBusy()) return;
      if (editor.isDirty()) {
        editor.unlessUnsaved(() => stop(id, true));
        return;
      }
      editor.empty();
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

  if (booting)
    return (
      <Startup
        theme={theme}
        skip={() => {
          setBooting(false);
          focusElement('launch-terminal');
        }}
      />
    );

  const host: Host = {
    launch,
    tryDemo() {
      setDemoRequest((value) => value + 1);
      launch('terminal');
    },
    demoRequest,
    architecture,
    selectDocument: (doc) => setArchitecture((last) => ({ ...last, doc })),
    openArchitecture,
    openFile,
    editor,
    settings: {
      systemReduced,
      preferences,
      change: changePreferences,
      wallpaper,
      changeWallpaper(view) {
        writeWallpaperView(view);
        setWallpaper(view);
      },
      options: scene,
      changeOptions: (change) => setScene(writeWallpaperOptions(change)),
      reset: resetDesktop,
      resetting: editor.resetting,
      unsaved: editor.isDirty,
    },
    reduceMotion,
  };
  const inFront = (action: (id: string) => void) => () => {
    if (!active) return;
    action(active.id);
    focusElement('window-' + active.id);
  };

  return (
    <main
      className="desk"
      data-theme={theme}
      data-motion={reduceMotion ? 'reduced' : undefined}
      data-compact={compact || undefined}
      data-keyboard-viewport={keyboardViewport || undefined}
      ref={desktop}
    >
      <MenuBar
        windows={windows}
        active={active}
        compact={compact}
        fullScreen={fullScreen}
        preferences={preferences}
        change={changePreferences}
        launch={launch}
        home={home}
        close={(id) => stop(id, true)}
        closeAll={closeAll}
        showDesktop={showLauncher}
        adjust={(operation) =>
          active && setAdjusting({ id: active.id, operation })
        }
        snap={(target) => inFront((id) => runtime.snap(id, target))()}
        restore={inFront(runtime.restore)}
        search={openPalette}
      />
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
              <AppContent
                id={app.id}
                title={app.title}
                active={!win.minimized && active?.id === win.id}
                host={host}
              />
            </WindowFrame>
          );
        })}
      </div>
      {(showSwitcher || warning || notice) && (
        <StatusBar
          windows={windows}
          active={active}
          switcher={showSwitcher}
          fullScreen={fullScreen}
          motionHeld={heldBySystem}
          notice={notice}
          warning={warning}
          launch={launch}
          minimize={(id) => stop(id, false)}
          onMouseDown={keepFocus}
        />
      )}
      {palette && (
        <Palette
          commands={listCommands({
            windows,
            preferences,
            compact,
            reduceMotion,
            systemReduced,
            launch,
            closeAll,
            openArchitecture,
            openReset,
            changePreferences,
          })}
          closed={() => setPalette(false)}
        />
      )}
      {editor.discarding && (
        <DiscardDialog
          keep={() => launch('editor')}
          discard={editor.discarding.proceed}
          closed={() => {
            editor.decided();
            // Rotating the device can take away the button that asked.
            if (!focusIsVisible()) focusElement('window-editor');
          }}
        />
      )}
    </main>
  );
}
createRoot(document.getElementById('root')!).render(<Desktop />);
