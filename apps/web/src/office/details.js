import { drawDate } from './calendar';
import { clockFace } from './decor';
import { icon } from './icons';
import { about } from './objects';
import { context2d, start } from './pixel';
import { pins } from './pins';
import { landscape } from './scenery';
/** @import { OfficeState } from './state' */

function make(tag, props) {
  return Object.assign(document.createElement(tag), props);
}

// Notes stay beside their object until the visitor dismisses them.
/** @param {OfficeState} state */
export function createDetail(element, placement, state, mark) {
  let anchor, opener, size;
  /** Returns whether a note was open, so Escape does one thing at a time. */
  function hide(restore = false) {
    if (element.hidden) return false;
    const held = element.contains(document.activeElement);
    element.hidden = true;
    element.replaceChildren();
    anchor = undefined;
    if (restore && held) opener?.focus({ preventScroll: true });
    mark();
    return true;
  }
  function place() {
    if (!element.hidden) placement.put(element, anchor, size);
  }
  // Keyboard and assistive visitors pass the object they came from. Focus
  // moves into the note and returns there when it closes.
  function show(key, kind, name, content, from) {
    hide();
    anchor = key;
    mark();
    opener = from;
    element.className = kind;
    element.setAttribute('aria-label', name);
    element.setAttribute('aria-describedby', 'detailText');
    const close = make('button', {
      className: 'close',
      innerHTML: icon('close'),
      onclick: () => hide(true),
    });
    close.setAttribute('aria-label', 'Close note');
    element.append(...content, close);
    element.hidden = false;
    refresh();
    // Measure from the corner. Beside the last object, the edge of the screen
    // could squeeze it.
    element.style.left = element.style.top = 0;
    size = { width: element.offsetWidth, height: element.offsetHeight };
    place();
    if (from)
      (element.querySelector('a') ?? close).focus({ preventScroll: true });
  }
  function refresh() {
    if (element.hidden || element.className === 'note') return;
    const canvas = element.querySelector('canvas');
    const ctx = context2d(canvas);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    start(ctx);
    const clock = element.className === 'clock';
    if (clock) clockFace(state.now, [20, 21]);
    else drawDate(state.now);
    canvas.setAttribute(
      'aria-label',
      clock
        ? state.now.toLocaleTimeString('en-US')
        : state.now.toLocaleDateString('en-US', { dateStyle: 'full' }),
    );
  }
  function magnify(key, from) {
    const canvas = make('canvas', {
      id: 'detailText',
      width: key === 'clock' ? 42 : 24,
      height: key === 'clock' ? 46 : 30,
    });
    canvas.setAttribute('role', 'img');
    show(key, key, about(key), [canvas], from);
  }
  function text(title, words) {
    return [
      make('strong', { textContent: title }),
      make('p', { id: 'detailText', textContent: words }),
    ];
  }
  function pin(index, from) {
    const post = pins[index];
    const content = text(post.title, post.text);
    if (post.picture) {
      const photo = make('canvas', {});
      landscape(photo, post.picture === 'moon');
      content.push(photo);
    }
    show('board', 'note', about('board', post.title), content, from);
  }
  // A door names its page and leaves only when the visitor follows the link.
  function door(key, words, page, href, from) {
    const link = make('a', {
      className: 'action action-main',
      href,
      textContent: 'Open ' + page + ' →',
    });
    const content = [...text(about(key), words), link];
    show(key, 'note', about(key), content, from);
  }
  return { hide, place, magnify, refresh, pin, door, subject: () => anchor };
}
