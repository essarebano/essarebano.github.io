import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { forcedColors } from '../media';
import { demoCommand } from '../portfolio/demo';
import { artNames } from './art';
import { gameNames } from './chat';
import {
  completePath,
  completeWord,
  suggest,
  type Completion,
} from './completion';
import { listed } from './Output';
import { themeNames } from './themes';

const argumentValues = {
  theme: themeNames,
  art: artNames,
  play: gameNames,
  man: ['essa', ...listed],
};

/** The line being typed, with its suggestion, completions and history. */
export function usePrompt({
  history,
  names,
  demoRequest,
  directory,
  beforeEdit,
}: {
  /** The lines that the arrow keys go through */
  history: string[];
  /** The commands to suggest */
  names: string[];
  /** Counts requests to show the project example. */
  demoRequest: number;
  /** Where a path starts */
  directory: () => string;
  beforeEdit: () => void;
}) {
  const [input, setInput] = useState(demoRequest ? demoCommand : '');
  const [seenDemo, setSeenDemo] = useState(demoRequest);
  const [offerDemo, setOfferDemo] = useState(false);
  if (seenDemo !== demoRequest) {
    setSeenDemo(demoRequest);
    if (demoRequest && !input) setInput(demoCommand);
    setOfferDemo(Boolean(input && input !== demoCommand));
  }
  // Freeze the list while browsing. A shortcut can append to live history
  // and evict its oldest entry without moving the visitor's place.
  const recall = useRef<{
    items: string[];
    index: number;
    draft: string;
  } | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const runRef = useRef<HTMLButtonElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState<(Completion & { index: number }) | null>(
    null,
  );
  // Escape lets the next Tab leave the prompt, so nobody is trapped in it.
  const releaseTab = useRef(false);
  // Offer a suggestion only where the visitor can see it.
  const [wrapped, setWrapped] = useState(false);
  const ghost =
    menu || wrapped || forcedColors.matches
      ? ''
      : suggest(input, history, names);

  function edit(value: string) {
    beforeEdit();
    setInput(value);
    setMenu(null);
    releaseTab.current = false;
  }

  useLayoutEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    const observer = new ResizeObserver(() => {
      const { lineHeight, paddingTop } = getComputedStyle(inputRef.current!);
      setWrapped(
        field.clientHeight >
          1.5 * parseFloat(lineHeight) + 2 * parseFloat(paddingTop),
      );
    });
    observer.observe(field);
    return () => observer.disconnect();
  }, []);

  function acceptGhost() {
    edit(input + ghost);
  }
  /** Returns false when there is nothing to complete, so Tab can move on. */
  function offer(options: Completion) {
    const { lines, shared } = options;
    if (!lines.length || (lines.length === 1 && lines[0] === input))
      return false;
    edit(shared.length > input.length || lines.length === 1 ? shared : input);
    if (lines.length > 1) setMenu({ ...options, index: -1 });
    return true;
  }
  function complete(step = 1, fromKeyboard = true) {
    if (menu) {
      const count = menu.lines.length;
      const index =
        menu.index < 0 && step < 0
          ? count - 1
          : (menu.index + step + count) % count;
      setMenu({ ...menu, index });
      setInput(menu.lines[index]);
      return true;
    }
    if (!input.trim() || releaseTab.current) return false;
    const word = completeWord(input, names, argumentValues);
    if (word) return offer(word);
    void completePath(input, directory()).then((options) => {
      const prompt = inputRef.current;
      // Ignore a late answer for text the visitor has since changed.
      if (prompt?.value !== input) return;
      if (!offer(options) && fromKeyboard) runRef.current?.focus();
    });
    return true;
  }
  function browseHistory(step: -1 | 1) {
    if (!history.length) return;
    const { items, index, draft } = recall.current ?? {
      items: history,
      index: history.length,
      draft: input,
    };
    const next = index + step;
    if (next < 0 || next > items.length) return;
    setMenu(null);
    releaseTab.current = false;
    if (next === items.length) {
      recall.current = null;
      setInput(draft);
    } else {
      recall.current = { items, index: next, draft };
      setInput(items[next]);
    }
  }
  /** The keys that edit the line. Terminal takes those that stop something. */
  function handleKeys(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (!event.repeat) event.currentTarget.form!.requestSubmit();
      return;
    }
    const { selectionStart, selectionEnd } = event.currentTarget;
    if (event.ctrlKey && !event.altKey && !event.metaKey) {
      if (event.key.toLowerCase() === 'u') {
        event.preventDefault();
        const prompt = event.currentTarget;
        edit(input.slice(selectionEnd ?? input.length));
        requestAnimationFrame(() => prompt.setSelectionRange(0, 0));
      }
      return;
    }
    if (event.key === 'Escape') {
      releaseTab.current = true;
      if (!menu) return;
      event.preventDefault();
      setMenu(null);
      return;
    }
    if (event.key === 'Tab') {
      if (event.shiftKey ? menu && complete(-1) : complete())
        event.preventDefault();
      return;
    }
    if (
      ghost &&
      (event.key === 'ArrowRight' || event.key === 'End') &&
      !event.shiftKey &&
      selectionStart === input.length
    ) {
      event.preventDefault();
      acceptGhost();
      return;
    }
    // As in a shell, these reach the ends of the whole line, not of one row.
    if (
      (event.key === 'Home' || event.key === 'End') &&
      !event.altKey &&
      !event.metaKey
    ) {
      event.preventDefault();
      const prompt = event.currentTarget;
      const end = event.key === 'End' ? input.length : 0;
      // The side of a selection that Shift leaves in place.
      const anchor =
        prompt.selectionDirection === 'backward'
          ? selectionEnd
          : selectionStart;
      if (!event.shiftKey) prompt.setSelectionRange(end, end);
      else if (end < anchor) prompt.setSelectionRange(end, anchor, 'backward');
      else prompt.setSelectionRange(anchor, end, 'forward');
      return;
    }
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      if (!history.length) return;
      event.preventDefault();
      browseHistory(event.key === 'ArrowUp' ? -1 : 1);
    }
  }
  /** Drop the line, and go back to the end of the history. */
  function empty() {
    setInput('');
    recall.current = null;
  }

  return {
    input,
    ghost,
    menu,
    /** The project example waits for the draft in the prompt. */
    offerDemo,
    dropDemo: () => setOfferDemo(false),
    inputRef,
    runRef,
    fieldRef,
    edit,
    acceptGhost,
    complete,
    browseHistory,
    closeMenu: () => setMenu(null),
    handleKeys,
    empty,
  };
}
