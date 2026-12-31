import { Icon, Menu, MenuOptions, Shortcut } from '@portfolio/ui';
import type { AppWindow, SnapTarget } from '@portfolio/runtime';
import type { MouseEvent } from 'react';
import { version } from '../../../../package.json';
import { apps, titleOf } from './apps';
import { DesktopClock } from './DesktopClock';
import { PortfolioLinks, WindowActions } from './DesktopParts';
import { PaletteButton } from './Palette';
import { layouts, themes } from './Settings';
import type { Preferences } from './storage';
import type { Operation } from './WindowFrame';

// The bars above and below the windows. Like DesktopParts, they only get data
// and callbacks, so the catalog can show them.

type OpenWindow = Pick<AppWindow, 'id' | 'minimized' | 'maximized' | 'snapped'>;

/** The menu bar. On a phone it is also the title bar of the open app. */
export function MenuBar({
  windows,
  active,
  compact,
  fullScreen,
  preferences,
  change,
  launch,
  home,
  close,
  closeAll,
  showDesktop,
  adjust,
  snap,
  restore,
  search,
}: {
  /** The open windows, from back to front */
  windows: readonly OpenWindow[];
  /** The window in front */
  active?: OpenWindow;
  /** Names the open app and adds the Home button. */
  compact: boolean;
  /** One app fills the screen, so there is no window to arrange. */
  fullScreen: boolean;
  /** The current theme and layout */
  preferences: Pick<Preferences, 'theme' | 'layout'>;
  /** Saves another theme or layout. */
  change: (change: Partial<Preferences>) => void;
  /** Opens the app with this id. */
  launch: (id: string) => void;
  /** Goes back to the launcher of a phone. */
  home: () => void;
  /** Closes one app. */
  close: (id: string) => void;
  /** Closes every app. */
  closeAll: () => void;
  /** Minimizes every window. */
  showDesktop: () => void;
  /** Shows the buttons that move or resize the window in front. */
  adjust: (operation: Operation) => void;
  /** Fills one half, or all of the space. */
  snap: (target: SnapTarget) => void;
  /** Returns to the size before it was snapped or maximized. */
  restore: () => void;
  /** Shows the command palette. */
  search: () => void;
}) {
  const tiled = preferences.layout === 'tiled' && !fullScreen;
  const app = compact ? apps.find((app) => app.id === active?.id) : undefined;
  return (
    <header className="desk-menu" data-app={app ? '' : undefined}>
      {app && (
        <>
          <button className="action" onClick={home}>
            Home
          </button>
          <Menu label={app.title + ' menu'} icon={app.title}>
            <button onClick={() => close(app.id)}>Close {app.title}</button>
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
          <button disabled={!active} onClick={showDesktop}>
            Show desktop
          </button>
          {active && !tiled && (
            <WindowActions
              win={active}
              title={titleOf(active.id)}
              adjust={adjust}
              snap={snap}
              restore={restore}
            />
          )}
        </Menu>
      )}
      <Menu label="View">
        <MenuOptions
          label="Appearance"
          options={themes}
          value={preferences.theme}
          onChange={(theme) => change({ theme })}
        />
        {!fullScreen && (
          <MenuOptions
            label="Windows"
            options={layouts}
            value={preferences.layout}
            onChange={(layout) => change({ layout })}
          />
        )}
      </Menu>
      <PaletteButton open={search} />
      <DesktopClock />
    </header>
  );
}

/** The status bar: what is open, a button for each app, and notices. */
export function StatusBar({
  windows,
  active,
  switcher,
  fullScreen,
  motionHeld,
  notice,
  warning,
  launch,
  minimize,
  onMouseDown,
}: {
  /** The open windows, from back to front */
  windows: readonly OpenWindow[];
  /** The window in front */
  active?: OpenWindow;
  /** Whether there is room for more than the notices */
  switcher: boolean;
  /** The launcher above already has the button of each app. */
  fullScreen: boolean;
  /** The device asks for less motion, and nothing here says otherwise. */
  motionHeld: boolean;
  /** The result of the last action, if it needs words */
  notice: string;
  /** The browser could not save something. */
  warning: boolean;
  /** Opens or restores the app with this id. */
  launch: (id: string, button?: HTMLButtonElement) => void;
  /** Minimizes the window in front. */
  minimize: (id: string) => void;
  /** Runs first, so that a press can leave the focus where it is. */
  onMouseDown?: (event: MouseEvent<HTMLElement>) => void;
}) {
  return (
    <footer className="desk-status" onMouseDown={onMouseDown}>
      {switcher && motionHeld && !windows.length && (
        <button onClick={() => launch('settings')}>Motion is off</button>
      )}
      {switcher && (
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
                  else if (event.detail < 2) minimize(app.id);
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
  );
}
