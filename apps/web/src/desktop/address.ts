import { useEffect, useRef, useState } from 'react';
import { titleOf } from './apps';
import type { DocumentId } from './documents';
import { linkTo, readLink } from './links';
import { activeWindow, isRunning, runtime } from './session';

const emptyTitle = document.title;

// Only an address that was typed or followed makes an entry without a state.
// Marking it tells such a visit from a later return to it.
function claimEntry() {
  if (!history.state) history.replaceState({ portfolioApp: '' }, '');
}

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
/** Leave the entry that an app or a picture made. */
export function goBack() {
  returning = true;
  history.back();
}

/** Give an app the one entry that Back returns from on a phone. */
export function setMobileHistory(id: string) {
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

/**
 * Keeps the address, the title and the history of the page in step with the
 * app in front, and opens the app that an address names.
 */
export function useAddress({
  active,
  doc,
  focusElement,
  showLauncher,
}: {
  /** The app in front */
  active?: string;
  /** The document that Architecture shows */
  doc: DocumentId;
  focusElement: (id: string) => void;
  showLauncher: () => void;
}) {
  const [link, setLink] = useState(() => readLink(location.hash));
  // Counts moves through history. Each entry can hold an older address.
  const [entry, setEntry] = useState(0);
  const staleAppEntry = useRef(Boolean(history.state?.portfolioApp));
  const address = active ? linkTo(active, doc) : '';
  const shownAddress = useRef(address);
  useEffect(() => {
    shownAddress.current = address;
    if (link) return;
    document.title = active
      ? titleOf(active) + ' · Essa’s desktop'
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
      if (typeof id === 'string' && isRunning(id)) {
        runtime.focus(id);
        focusElement('window-' + id);
      } else {
        showLauncher();
      }
    }
    window.addEventListener('popstate', navigate);
    return () => window.removeEventListener('popstate', navigate);
  }, []);

  return {
    /** What the address asks to open, until it is taken */
    link,
    takeLink: () => setLink(undefined),
    /** Back has no entry from before a reload to skip any more. */
    renewEntry() {
      staleAppEntry.current = false;
    },
  };
}
