import * as audio from './audio';
import { cardHeight, cardWidth, shelves } from './collection';
import { context2d, start } from './pixel';

const items = shelves.flatMap(({ name, items }) =>
  items.map((item) => ({ ...item, shelf: name })),
);

// A close-up of the hobby cabinet to flip through. Like the racing game, it
// sits over the room without blocking it.
export function createCabinet(element) {
  const find = (name) =>
    element.querySelector('[data-collection=' + name + ']');
  const canvas = find('picture');
  canvas.width = cardWidth;
  canvas.height = cardHeight;
  const ctx = context2d(canvas);
  let index = 0,
    opener;

  const tabs = shelves.map(({ name }) => {
    const tab = document.createElement('button');
    tab.textContent = name;
    tab.onclick = () => show(items.findIndex((item) => item.shelf === name));
    element.querySelector('.tabs').append(tab);
    return tab;
  });
  function show(next) {
    index = (next + items.length) % items.length;
    const { title, text, shelf, draw } = items[index];
    start(ctx);
    draw();
    canvas.setAttribute('aria-label', shelf + ': ' + title);
    find('status').querySelector('strong').textContent = title;
    find('status').querySelector('p').textContent = text;
    find('count').textContent = index + 1 + ' of ' + items.length;
    tabs.forEach((tab) =>
      tab.setAttribute('aria-pressed', String(tab.textContent === shelf)),
    );
    audio.chirp(520, 620);
  }
  function open(from) {
    element.hidden = false;
    opener = from;
    show(index);
    find('next').focus({ preventScroll: true });
  }
  /** Returns whether it was open, so Escape does one thing at a time. */
  function close(restore = false) {
    if (element.hidden) return false;
    element.hidden = true;
    if (restore) opener?.focus({ preventScroll: true });
    return true;
  }
  find('close').onclick = () => close(true);
  find('previous').onclick = () => show(index - 1);
  find('next').onclick = () => show(index + 1);
  // A click on the picture or the text leaves the focus on the page itself.
  document.addEventListener('keydown', (event) => {
    if (
      element.hidden ||
      !(event.target === document.body || element.contains(event.target)) ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.shiftKey
    )
      return;
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    show(index + step);
  });
  return { open, close };
}
