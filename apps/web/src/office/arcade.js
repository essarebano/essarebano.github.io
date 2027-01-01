import './race.css';
import page from './race.html?raw';
import * as audio from './audio';
import { gaugeView, wheelView } from './dash';
import { createFramebuffer } from './framebuffer';
import { raceView } from './highway';
import { icon } from './icons';
import { context2d, start } from './pixel';
import {
  advance,
  createClock,
  demoRace,
  glimpse,
  route,
  raceMessage,
  newRace,
  scoreOf,
  steer,
  speed,
  shift,
  merge,
} from './race';
/** @import { OfficeState } from './state' */
/** @import { RaceEvent } from './race' */

/** What the TV shows: the race, or a demo until the visitor turns the key.
 * @param {OfficeState} state */
export function raceFeed({ race, time }, t) {
  if (race?.run.ticks) raceView(race.run, time, race);
  else raceView(demoRace(t), time);
}

/** @type {Partial<Record<RaceEvent['type'], [number, number]>>} */
const sounds = {
  arrival: [520, 1040],
  pothole: [118, 72],
  ramp: [330, 660],
  bolt: [660, 990],
  crash: [196, 98],
};
const keyTurn = 5; // Degrees per tick while a key is held.
const shiftKeys = { arrowup: 1, w: 1, arrowdown: -1, s: -1 };
const hint = matchMedia('(pointer: coarse)').matches
  ? 'Turn the rim · Slide the lever'
  : '← → Steer · ↑ ↓ Shift · Home centers';
const steerKeys = { arrowleft: -1, a: -1, arrowright: 1, d: 1 };

// A close-up of the TV for playing the race. It sits over the room without
// blocking it, and the TV shows the same race.
/** @param {OfficeState} state */
export function createArcade(element, state, repaint) {
  element.innerHTML = page;
  for (const spot of element.querySelectorAll('[data-icon]'))
    spot.innerHTML = icon(spot.dataset.icon);
  const find = (name) => element.querySelector('[data-race=' + name + ']');
  /** Changes the page only when the value does. */
  function readout(name) {
    const spot = find(name);
    let last;
    return (value) => {
      if (value !== last) spot.textContent = last = value;
    };
  }
  function instrument(name, view) {
    const canvas = find(name);
    const ctx = context2d(canvas);
    const picture = createFramebuffer(canvas.width, canvas.height);
    let last;
    return (value) => {
      if (value === last) return;
      last = value;
      start(ctx);
      picture.show(() => view(value));
    };
  }
  const ctx = context2d(find('screen'), { alpha: false });
  const button = find('start');
  const ignition = find('ignition');
  const gear = find('gear');
  const pauseButton = find('pause');
  const cover = find('cover');
  const camera = find('camera');
  const wheel = find('wheel');
  const announce = readout('status'),
    ticker = readout('ticker'),
    destination = readout('destination'),
    score = readout('score'),
    best = readout('best'),
    speedText = readout('speed'),
    nitroText = readout('charge'),
    keyLabel = readout('keyLabel'),
    title = readout('title');
  const speedDial = instrument('tach', (value) => gaugeView(value, false)),
    nitroDial = instrument('fuel', (value) => gaugeView(value, true)),
    rimPicture = instrument('wheel', wheelView);

  /** @type {import('./state').Session} */
  let session;
  let clock = createClock();
  let running = false,
    bestScore = 0,
    previous,
    request,
    opener;
  // The rim turns by fractions of a degree. The race gets whole ones.
  let rim = 0;
  let grip, lastAngle;
  // Held steering keys, with the last one pressed in charge.
  let held = [];

  function turn(degrees) {
    rim = Math.max(-90, Math.min(90, degrees));
    steer(session.run, rim);
  }
  function selectGear(value) {
    if (!running) return;
    shift(session.run, value);
    dashboard();
  }
  let shownAngle, shownGear;
  function dashboard() {
    const race = session.run;
    const kmh = race.ticks && !race.over ? Math.round(speed(race) * 180) : 0;
    speedText(kmh);
    speedDial(kmh);
    const nitro = race.over
      ? 0
      : Math.ceil((100 * race.boost) / race.rules.boost.seconds);
    nitroText(nitro + '%');
    nitroDial(nitro);
    const { angle } = race;
    const signal =
      Math.abs(angle) <= 5
        ? merge(race) > 0 && race.ticks > 0
          ? 'left'
          : ''
        : angle < 0
          ? 'left'
          : 'right';
    if (element.dataset.signal !== signal) element.dataset.signal = signal;
    if (shownGear !== race.gear) {
      shownGear = race.gear;
      gear.value = find('knob').textContent = String(race.gear);
      find('knob').style.setProperty('--gear-index', String(race.gear - 1));
    }
    if (angle === shownAngle) return;
    shownAngle = angle;
    rimPicture(angle);
    wheel.setAttribute('aria-valuenow', angle);
    wheel.setAttribute(
      'aria-valuetext',
      Math.abs(angle) <= 5
        ? 'Straight'
        : Math.abs(angle) + ' degrees ' + (angle < 0 ? 'left' : 'right'),
    );
  }

  function paint() {
    const race = session.run;
    session.still = state.reduceMotion;
    start(ctx);
    raceView(running ? glimpse(race, clock.rest()) : race, state.time, session);
    dashboard();
    if (running) {
      const { next, km } = route(race);
      destination(next + '\n' + km.toFixed(1) + ' km');
      ticker(raceMessage(race) || hint);
    }
    const points = scoreOf(race);
    bestScore = Math.max(bestScore, points);
    score(points);
    best(bestScore);
  }
  /** @param {'start' | 'driving' | 'paused' | 'over' | 'closed'} phase */
  function run(phase, message) {
    running = session.driving = phase === 'driving';
    element.dataset.phase = phase;
    ignition.disabled = phase !== 'start' && phase !== 'over';
    keyLabel(ignition.disabled ? 'On' : 'Start');
    gear.disabled = !running;
    button.hidden = phase !== 'over' && phase !== 'paused';
    ignition.setAttribute(
      'aria-label',
      ignition.disabled ? 'Ignition on' : 'Start',
    );
    wheel.setAttribute('aria-disabled', String(!running));
    if (!running) {
      held = [];
      if (grip !== undefined && wheel.hasPointerCapture(grip))
        wheel.releasePointerCapture(grip);
      grip = undefined;
    }
    cancelAnimationFrame(request);
    previous = undefined;
    if (running) request = requestAnimationFrame(frame);
    cover.hidden = running;
    pauseButton.hidden = !running;
    if (!running) {
      title({ paused: 'Paused', over: 'Game Over' }[phase] ?? 'Skyway HEX');
      button.textContent = phase === 'paused' ? 'Resume' : 'Play again';
    }
    announce(message);
    ticker(message);
    element.dataset.running = running;
  }
  function frame(t) {
    const race = session.run;
    const ticks = clock.due((t - (previous ?? t)) / 1000);
    previous = t;
    for (let i = 0; i < ticks; i++) {
      if (held.length && grip === undefined) turn(rim + held.at(-1) * keyTurn);
      for (const { type } of advance(race)) {
        if (sounds[type]) audio.chirp(...sounds[type]);
        if (type === 'block' || type === 'arrival') announce(raceMessage(race));
      }
    }
    paint();
    if (race.over) crash(t);
    else request = requestAnimationFrame(frame);
  }
  function crash(t) {
    const focused = element.contains(document.activeElement);
    run('over', 'Game over. You scored ' + scoreOf(session.run) + '.');
    if (focused) button.focus({ preventScroll: true });
    repaint();
    if (state.reduceMotion) return;
    const spin = (now) => {
      const impact = (session.impact = Math.min(1, (now - t) / 380));
      paint();
      if (impact < 1) request = requestAnimationFrame(spin);
    };
    request = requestAnimationFrame(spin);
  }
  function pause() {
    if (!running) return;
    const focused = element.contains(document.activeElement);
    run('paused', 'Paused');
    if (focused) button.focus({ preventScroll: true });
    repaint();
  }
  function updateCamera() {
    const next = session.camera === 'overhead' ? '3D' : '2D';
    camera.textContent = next;
    camera.setAttribute('aria-label', 'Switch race to ' + next);
    paint();
    repaint();
  }
  camera.onclick = () => {
    session.camera = session.camera === 'overhead' ? 'chase' : 'overhead';
    updateCamera();
  };
  function reset() {
    const view = document.body.dataset.view === '2d' ? 'overhead' : 'chase';
    clock = createClock();
    rim = 0;
    session = {
      run: newRace({ launch: true, seed: Math.floor(Math.random() * 2 ** 32) }),
      camera: state.race?.camera ?? view,
      driving: false,
      impact: 0,
    };
    state.race = session;
    updateCamera();
  }
  function open(from) {
    if (element.hidden) {
      element.hidden = false;
      opener = from;
      reset();
      run('start', hint);
    }
    (cover.hidden ? pauseButton : button.hidden ? ignition : button).focus({
      preventScroll: true,
    });
  }
  function close(restore = false) {
    if (element.hidden) return false;
    run('closed', '');
    element.hidden = true;
    state.race = null;
    repaint();
    if (restore) opener?.focus({ preventScroll: true });
    return true;
  }
  function drive() {
    if (session.run.over) reset();
    audio.chirp(392, 784);
    run('driving', 'Go!');
    pauseButton.focus({ preventScroll: true });
  }
  ignition.onclick = button.onclick = drive;
  pauseButton.onclick = pause;
  find('close').onclick = () => close(true);
  // Focus moves between Start and Pause. A held Enter would press both in turn.
  element.addEventListener('keydown', (event) => {
    if (event.repeat && event.key === 'Enter') event.preventDefault();
  });
  // Browsers click for the first finger only. The other hand needs to reach
  // Pause and the radio while a thumb holds the wheel.
  element.addEventListener('pointerup', (event) => {
    if (event.isPrimary || event.pointerType !== 'touch') return;
    const pressed = event.target.closest('button');
    const lifted = document.elementFromPoint(event.clientX, event.clientY);
    if (pressed?.contains(lifted)) pressed.click();
  });
  gear.oninput = () => selectGear(gear.valueAsNumber);

  // Ignore the hub, where a tiny movement can reverse the angle.
  function bearing(event) {
    const { left, top, width, height } = wheel.getBoundingClientRect();
    const x = event.clientX - left - width / 2,
      y = event.clientY - top - height / 2;
    if (Math.hypot(x, y) < width * 0.16) return undefined;
    return (Math.atan2(y, x) * 180) / Math.PI;
  }
  wheel.onpointerdown = (event) => {
    if (!running || grip !== undefined || event.button !== 0) return;
    grip = event.pointerId;
    lastAngle = bearing(event);
    wheel.setPointerCapture(grip);
  };
  wheel.onpointermove = (event) => {
    if (!running || event.pointerId !== grip) return;
    const next = bearing(event);
    if (next !== undefined && lastAngle !== undefined)
      // Unwrap the seam at nine o'clock.
      turn(rim + ((next - lastAngle + 540) % 360) - 180);
    lastAngle = next;
  };
  wheel.onpointerup =
    wheel.onpointercancel =
    wheel.onlostpointercapture =
      (event) => {
        if (event.pointerId === grip) grip = undefined;
      };

  document.addEventListener('keydown', (event) => {
    if (!running || event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (shiftKeys[key]) {
      event.preventDefault();
      if (!event.repeat) selectGear(session.run.gear + shiftKeys[key]);
    } else if (key === 'home') {
      event.preventDefault();
      held = [];
      turn(0);
    } else if (steerKeys[key]) {
      event.preventDefault();
      const side = steerKeys[key];
      // Repeats matter only for a key that was already down when play resumed.
      if (held.includes(side)) return;
      held.push(side);
      if (!event.repeat && grip === undefined) turn(rim + side * 10);
    }
  });
  document.addEventListener('keyup', (event) => {
    const side = steerKeys[event.key.toLowerCase()];
    held = held.filter((other) => other !== side);
  });
  window.addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  return { open, close, pause };
}
