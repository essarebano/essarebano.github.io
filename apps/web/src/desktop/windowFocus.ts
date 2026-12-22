import type { KeyboardEvent } from 'react';

const lastControl = new WeakMap<Element, HTMLElement>();
const touchPointer = matchMedia('(pointer: coarse)');

// The title and resize controls act on the window itself, so only the app's
// own controls are worth returning to.
export function rememberControl(frame: Element, control: EventTarget) {
  if (control instanceof HTMLElement && control.closest('.desk-content'))
    lastControl.set(frame, control);
}

export function focusWindow(frame: HTMLElement) {
  const initial = frame.querySelector<HTMLElement>('[data-initial-focus]');
  for (const control of [lastControl.get(frame), initial]) {
    // Focusing a text field on touch would open the on-screen keyboard.
    if (
      !control ||
      (touchPointer.matches &&
        control.matches('textarea, input:not([type=checkbox])'))
    )
      continue;
    control.focus({ preventScroll: true });
    if (document.activeElement === control) return;
  }
  frame.focus({ preventScroll: true });
}

// An app can finish loading after its window opens. Pass focus on only while
// the window still holds it, so a visitor who moved on is left alone.
export function focusLoadedApp() {
  const frame = document.activeElement;
  if (frame instanceof HTMLElement && frame.matches('.desk-frame'))
    focusWindow(frame);
}

const lineHeight = 40;

// Browsers scroll the focused element's ancestors. A window's pane is inside
// the focused frame, so it needs the same keys passed on.
export function scrollWindow(
  event: KeyboardEvent<HTMLElement>,
  smooth: boolean,
) {
  const frame = event.currentTarget;
  if (
    event.target !== frame ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey ||
    (event.shiftKey && event.key !== ' ')
  )
    return;
  const pane = [
    ...frame.querySelectorAll('.desk-content, .document-reader, .terminal'),
  ].find((element) => element.scrollHeight > element.clientHeight);
  if (!pane) return;
  const page = pane.clientHeight * 0.875;
  const distance = {
    ArrowDown: lineHeight,
    ArrowUp: -lineHeight,
    PageDown: page,
    PageUp: -page,
    ' ': event.shiftKey ? -page : page,
    Home: -pane.scrollHeight,
    End: pane.scrollHeight,
  }[event.key];
  if (distance === undefined) return;
  event.preventDefault();
  pane.scrollBy({
    top: distance,
    behavior: smooth && !event.repeat ? 'smooth' : 'instant',
  });
}
