import * as audio from './audio';
import { gaugeView, raceView, wheelView } from './highway';
import { context2d, start } from './pixel';
import {
  advance,
  route,
  raceMessage,
  newRace,
  scoreOf,
  steer,
  speed,
  shift,
  merge,
  boostDuration,
} from './race';
/** @import { OfficeState } from './state' */

// A close-up of the TV for playing the race. It sits over the room without
// blocking it, and the TV shows the same race.
/** @param {OfficeState} state */
export function createArcade(element, state, repaint) {
  const find = (name) => element.querySelector('[data-race=' + name + ']');
  const canvas = find('screen');
  const ctx = context2d(canvas);
  const button = find('start');
  const ignition = find('ignition');
  const gear = find('gear');
  const knob = find('knob');
  function selectGear(value) {
    if (!running) return;
    shift(state.race, value);
    dashboard();
  }
  gear.oninput = () => selectGear(gear.valueAsNumber);
  const pauseButton = find('pause');
  const cover = find('cover');
  const status = find('status');
  const destination = find('destination');
  const camera = find('camera');
  const wheel = find('wheel');
  const wheelCtx = context2d(wheel);
  let grip,
    lastAngle,
    drawnAngle,
    key = 0;
  // The two instruments change less often than the road.
  function instrument(name, dial, nitro) {
    const readout = find(name);
    const face = context2d(find(dial));
    let last;
    return (value) => {
      if (value === last) return;
      last = value;
      readout.textContent = value + (nitro ? '%' : '');
      start(face);
      gaugeView(value, nitro);
    };
  }
  const speedometer = instrument('speed', 'tach', false);
  const nitroGauge = instrument('charge', 'fuel', true);
  function dashboard() {
    const race = state.race;
    speedometer(race.seconds && !race.over ? Math.round(speed(race) * 180) : 0);
    nitroGauge(race.over ? 0 : Math.ceil((100 * race.boost) / boostDuration));
    const angle = Math.round(race.angle);
    const signal =
      Math.abs(angle) <= 5
        ? merge(race) > 0 && race.seconds > 0
          ? 'left'
          : ''
        : angle < 0
          ? 'left'
          : 'right';
    if (element.dataset.signal !== signal) element.dataset.signal = signal;
    if (knob.textContent !== String(race.gear)) {
      gear.value = knob.textContent = String(race.gear);
      knob.style.setProperty('--gear-index', String(race.gear - 1));
    }
    if (angle === drawnAngle) return;
    drawnAngle = angle;
    wheel.setAttribute('aria-valuenow', angle);
    wheel.setAttribute(
      'aria-valuetext',
      Math.abs(angle) <= 5
        ? 'Straight'
        : Math.abs(angle) + ' degrees ' + (angle < 0 ? 'left' : 'right'),
    );
    wheelCtx.clearRect(0, 0, 97, 97);
    start(wheelCtx);
    wheelView(angle);
  }
  let running = false,
    best = 0,
    previous,
    request,
    opener;

  function paint() {
    start(ctx);
    state.race.reduced = state.reduceMotion;
    raceView(state.race, state.time);
    dashboard();
    if (running && !state.race.over) {
      const { next, km } = route(state.race);
      const label = next + '\n' + km.toFixed(1) + ' km';
      if (destination.textContent !== label) destination.textContent = label;
      const message = raceMessage(state.race);
      if (status.textContent !== message) status.textContent = message;
    }
    const score = scoreOf(state.race);
    best = Math.max(best, score);
    find('score').textContent = score;
    find('best').textContent = best;
  }
  function run(phase, message) {
    running = phase === 'driving';
    element.dataset.phase = phase;
    ignition.disabled = phase !== 'start' && phase !== 'over';
    find('keyLabel').textContent = ignition.disabled ? 'On' : 'Start';
    gear.disabled = !running;
    button.hidden = phase !== 'over' && phase !== 'paused';
    ignition.setAttribute(
      'aria-label',
      ignition.disabled ? 'Ignition on' : 'Start',
    );
    wheel.setAttribute('aria-disabled', String(!running));
    if (!running) {
      key = 0;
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
      find('title').textContent =
        phase === 'paused'
          ? 'Paused'
          : phase === 'over'
            ? 'Game Over'
            : 'Skyway HEX';
      button.textContent = phase === 'paused' ? 'Resume' : 'Play again';
    }
    status.textContent = message;
    element.dataset.running = running;
  }
  function frame(t) {
    // A slow frame slows the race instead of skipping past a car.
    const { air, boost, bump, arrivals } = state.race;
    const dt = Math.min(0.04, (t - (previous ?? t)) / 1000);
    if (key) steer(state.race, state.race.angle + key * dt * 600);
    advance(state.race, dt);
    if (state.race.arrivals > arrivals) audio.chirp(520, 1040);
    if (!bump && state.race.bump) audio.chirp(118, 72);
    if (!air && state.race.air) audio.chirp(330, 660);
    if (!boost && state.race.boost) audio.chirp(660, 990);
    previous = t;
    paint();
    if (!state.race.over) {
      request = requestAnimationFrame(frame);
      return;
    }
    const restoreFocus = element.contains(document.activeElement);
    run('over', 'Game over. You scored ' + scoreOf(state.race) + '.');
    if (restoreFocus) button.focus({ preventScroll: true });
    audio.chirp(196, 98);
    if (!state.reduceMotion) {
      const crash = (now) => {
        state.race.impact = Math.min(1, (now - t) / 380);
        paint();
        if (state.race.impact < 1) request = requestAnimationFrame(crash);
      };
      request = requestAnimationFrame(crash);
    }
    repaint();
  }
  function pause() {
    if (!running) return;
    const focused = element.contains(document.activeElement);
    run('paused', 'Paused');
    if (focused) button.focus({ preventScroll: true });
  }
  function updateCamera() {
    const next = state.race.overhead ? '3D' : '2D';
    camera.textContent = next;
    camera.setAttribute('aria-label', 'Switch race to ' + next);
    paint();
    repaint();
  }
  camera.onclick = () => {
    state.race.overhead = !state.race.overhead;
    updateCamera();
  };
  function reset() {
    const overhead =
      state.race?.overhead ?? document.body.dataset.view === '2d';
    state.race = newRace(true);
    state.race.overhead = overhead;
    updateCamera();
  }
  function open(from) {
    if (element.hidden) {
      element.hidden = false;
      opener = from;
      reset();
      run('start', 'Turn rim · Shift ↑ ↓ · Home centers');
    }
    (cover.hidden ? pauseButton : button.hidden ? ignition : button).focus({
      preventScroll: true,
    });
  }
  /** Returns whether the game was open, so Escape does one thing at a time. */
  function close(restore = false) {
    if (element.hidden) return false;
    run('closed', '');
    element.hidden = true;
    state.race = null;
    repaint();
    if (restore) opener?.focus({ preventScroll: true });
    return true;
  }
  ignition.onclick =
    pauseButton.onclick =
    button.onclick =
      () => {
        if (running) return pause();
        if (state.race.over) reset();
        audio.chirp(392, 784);
        run('driving', 'Go!');
        pauseButton.focus({ preventScroll: true });
      };
  find('close').onclick = () => close(true);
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
    key = 0;
    grip = event.pointerId;
    lastAngle = bearing(event);
    wheel.setPointerCapture(grip);
  };
  wheel.onpointermove = (event) => {
    if (!running || event.pointerId !== grip) return;
    const next = bearing(event);
    if (next !== undefined && lastAngle !== undefined) {
      // Unwrap the seam at nine o'clock.
      const delta = ((next - lastAngle + 540) % 360) - 180;
      steer(state.race, state.race.angle + delta);
      dashboard();
    }
    lastAngle = next;
  };
  wheel.onpointerup =
    wheel.onpointercancel =
    wheel.onlostpointercapture =
      (event) => {
        if (event.pointerId === grip) grip = undefined;
      };
  const direction = (event) =>
    ({ arrowleft: -1, a: -1, arrowright: 1, d: 1 })[event.key.toLowerCase()];
  document.addEventListener('keydown', (event) => {
    if (!running || event.ctrlKey || event.metaKey || event.altKey) return;
    const step = { arrowup: 1, w: 1, arrowdown: -1, s: -1 }[
      event.key.toLowerCase()
    ];
    if (step) {
      event.preventDefault();
      if (!event.repeat) selectGear(state.race.gear + step);
      return;
    }
    if (grip !== undefined) return;
    if (event.key === 'Home') {
      event.preventDefault();
      key = 0;
      steer(state.race, 0);
    } else if (direction(event)) {
      event.preventDefault();
      if (event.repeat) return;
      key = direction(event);
      steer(state.race, state.race.angle + key * 10);
    } else return;
    dashboard();
  });
  document.addEventListener('keyup', (event) => {
    if (key === direction(event)) key = 0;
  });
  window.addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  return { open, close, pause };
}
