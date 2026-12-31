import * as audio from './audio';
import { raceView } from './gaming';
import { context2d, start } from './pixel';
import { advance, newRace, scoreOf, steer } from './race';
/** @import { OfficeState } from './state' */

// A close-up of the TV for playing the race. It sits over the room without
// blocking it, and the TV shows the same race.
/** @param {OfficeState} state */
export function createArcade(element, state, repaint) {
  const find = (name) => element.querySelector('[data-race=' + name + ']');
  const canvas = find('screen');
  const ctx = context2d(canvas);
  const button = find('start');
  const status = find('status');
  let running = false,
    best = 0,
    previous,
    request,
    opener;

  function paint() {
    start(ctx);
    raceView(state.race);
    const score = scoreOf(state.race);
    best = Math.max(best, score);
    find('score').textContent = score;
    find('best').textContent = best;
  }
  function run(on, label, message) {
    running = on;
    cancelAnimationFrame(request);
    previous = undefined;
    if (on) request = requestAnimationFrame(frame);
    button.textContent = label;
    status.textContent = message;
    element.dataset.running = on;
  }
  function frame(t) {
    // A slow frame slows the race instead of skipping past a car.
    advance(state.race, Math.min(0.04, (t - (previous ?? t)) / 1000));
    previous = t;
    paint();
    if (!state.race.over) {
      request = requestAnimationFrame(frame);
      return;
    }
    run(
      false,
      'Play again',
      'Game over. You scored ' + scoreOf(state.race) + '.',
    );
    audio.chirp(196, 98);
    repaint();
  }
  function pause() {
    if (running) run(false, 'Resume', 'Paused');
  }
  function reset() {
    state.race = newRace();
    paint();
    repaint();
  }
  function open(from) {
    if (element.hidden) {
      element.hidden = false;
      opener = from;
      reset();
      run(false, 'Start', 'Dodge traffic with ← → or tap a side.');
    }
    button.focus({ preventScroll: true });
  }
  /** Returns whether the game was open, so Escape does one thing at a time. */
  function close(restore = false) {
    if (element.hidden) return false;
    run(false, '', '');
    element.hidden = true;
    state.race = null;
    repaint();
    if (restore) opener?.focus({ preventScroll: true });
    return true;
  }
  function turn(direction) {
    if (running) steer(state.race, direction);
  }

  button.onclick = () => {
    if (running) return pause();
    if (state.race.over) reset();
    audio.chirp(392, 784);
    run(true, 'Pause', 'Go!');
  };
  find('close').onclick = () => close(true);
  for (const [name, direction] of [
    ['left', -1],
    ['right', 1],
  ]) {
    // Steer when a finger lands. A click without a pointer comes from the
    // keyboard or a screen reader.
    find(name).onpointerdown = () => turn(direction);
    find(name).onclick = (event) => {
      if (event.detail === 0) turn(direction);
    };
  }
  canvas.onpointerdown = (event) => {
    const { left, width } = canvas.getBoundingClientRect();
    turn(event.clientX < left + width / 2 ? -1 : 1);
  };
  document.addEventListener('keydown', (event) => {
    if (!running || event.ctrlKey || event.metaKey || event.altKey) return;
    const direction = { ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1 }[
      event.key.length === 1 ? event.key.toLowerCase() : event.key
    ];
    if (!direction) return;
    event.preventDefault();
    // One press moves one lane, however long it is held.
    if (!event.repeat) turn(direction);
  });
  window.addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  return { open, close, pause };
}
