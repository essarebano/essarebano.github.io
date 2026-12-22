import { drawDate } from './calendar';
import { clockFace } from './decor';
import { start } from './pixel';
import { pins } from './pins';
import { landscape } from './scenery';

// Temporary, pointer-transparent close-ups stay attached to their object.
export function createDetail(element, project, state) {
  const root = document.documentElement;
  let timer, anchor;
  function hide() {
    clearTimeout(timer);
    element.hidden = true;
    element.replaceChildren();
  }
  function place() {
    if (element.hidden) return;
    const key = element.className === 'note' ? 'board' : element.className;
    const [x, y] = project(key, ...anchor);
    const clamp = (v, size, limit) =>
      Math.max(8, Math.min(v - size / 2, limit - size - 8));
    element.style.left = clamp(x, element.offsetWidth, root.clientWidth) + 'px';
    element.style.top =
      clamp(y, element.offsetHeight, root.clientHeight) + 'px';
  }
  function show(kind, point) {
    hide();
    anchor = point;
    element.className = kind;
    element.hidden = false;
    timer = setTimeout(hide, 5500);
  }
  function refresh() {
    if (element.hidden || element.className === 'note') return;
    const canvas = element.querySelector('canvas');
    const ctx = canvas.getContext('2d');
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
  function magnify(kind, point) {
    show(kind, point);
    const canvas = document.createElement('canvas');
    canvas.width = kind === 'clock' ? 42 : 24;
    canvas.height = kind === 'clock' ? 46 : 30;
    canvas.setAttribute('role', 'img');
    element.append(canvas);
    refresh();
    place();
  }
  function pin(index, point) {
    const post = pins[index];
    show('note', point);
    if (post.picture) {
      const photo = document.createElement('canvas');
      landscape(photo, post.picture === 'moon');
      element.append(photo);
    }
    const title = document.createElement('strong');
    title.textContent = post.title;
    element.append(title, post.text);
    place();
  }
  return { hide, place, magnify, refresh, pin };
}
