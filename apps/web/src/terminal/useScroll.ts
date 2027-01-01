import {
  useLayoutEffect,
  useRef,
  type MouseEvent,
  type RefObject,
  type UIEvent,
} from 'react';
import { finePointer } from '../media';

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
  const view = useRef({ atEnd: false, height: 0, top: 0 });
  const pressed = useRef<Element | null>(null);

  function toEnd() {
    const terminal = terminalRef.current!;
    terminal.scrollTop = terminal.scrollHeight;
    view.current.atEnd = true;
    view.current.top = terminal.scrollTop;
  }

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
    if (!terminal || !active) return;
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
      view.current.height = terminal.clientHeight;
      if (view.current.atEnd) toEnd();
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
      view.current.top = pane.scrollTop;
      // A new height can scroll it too. Only the visitor lets go of the end.
      if (pane.clientHeight !== height) return;
      if (pane.scrollHeight - pane.clientHeight - pane.scrollTop < 8)
        view.current.atEnd = true;
      // This event comes late, so a line may have grown below the end by now.
      // Moving up is what tells a visitor from that.
      else if (pane.scrollTop < top) view.current.atEnd = false;
    },
    onClickCapture({ target }: MouseEvent<HTMLElement>) {
      pressed.current = (target as Element).closest('button');
    },
  };
}
