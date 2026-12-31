import { Button } from '@portfolio/ui';
import type { AppWindow, SnapTarget } from '@portfolio/runtime';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { touchPointer } from '../media';
import { portfolio } from '../portfolio/data';
import { EmailLink } from '../portfolio/Entries';
import { profiles } from '../portfolio/profiles';
import type { Operation } from './WindowFrame';

// The small parts around the windows. main.tsx reads what a visitor saved, so
// it cannot be in the catalog. These only get data and callbacks.

/** The way to the work, in the menu bar and the status bar. */
export function PortfolioLinks({
  menu = false,
  launch,
}: {
  /** In a menu there is room for the web page as well. */
  menu?: boolean;
  /** Opens the app with this id. */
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
      {menu && portfolio.email && <EmailLink email={portfolio.email} />}
      {menu && (
        <a href={profiles.LinkedIn} target="_blank" rel="noopener noreferrer">
          LinkedIn (new tab)
        </a>
      )}
      <a href={profiles.GitHub} target="_blank" rel="noopener noreferrer">
        GitHub (new tab)
      </a>
    </nav>
  );
}

/** Part of the wallpaper. Windows cover it and nothing about it is saved. */
export function StartCard({
  launch,
}: {
  /** Opens the app with this id. */
  launch: (id: string) => void;
}) {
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
export function DesktopTip({
  windows,
  searched,
  close,
}: {
  /** The first tip is done once one of these is snapped or maximized. */
  windows: readonly Pick<AppWindow, 'snapped' | 'maximized'>[];
  /** Whether the visitor has used the command palette. */
  searched: boolean;
  /** Closes the tips for good. */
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

/** Asks before the editor drops text. Escape and Back keep it. */
export function DiscardDialog({
  keep,
  discard,
  closed,
}: {
  /** Returns to the editor. */
  keep: () => void;
  /** Goes on without the text. */
  discard: () => void;
  /** Runs after every way out, also Escape. */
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

/** Menu alternatives for dragging, snapping and double-clicking the title. */
export function WindowActions({
  win,
  title,
  adjust,
  snap,
  restore,
}: {
  /** Decides which actions make sense now. */
  win: Pick<AppWindow, 'snapped' | 'maximized'>;
  /** Names the group after its window. */
  title?: string;
  /** Shows the buttons that move or resize the window step by step. */
  adjust: (operation: Operation) => void;
  /** Fills one half, or all of the space. */
  snap: (target: SnapTarget) => void;
  /** Returns to the size before it was snapped or maximized. */
  restore: () => void;
}) {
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
        <button onClick={restore}>Restore size</button>
      )}
    </div>
  );
}

/** Shows for a moment before the desktop, on the first visit of a session. */
export function Startup({
  theme,
  skip,
}: {
  /** Matches the desktop that follows. */
  theme: 'light' | 'dark';
  /** Goes to the desktop now. */
  skip: () => void;
}) {
  return (
    <main className="desk desk-boot" data-theme={theme}>
      <div className="desk-boot-panel">
        <img src="/favicon.svg" alt="" width="64" height="64" />
        <h1>Essa’s desktop</h1>
        <button className="action" onClick={skip}>
          Skip startup
        </button>
      </div>
    </main>
  );
}
