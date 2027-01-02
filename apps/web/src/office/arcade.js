import { readRaceBest, writeRaceBest } from '../desktop/storage';
import * as audio from './audio';
import { gaugeView, wheelView } from './dash';
import { createFramebuffer } from './framebuffer';
import { raceView } from './highway';
import { icon } from './icons';
import { onMotionChange, reducesMotion } from './motion';
import { context2d, start } from './pixel';
import { beaten, count, fresh, newTally, openGoals, reach } from './goals';
import { createRadio } from './radio';
import {
  advance,
  createClock,
  glimpse,
  route,
  raceMessage,
  noticed,
  newRace,
  placeOf,
  scoreOf,
  steer,
  speed,
  cruise,
  shift,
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
  bend: [784, 1047],
  speeding: [990, 660],
  coin: [988, 1319],
  heart: [659, 1319],
};
// What a screen reader hears. The rest would talk over these.
const spoken = new Set([
  'block',
  'arrival',
  'horn',
  'siren',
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
const touch = matchMedia('(pointer: coarse)').matches;
const hint = touch
  ? 'Hold ← → to steer · ↑ ↓ to shift'
  : '← → Steer · ↑ ↓ Shift · Esc Pause';
// For a first race: 2.5 seconds each, counted while nothing else is said. The
// title has just shown the controls.
const tips = [
  'Gear 6 pays ×2.8',
  'Sharp bend? Shift down',
  'Three crashes end the race',
  'Blue bolts give you nitro',
  'Red stripe? Leave that lane',
];
const fall = 620; // Milliseconds to watch a crash before the result shows.
const cranking = 780; // Milliseconds until the engine runs: --motion-loop.
const nudge = 180; // How long a press without a finger steers.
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
  const pads = [...find('pads').children];
  const faster = find('faster'),
    slower = find('slower');
  const announce = readout('status'),
    ticker = readout('ticker'),
    destination = readout('destination'),
    score = readout('score'),
    best = readout('best'),
    worth = readout('worth'),
    plate = readout('cheer'),
    recap = readout('recap'),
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
    saved = readRaceBest(session.run.rules.version),
    // What counts towards the goals, and which of them are reached by now.
    tally = newTally(),
    reached = saved.goals,
    // Races in a row without a new goal.
    dry = 0,
    previous,
    request;
  // The rim turns by fractions of a degree. The race gets whole ones.
  let rim = 0;
  let grip, lastAngle;
  // Held steering keys and fingers on the road, each with its side. The last
  // one pressed is in charge.
  let held = [];
  // Time left until the engine catches, whether this is a first race, and how
  // long nothing else has been said in it.
  let crank = 0,
    newcomer = false,
    quiet = 0;
  // The picture stands still for a moment after a collision.
  let hold = 0;
  // Good news from outside the race itself, and how long it still shows.
  let cheer = '',
    cheerLeft = 0,
    record = false;
  function celebrate(text) {
    cheer = text;
    cheerLeft = 1600;
    audio.fanfare();
    announce(text);
  }
  /** Looks for a new best score and for goals reached since the last look. */
  function follow(race) {
    const now = reach(saved.goals, reached, tally, race, dry);
    const [goal] = fresh(now, reached);
    reached = now;
    if (goal) celebrate('Goal! ' + goal);
    else if (!record && saved.score && scoreOf(race) > saved.score) {
      record = true;
      celebrate('New best score!');
    }
  }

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
    release(source);
    held.push({ source, side });
    showHeld();
    if (grip === undefined) turn(rim + side * 10);
  }
  function release(source) {
    held = held.filter((other) => other.source !== source);
    showHeld();
  }
  function showHeld() {
    const side = held.at(-1)?.side;
    pads.forEach((pad, i) =>
      pad.toggleAttribute('data-held', side === 2 * i - 1),
    );
  }
  function selectGear(value) {
    if (!running) return;
    shift(session.run, value);
    dashboard();
  }
  let shownAngle, shownGear, shownWorth;
  function dashboard() {
    const race = session.run;
    const kmh = race.ticks && !race.over ? Math.round(speed(race) * 180) : 0;
    speedText(kmh);
    // The needles sweep once while the engine starts. The numbers stay true.
    const sweep = crank && Math.sin((Math.PI * crank) / cranking);
    speedDial(Math.round(sweep * 240) || kmh);
    const nitro = race.over
      ? 0
      : Math.ceil((100 * race.boost) / race.rules.boost.seconds);
    nitroText(nitro + '%');
    nitroDial(Math.round(sweep * 100) || nitro);
    const { angle } = race;
    const signal = Math.abs(angle) <= 5 ? '' : angle < 0 ? 'left' : 'right';
    if (element.dataset.signal !== signal) element.dataset.signal = signal;
    if (shownGear !== race.gear) {
      shownGear = race.gear;
      gear.value = find('knob').textContent = String(race.gear);
      gear.setAttribute(
        'aria-valuetext',
        race.gear + ', points times ' + race.rules.gearPoints[race.gear - 1],
      );
      find('knob').style.setProperty('--gear-index', String(race.gear - 1));
      // A disabled button would lose its focus on the way.
      faster.setAttribute('aria-disabled', String(race.gear === 6));
      slower.setAttribute('aria-disabled', String(race.gear === 1));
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
      const news = raceMessage(race);
      // By then he knows how to drive.
      const help = race.seconds < 20 ? hint : '';
      ticker(news || (newcomer && tips[Math.floor(quiet / 2500)]) || help);
    }
    score(scoreOf(race));
    best(saved.score);
    plate(cheerLeft > 0 ? cheer : '');
    if (race.worth !== shownWorth) {
      // A short beat with every gear that counts.
      if (!session.still)
        find('worth').animate([{ scale: 1.6 }, { scale: 1 }], 220);
      shownWorth = race.worth;
      worth('×' + race.worth.toFixed(1));
    }
  }
  /** @param {'start' | 'driving' | 'paused' | 'crash' | 'over'} phase */
  function run(phase, message) {
    running = phase === 'driving';
    element.dataset.phase = phase;
    ignition.disabled = phase !== 'start' && phase !== 'over';
    keyLabel(ignition.disabled ? 'On' : 'Start');
    for (const control of [gear, faster, slower, ...pads])
      control.disabled = !running;
    button.hidden = phase !== 'over' && phase !== 'paused';
    ignition.setAttribute(
      'aria-label',
      ignition.disabled ? 'Ignition on' : 'Start',
    );
    wheel.setAttribute('aria-disabled', String(!running));
    if (!running) {
      crank = 0;
      audio.engine(null);
      held = [];
      showHeld();
      if (grip !== undefined && wheel.hasPointerCapture(grip))
        wheel.releasePointerCapture(grip);
      grip = undefined;
    }
    element.toggleAttribute('data-crank', crank > 0);
    cancelAnimationFrame(request);
    previous = undefined;
    if (running) request = requestAnimationFrame(frame);
    cover.hidden = running || phase === 'crash';
    pauseButton.hidden = !running;
    if (!running) {
      title(
        { paused: 'Paused', over: record ? 'New best!' : 'Game Over' }[phase] ??
          'Skyway HEX',
      );
      const next = openGoals(reached, dry);
      find('goal').replaceChildren(
        ...[next.title, ...next.names].map((text) => {
          const line = document.createElement('span');
          line.textContent = text;
          return line;
        }),
      );
      button.textContent = phase === 'paused' ? 'Resume' : 'Play again';
    }
    announce(message);
    ticker(phase === 'paused' ? hint : message);
    element.dataset.running = running;
  }
  function frame(t) {
    const race = session.run;
    const passed = t - (previous ?? t);
    previous = t;
    if (hold > 0) {
      hold -= passed;
      request = requestAnimationFrame(frame);
      return;
    }
    if (crank) {
      crank = Math.max(0, crank - passed);
      if (!crank) element.removeAttribute('data-crank');
      paint();
      request = requestAnimationFrame(frame);
      return;
    }
    const ticks = clock.due(passed / 1000);
    const heard = new Set();
    if (!raceMessage(race)) quiet += passed;
    cheerLeft -= passed;
    for (let i = 0; i < ticks; i++) {
      followKeys();
      for (const event of advance(race)) {
        const { type } = event;
        count(tally, event, race);
        if (sounds[type]) audio.chirp(...sounds[type]);
        // Two things at once are both heard.
        if (type === 'notice') heard.add(noticed(event));
        else if (spoken.has(type)) heard.add(raceMessage(race));
        if (type !== 'hit' && type !== 'crash') continue;
        audio.thud(type === 'crash' ? 2 : 1);
        if (session.still) continue;
        hold = type === 'crash' ? 0 : 70;
        navigator.vibrate?.(type === 'crash' ? 120 : 60);
      }
    }
    if (heard.size) announce([...heard].join('. '));
    if (ticks) follow(race);
    paint();
    // Shifting up drops the revs, and shifting down makes the engine howl.
    const revs = race.seconds < 0.4 ? 1.3 : speed(race) / cruise(race);
    audio.engine(race.over ? null : Math.min(1.3, revs));
    if (race.over) crash(t);
    else request = requestAnimationFrame(frame);
  }
  /** Keeps the score and the goals. Another tab may have saved better ones. */
  function save(race) {
    const { version } = race.rules;
    const other = readRaceBest(version);
    const score = Math.max(saved.score, other.score, scoreOf(race));
    reached |= other.goals;
    writeRaceBest(version, score, reached);
    return score;
  }
  /** Leaves a moment to see what happened, and to lift a finger that was still
   * steering, before the result covers the road. */
  function crash(t) {
    const focused = element.contains(document.activeElement);
    const before = saved.score;
    const { goals } = saved;
    saved = { score: save(session.run), goals: reached };
    dry = reached === goals ? dry + 1 : 0;
    run('crash', 'Crash!');
    const spin = (now) => {
      const past = now - t;
      if (!session.still)
        session.impact = Math.max(0, Math.min(1, (past - 120) / 380));
      paint();
      if (past < fall) request = requestAnimationFrame(spin);
      else finish(before, focused);
    };
    request = requestAnimationFrame(spin);
  }
  function finish(before, focused) {
    const race = session.run;
    const points = scoreOf(race);
    const number = (value) => value.toLocaleString('en');
    const { medals } = race.rules;
    const won = medals.filter((medal) => points >= medal.points).at(-1);
    const goal = medals.find((medal) => points < medal.points);
    const medal = won && won.name + ' medal';
    const short = before > points && number(before - points + 1) + ' to beat';
    subtitle(
      [
        medal,
        short
          ? short + ' your best'
          : goal && number(goal.points - points) + ' to ' + goal.name,
      ]
        .filter(Boolean)
        .join(' · '),
    );
    const passed = beaten(tally);
    recap(
      [
        placeOf(race.arrivals) + ', level ' + (race.arrivals + 1),
        passed && passed + (passed > 1 ? ' rivals' : ' rival') + ' passed',
        tally.streak > 1 && tally.streak + ' close in a row',
      ]
        .filter(Boolean)
        .join(' · '),
    );
    run(
      'over',
      (record ? 'New best score! ' : 'Game over. ') +
        'You scored ' +
        points +
        '.' +
        (medal ? ' ' + medal + '.' : '') +
        ' ' +
        Object.values(openGoals(reached, dry)).flat().join('. ') +
        '.',
    );
    if (focused) button.focus({ preventScroll: true });
  }
  function pause() {
    if (!running) return;
    const focused = element.contains(document.activeElement);
    save(session.run);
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
    const again = session.run.over;
    clock = createClock();
    rim = 0;
    session = {
      run: newRace({ launch: true, seed: Math.floor(Math.random() * 2 ** 32) }),
      camera: session.camera,
      still: reducesMotion(),
      impact: 0,
    };
    // The first race starts in first gear. Later ones get going faster.
    if (again) shift(session.run, 2);
    tally = newTally();
    newcomer = !saved.score;
    record = false;
    cheerLeft = hold = 0;
    quiet = 0;
    updateCamera();
  }
  function drive() {
    if (session.run.over) reset();
    // Only the first start takes a moment. Another try goes at once.
    if (element.dataset.phase === 'start' && !session.still) {
      crank = cranking;
      audio.crank();
    } else audio.chirp(392, 784);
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
    // These follow the finger itself, below.
    if (pressed?.closest('.drive')) return;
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

  // Hold the left or right half of the road, or of the two arrows. A thumb can
  // slide from one side to the other.
  for (const area of [find('screen'), find('pads')]) {
    const sideOf = (event) => {
      const { left, width } = area.getBoundingClientRect();
      return event.clientX < left + width / 2 ? -1 : 1;
    };
    area.onpointerdown = (event) => {
      if (!running || event.button !== 0) return;
      area.setPointerCapture(event.pointerId);
      press(event.pointerId, sideOf(event));
    };
    area.onpointermove = (event) => {
      const mine = held.find(({ source }) => source === event.pointerId);
      if (mine && mine.side !== sideOf(event))
        press(event.pointerId, sideOf(event));
    };
    area.onpointerup =
      area.onpointercancel =
      area.onlostpointercapture =
        (event) => release(event.pointerId);
  }
  // A key or a screen reader presses without a pointer, and without a length.
  const pressed = (event) => event.detail === 0 && running;
  pads.forEach((pad, i) => {
    pad.onclick = (event) => {
      if (!pressed(event)) return;
      press(pad, 2 * i - 1);
      setTimeout(() => release(pad), nudge);
    };
  });
  for (const [paddle, step] of [
    [faster, 1],
    [slower, -1],
  ]) {
    const shiftOnce = () => selectGear(session.run.gear + step);
    paddle.onpointerdown = (event) => event.button === 0 && shiftOnce();
    paddle.onclick = (event) => pressed(event) && shiftOnce();
  }

  document.addEventListener('keydown', (event) => {
    // Escape does one thing at a time: pause, then go back to the office.
    if (event.key === 'Escape') {
      if (event.repeat) return;
      if (running) pause();
      // Not in the moment between a crash and its result.
      else if (element.dataset.phase !== 'crash') find('close').click();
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
      showHeld();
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
  find('prompt').textContent = touch
    ? 'Tap the key to start'
    : 'Press Enter to start';
  reset();
  followMotion();
  run('start', hint);
  // Ready for Enter.
  ignition.focus({ preventScroll: true });
}
