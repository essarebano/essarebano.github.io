import { readRaceBest, writeRaceBest } from '../desktop/storage';
import * as audio from './audio';
import { gaugeView, wheelView } from './dash';
import { createFramebuffer } from './framebuffer';
import { raceView } from './highway';
import { icon } from './icons';
import { onMotionChange, reducesMotion } from './motion';
import { context2d, start } from './pixel';
import { createRadio } from './radio';
import {
  advance,
  createClock,
  glimpse,
  route,
  raceMessage,
  newRace,
  scoreOf,
  steer,
  speed,
  cruise,
  shift,
  merge,
} from './race';
/** @import { RaceLook } from './highway' */
/** @import { Period } from './state' */
/** @import { RaceEvent } from './race' */

/** @type {Partial<Record<RaceEvent['type'], [number, number]>>} */
const sounds = {
  arrival: [520, 1040],
  pothole: [118, 72],
  ramp: [330, 660],
  bolt: [660, 990],
  close: [784, 1175],
  scrape: [150, 84],
  throw: [587, 440],
  litter: [140, 98],
  horn: [370, 370],
  siren: [660, 990],
  overtake: [330, 262],
  hold: [523, 784],
  notice: [523, 523],
  cleared: [784, 1047],
  speeding: [990, 660],
  coin: [988, 1319],
  heart: [659, 1319],
  hit: [220, 82],
  crash: [196, 98],
};
// What a screen reader hears. The rest would talk over these.
const spoken = new Set([
  'block',
  'arrival',
  'horn',
  'siren',
  'notice',
  'speeding',
  'hit',
  'heart',
]);
// Degrees per tick: while a key is held, when it turns back past the center,
// and when nobody holds the wheel.
const keyTurn = 5,
  keyReturn = 9,
  selfCenter = 6;
const shiftKeys = { arrowup: 1, w: 1, arrowdown: -1, s: -1 };
const hint = matchMedia('(pointer: coarse)').matches
  ? 'Hold a side to steer · Slide to shift'
  : '← → Steer · ↑ ↓ Shift gears';
const steerKeys = { arrowleft: -1, a: -1, arrowright: 1, d: 1 };

/**
 * The controls, the instruments and the road of the race on its page.
 * @param {any} element
 * @param {object} start
 * @param {Period} start.time the light on the road
 * @param {RaceLook['camera']} start.camera
 * @param {boolean} start.music whether the radio comes on with the engine
 */
export function createArcade(element, { time, camera: view, music }) {
  for (const spot of element.querySelectorAll('[data-icon]'))
    spot.innerHTML = icon(spot.dataset.icon);
  /** @type {(name: string) => any} */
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
    subtitle = readout('subtitle'),
    title = readout('title');
  const speedDial = instrument('tach', (value) => gaugeView(value, false)),
    nitroDial = instrument('fuel', (value) => gaugeView(value, true)),
    rimPicture = instrument('wheel', wheelView);

  const radio = createRadio(find, music);

  /** The race, and how the visitor looks at it.
   * @type {{ run: ReturnType<typeof newRace> } & RaceLook} */
  let session = { run: newRace(), camera: view };
  let clock = createClock();
  let running = false,
    savedScore = readRaceBest(session.run.rules.version),
    bestScore = savedScore,
    previous,
    request;
  // The rim turns by fractions of a degree. The race gets whole ones.
  let rim = 0;
  let grip, lastAngle;
  // Held steering keys and fingers on the road, each with its side. The last
  // one pressed is in charge.
  let held = [];

  function turn(degrees) {
    rim = Math.max(-90, Math.min(90, degrees));
    steer(session.run, rim);
  }
  /** The wheel turns with a held key, and back to the center by itself when
   * nobody holds it, as in a real car. */
  function followKeys() {
    if (grip !== undefined) return;
    const side = held.at(-1)?.side;
    if (side) turn(rim + side * (rim * side < 0 ? keyReturn : keyTurn));
    else if (rim)
      turn(Math.sign(rim) * Math.max(0, Math.abs(rim) - selfCenter));
  }
  /** Hold one side until the same key or finger lets go. */
  function press(source, side) {
    held.push({ source, side });
    if (grip === undefined) turn(rim + side * 10);
  }
  const release = (source) =>
    (held = held.filter((other) => other.source !== source));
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
    start(ctx);
    raceView(running ? glimpse(race, clock.rest()) : race, time, session);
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
  /** @param {'start' | 'driving' | 'paused' | 'over'} phase */
  function run(phase, message) {
    running = phase === 'driving';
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
      audio.engine(null);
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
    if (!running && bestScore > savedScore) {
      // Another tab may have saved a better one in the meantime.
      const { version } = session.run.rules;
      savedScore = bestScore = Math.max(bestScore, readRaceBest(version));
      writeRaceBest(version, savedScore);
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
      followKeys();
      for (const { type } of advance(race)) {
        if (sounds[type]) audio.chirp(...sounds[type]);
        if (spoken.has(type)) announce(raceMessage(race));
      }
    }
    paint();
    // Shifting up drops the revs, and shifting down makes the engine howl.
    audio.engine(race.over ? null : Math.min(1.3, speed(race) / cruise(race)));
    if (race.over) crash(t);
    else request = requestAnimationFrame(frame);
  }
  function crash(t) {
    const focused = element.contains(document.activeElement);
    const points = scoreOf(session.run);
    const { medals } = session.run.rules;
    const won = medals.filter((medal) => points >= medal.points).at(-1);
    const goal = medals.find((medal) => points < medal.points);
    subtitle(
      [
        won && won.name + ' medal',
        goal &&
          (goal.points - points).toLocaleString('en') + ' to ' + goal.name,
      ]
        .filter(Boolean)
        .join(' · '),
    );
    run(
      'over',
      'Game over. You scored ' +
        points +
        '.' +
        (won ? ' ' + won.name + ' medal.' : ''),
    );
    if (focused) button.focus({ preventScroll: true });
    if (session.still) return;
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
  }
  function updateCamera() {
    const next = session.camera === 'overhead' ? '3D' : '2D';
    camera.textContent = next;
    camera.setAttribute('aria-label', 'Switch race to ' + next);
    paint();
  }
  camera.onclick = () => {
    session.camera = session.camera === 'overhead' ? 'chase' : 'overhead';
    updateCamera();
  };
  function reset() {
    clock = createClock();
    rim = 0;
    session = {
      run: newRace({ launch: true, seed: Math.floor(Math.random() * 2 ** 32) }),
      camera: session.camera,
      still: reducesMotion(),
      impact: 0,
    };
    updateCamera();
  }
  function drive() {
    if (session.run.over) reset();
    audio.chirp(392, 784);
    radio.start();
    run('driving', 'Go!');
    pauseButton.focus({ preventScroll: true });
  }
  ignition.onclick = button.onclick = drive;
  pauseButton.onclick = pause;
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

  // The road is the larger target: hold its left or right half to steer.
  const screen = find('screen');
  screen.onpointerdown = (event) => {
    if (!running || event.button !== 0) return;
    const { left, width } = screen.getBoundingClientRect();
    screen.setPointerCapture(event.pointerId);
    press(event.pointerId, event.clientX < left + width / 2 ? -1 : 1);
  };
  screen.onpointerup =
    screen.onpointercancel =
    screen.onlostpointercapture =
      (event) => release(event.pointerId);

  document.addEventListener('keydown', (event) => {
    // Escape does one thing at a time: pause, then go back to the office.
    if (event.key === 'Escape') {
      if (event.repeat) return;
      if (running) pause();
      else find('close').click();
      return;
    }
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
      const source = 'key' + side;
      // Repeats matter only for a key that was already down when play resumed.
      if (held.some((other) => other.source === source)) return;
      press(source, side);
    } else if (key >= '1' && key <= '6') selectGear(Number(key));
  });
  document.addEventListener('keyup', (event) =>
    release('key' + steerKeys[event.key.toLowerCase()]),
  );
  window.addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  function followMotion() {
    session.still = reducesMotion();
    document.body.classList.toggle('reduce-motion', session.still);
  }
  onMotionChange(followMotion);
  reset();
  followMotion();
  run('start', hint);
  // Ready for Enter.
  ignition.focus({ preventScroll: true });
}
