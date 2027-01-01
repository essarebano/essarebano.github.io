import {
  useLayoutEffect,
  useRef,
  type MouseEvent,
  type RefObject,
  type UIEvent,
} from 'react';
import { finePointer } from '../media';

const endOf = (pane: Element) => pane.scrollHeight - pane.clientHeight;

/** Keeps the end of the transcript, and the visitor’s place in it, in view. */
export function useScroll({
  active,
  embedded,
  started,
  changes,
  inputRef,
  fieldRef,
}: {
  active: boolean;
  embedded: boolean;
  /** Something follows the welcome, so the prompt matters more than the top. */
  started: boolean;
  /** Whatever makes the transcript longer or shorter, always in this order */
  changes: readonly unknown[];
  inputRef: RefObject<HTMLTextAreaElement | null>;
  /** Grows with a long line */
  fieldRef: RefObject<HTMLElement | null>;
}) {
  const terminalRef = useRef<HTMLDivElement>(null);
  // `end` is the furthest the pane scrolled before the prompt last grew. A
  // scroll is reported late, and Safari’s glides to where the end was when it
  // began, so reaching that place still counts as reaching the end.
  const view = useRef({ atEnd: false, height: 0, top: 0, end: 0 });
  const pressed = useRef<Element | null>(null);

  function toEnd() {
    const terminal = terminalRef.current!;
    terminal.scrollTop = terminal.scrollHeight;
    view.current.atEnd = true;
    view.current.top = terminal.scrollTop;
    view.current.end = endOf(terminal);
  }

  const reachedEnd = (pane: Element) =>
    pane.scrollTop > Math.min(view.current.end, endOf(pane)) - 8;

  // Coming back focuses the prompt when there is a mouse, so a small tile
  // has to show it, even below a welcome that no command has followed yet.
  const opened = useRef(false);
  useLayoutEffect(() => {
    const back = opened.current && active;
    opened.current = true;
    if (!back || !finePointer.matches) return;
    // Do not move a button of the welcome from under the press on it.
    if (terminalRef.current!.matches(':active')) return;
    toEnd();
  }, [active]);

  useLayoutEffect(() => {
    const terminal = terminalRef.current;
    if (!terminal) return;
    if (!active) {
      // Text that arrives meanwhile is still to be read, so the end moves on.
      view.current.end = endOf(terminal);
      return;
    }
    // Open at the first line of the welcome, then follow the prompt.
    if (started) toEnd();
    // Narrow windows scroll the host pane instead of the transcript.
    if (embedded && started && terminal.scrollHeight <= terminal.clientHeight) {
      inputRef.current?.form?.scrollIntoView({ block: 'nearest' });
    }
  }, [started, embedded, active, ...changes]);

  // A phone keyboard or a long line changes the room for the transcript. Stay
  // at the end if the visitor is there.
  useLayoutEffect(() => {
    const terminal = terminalRef.current!;
    const follow = () => {
      const { atEnd, height, top, end } = view.current;
      view.current.height = terminal.clientHeight;
      // A hidden window has no size, and says nothing about the visitor.
      if (!terminal.clientHeight) return;
      const unreported = terminal.scrollTop !== top;
      if (atEnd || (unreported && reachedEnd(terminal))) toEnd();
      else if (terminal.clientHeight !== height || endOf(terminal) < end)
        view.current.end = endOf(terminal);
    };
    const observer = new ResizeObserver(follow);
    observer.observe(terminal);
    if (fieldRef.current) observer.observe(fieldRef.current);
    return () => observer.disconnect();
  }, []);

  // A press can remove its own button. On touch nothing else takes the focus,
  // so keep a screen reader's place at the line that ran, before its reply.
  useLayoutEffect(() => {
    if (!pressed.current || pressed.current.isConnected) return;
    pressed.current = null;
    const lost =
      !document.activeElement || document.activeElement === document.body;
    const find = (selector: string) =>
      terminalRef.current?.querySelector<HTMLElement>(selector);
    if (lost)
      (find('.entry:last-child .echo') ?? find('.welcome .hint button'))?.focus(
        { preventScroll: true },
      );
  });

  return {
    terminalRef,
    onScroll({ currentTarget: pane }: UIEvent<HTMLElement>) {
      const { height, top } = view.current;
      // A new height can scroll it too. Only the visitor lets go of the end.
      if (pane.clientHeight !== height) return;
      view.current.top = pane.scrollTop;
      if (reachedEnd(pane)) {
        view.current.atEnd = true;
        // The end has moved on since this scroll began.
        if (pane.scrollTop <= endOf(pane) - 8) toEnd();
      } else if (pane.scrollTop < top) {
        view.current.atEnd = false;
        view.current.end = endOf(pane);
      }
    },
    onClickCapture({ target }: MouseEvent<HTMLElement>) {
      pressed.current = (target as Element).closest('button');
    },
  };
}
