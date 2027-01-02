import {
  readRaceBest,
  readRacePaint,
  writeRaceBest,
  writeRacePaint,
} from '../desktop/storage';
import * as audio from './audio';
import { gaugeView, wheelView } from './dash';
import { createFramebuffer } from './framebuffer';
import { createGamepad } from './gamepad';
import { posed, raceView } from './highway';
import { icon } from './icons';
import { onMotionChange, reducesMotion } from './motion';
import { context2d, start } from './pixel';
import {
  beaten,
  count,
  countGoals,
  fresh,
  newTally,
  openGoals,
  reach,
} from './goals';
import { createRadio } from './radio';
import {
  advance,
  bendy,
  brake,
  createClock,
  glimpse,
  ignite,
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
  sparks,
} from './race';
import { maxRise } from './tone';
import { coats } from './vehicles';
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
  drift: [784, 1568],
  slip: [196, 147],
  coin: [988, 1319],
  heart: [659, 1319],
};
/** When the sparks of a drift change color.
 * @type {[number, number][]} */
const rising = [
  [523, 659],
  [659, 784],
  [784, 1047],
];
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
// when nobody holds the wheel, and when it follows the stick of a controller.
const keyTurn = 5,
  keyReturn = 9,
  selfCenter = 6,
  stickTurn = 12;
const shiftKeys = { arrowup: 1, w: 1, arrowdown: -1, s: -1 };
const touch = matchMedia('(pointer: coarse)').matches;
const hints = {
  keys: '← → Steer · ↑ ↓ Shift · Space Nitro · X Drift',
  touch: 'Hold ← → to steer · ↑ ↓ to shift',
  pad: 'Stick Steer · R1 L1 Shift · X Nitro · R2 Drift',
};
// For a first race: 2.5 seconds each, counted while nothing else is said. The
// title has just shown the controls.
const tips = [
  'Fire nitro for points ×1.5',
  'Hold Drift in a bend',
  'Let go before the bend ends',
  'Blue bolts fill the tank',
  'Gear 6 pays ×2.8',
  'Sharp bend? Shift down or drift',
  'Close passes bring more nitro',
  'Follow a car closely for nitro',
  'Red stripe? Leave that lane',
];
const fall = 620; // Milliseconds to watch a crash before the result shows.
const cranking = 780; // Milliseconds until the engine runs: --motion-loop.
const twirling = 1400; // Milliseconds for a turn that shows all of the car.
const nudge = 180; // How long a press without a finger steers.
// Next to Space for the left hand, and for the right one of whoever steers
// with A and D.
const brakeKeys = new Set(['x', 'c', 'k']);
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
  const nitro = find('nitro');
  const drift = find('drift');
  const road = find('screen');
  const paintButton = find('paint');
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
    coatName = readout('coat'),
    title = readout('title');
  const speedDial = instrument('tach', (value) => gaugeView(value, false)),
    nitroDial = instrument('fuel', (value) => gaugeView(value, true)),
    rimPicture = instrument('wheel', wheelView);

  const radio = createRadio(find, music);

  /** The race, and how the visitor looks at it.
   * @type {{ run: ReturnType<typeof newRace> } & RaceLook} */
  let session = { run: newRace(), camera: view, rise: 0 };
  let clock = createClock();
  let running = false,
    ended = 0,
    saved = readRaceBest(session.run.rules.version),
    // What counts towards the goals, and which of them are reached by now.
    tally = newTally(),
    reached = saved.goals,
    coat = readRacePaint(),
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
  // From facing the visitor back to the road, and how much of that is left.
  let swing = 0,
    facing = 0;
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

  /** How many coats of paint the goals have brought so far. */
  const unlocked = (done = reached) =>
    coats.filter(({ goals }) => countGoals(done) >= goals).length;
  function showCoat(text) {
    coat = coat < unlocked() ? coat : 0;
    session.coat = coat;
    const { name, color } = coats[coat];
    paintButton.firstElementChild.style.background = color;
    paintButton.setAttribute('aria-label', 'Paint: ' + name);
    coatName(text ?? name);
    paintButton.parentElement.toggleAttribute('data-news', !!text);
  }
  paintButton.onclick = () => {
    const next = coats[unlocked()];
    coat++;
    // After the last one he has comes what the next one takes, then the first.
    const first = coat >= unlocked();
    showCoat(first && next ? next.name + ': ' + next.goals + ' goals' : null);
    writeRacePaint(coat);
    twirl(twirling);
    announce(
      coats[coat].name +
        (first && next
          ? '. ' + next.name + ' takes ' + next.goals + ' goals'
          : ''),
    );
    paint();
  };

  /** Turns the car around once between races, to show it from every side. */
  function twirl(duration) {
    if (session.still) return;
    // After a crash it has already spun to face the visitor.
    const rest = session.run.over ? 0 : posed;
    const end = rest + 2 * Math.PI;
    const from = session.spin ?? rest;
    const begin = performance.now();
    const step = (now) => {
      const left = Math.max(0, 1 - Math.max(0, now - begin) / duration);
      session.spin = left ? end - (end - from) * left ** 3 : rest;
      paint();
      if (left) request = requestAnimationFrame(step);
    };
    cancelAnimationFrame(request);
    request = requestAnimationFrame(step);
  }

  const pad = createGamepad((press) => {
    // Another window can have the focus while this one is still in sight.
    if (!document.hasFocus()) return;
    if (press === 'camera') camera.click();
    else if (running) {
      if (press === 'nitro') fire();
      else if (press === 'pause') pause();
      else selectGear(session.run.gear + (press === 'up' ? 1 : -1));
    } else if (
      (press === 'nitro' || press === 'pause') &&
      element.dataset.phase !== 'crash' &&
      !(press === 'nitro' && tooSoon())
    )
      drive();
  });
  const hint = () => hints[pad.connected() ? 'pad' : touch ? 'touch' : 'keys'];
  function fire() {
    if (!running || crank) return;
    if (ignite(session.run)) {
      audio.whoosh();
      shake(0.5, 160, 30);
    } else audio.chirp(196, 165);
    dashboard();
  }
  /** In the hands: a controller rumbles, and a phone buzzes. */
  function shake(strength, duration, buzz) {
    if (session.still) return;
    pad.rumble(strength, duration);
    navigator.vibrate?.(buzz);
  }
  /** The picture takes the height that the dashboard leaves, as more sky. */
  function fit() {
    road.height = 192;
    const scale = road.getBoundingClientRect().width / road.width;
    const spare = window.innerHeight - element.getBoundingClientRect().height;
    const rise = Math.floor(Math.max(0, spare) / scale);
    session.rise = Math.min(maxRise, rise);
    road.height += session.rise;
  }

  function turn(degrees) {
    rim = Math.max(-90, Math.min(90, degrees));
    steer(session.run, rim);
  }
  /** The wheel turns with a held key, and back to the center by itself when
   * nobody holds it, as in a real car. */
  function followKeys() {
    if (pad.braking() !== brakes.has(pad)) grab(pad, pad.braking());
    if (grip !== undefined) return;
    const side = held.at(-1)?.side;
    const stick = pad.side();
    if (side) turn(rim + side * (rim * side < 0 ? keyReturn : keyTurn));
    else if (stick) {
      const way = stick * 90 - rim;
      turn(rim + Math.max(-stickTurn, Math.min(stickTurn, way)));
    } else if (rim)
      turn(Math.sign(rim) * Math.max(0, Math.abs(rim) - selfCenter));
  }
  // The keys and fingers that hold the handbrake
  const brakes = new Set();
  function grab(source, on) {
    if (on && running) brakes.add(source);
    else brakes.delete(source);
    brake(session.run, brakes.size > 0);
    drift.setAttribute('aria-pressed', String(brakes.size > 0));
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
  let shownAngle,
    shownGear,
    shownWorth,
    shownCharges,
    shownTier = 0;
  function dashboard() {
    const race = session.run;
    const kmh = race.ticks && !race.over ? Math.round(speed(race) * 180) : 0;
    speedText(kmh);
    // The needles sweep once while the engine starts. The numbers stay true.
    const sweep = crank && Math.sin((Math.PI * crank) / cranking);
    speedDial(Math.round(sweep * 240) || kmh);
    const { most, charge } = race.rules.tank;
    const full = race.over ? 0 : Math.floor((100 * race.tank) / most);
    nitroText(full + '%');
    nitroDial(Math.round(sweep * 100) || full);
    const charges = Math.floor(race.tank / charge);
    if (shownCharges !== charges) {
      shownCharges = charges;
      nitro.dataset.charges = charges;
      nitro.setAttribute('aria-disabled', String(!charges));
    }
    nitro.toggleAttribute('data-burning', race.boost > 0);
    // It lights up in every bend that is tight enough.
    const tier = sparks(race);
    drift.dataset.charges = tier;
    drift.toggleAttribute('data-burning', race.drift !== 0);
    drift.toggleAttribute('data-late', race.late > 0);
    drift.toggleAttribute('data-ready', running && bendy(race));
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
      const help = race.seconds < 20 ? hint() : '';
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
    for (const control of [gear, faster, slower, nitro, drift, ...pads])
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
      audio.squeal(null);
      for (const source of brakes) grab(source, false);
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
    ticker(phase === 'paused' ? hint() : message);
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
    if (swing) {
      swing = Math.max(0, swing - passed);
      const left = swing / cranking;
      session.spin = facing * left * left * (3 - 2 * left);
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
        if (event.dust) audio.chirp(784, 1319);
        // Two things at once are both heard.
        if (type === 'notice') heard.add(noticed(event));
        else if (spoken.has(type)) heard.add(raceMessage(race));
        if (type !== 'hit' && type !== 'crash') continue;
        audio.thud(type === 'crash' ? 2 : 1);
        if (session.still) continue;
        hold = type === 'crash' ? 0 : 70;
        if (type === 'crash') shake(1, 400, 120);
        else shake(0.8, 220, 60);
      }
    }
    if (heard.size) announce([...heard].join('. '));
    if (ticks) follow(race);
    paint();
    // Shifting up drops the revs, and shifting down makes the engine howl.
    const revs = race.seconds < 0.4 ? 1.3 : speed(race) / cruise(race);
    const out = Math.abs(race.slide);
    audio.engine(race.over ? null : Math.min(1.3, revs + 0.2 * out));
    audio.squeal(race.drift && !race.air ? out : null);
    const tier = sparks(race);
    if (tier > shownTier) {
      audio.chirp(...rising[tier - 1]);
      shake(0.2 * tier, 60, 12);
    }
    shownTier = tier;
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
    const { goals } = saved;
    const before = { score: saved.score, coats: unlocked(goals) };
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
    const short =
      before.score > points && number(before.score - points + 1) + ' to beat';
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
    const fresher = unlocked() > before.coats;
    showCoat(fresher ? 'New: ' + coats[unlocked() - 1].name + '!' : null);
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
        (fresher ? ' New paint for the car.' : '') +
        ' ' +
        Object.values(openGoals(reached, dry)).flat().join('. ') +
        '.',
    );
    ended = performance.now();
    if (focused) button.focus({ preventScroll: true });
  }
  /** Whoever still fires nitro does not mean Play again. */
  function tooSoon() {
    return element.dataset.phase === 'over' && performance.now() - ended < 600;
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
      rise: session.rise,
      coat,
      still: reducesMotion(),
      impact: 0,
      spin: 0,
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
    const fresh = session.run.ticks === 0 || session.run.over;
    if (fresh) {
      const turned = (session.spin ?? 0) + (session.impact ?? 0) * posed;
      // The short way around
      facing = ((turned + Math.PI) % (2 * Math.PI)) - Math.PI;
    }
    if (session.run.over) reset();
    swing = fresh && !session.still ? cranking : 0;
    if (!swing) session.spin = 0;
    // Only the first start takes a moment. Another try goes at once.
    if (element.dataset.phase === 'start' && !session.still) {
      crank = cranking;
      audio.crank();
    } else audio.chirp(392, 784);
    radio.start();
    run('driving', 'Go!');
    nitro.focus({ preventScroll: true });
  }
  ignition.onclick = button.onclick = drive;
  pauseButton.onclick = pause;
  // Focus moves from Start to Nitro, and after a race to Play again. A held
  // key would press both in turn, so it counts only where it went down.
  /** @type {EventTarget | null} */
  let aimed = null;
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      if (!event.repeat)
        aimed = event.key === ' ' && tooSoon() ? null : event.target;
      if (aimed !== event.target || (event.repeat && event.key === 'Enter'))
        event.preventDefault();
    },
    true,
  );
  document.addEventListener(
    'keyup',
    (event) => {
      if (event.key === ' ' && aimed !== event.target) event.preventDefault();
    },
    true,
  );
  // Browsers click for the first finger only. The other hand needs to reach
  // Pause and the radio while a thumb holds the wheel.
  element.addEventListener('pointerup', (event) => {
    if (event.isPrimary || event.pointerType !== 'touch') return;
    const pressed = event.target.closest('button');
    // These follow the finger itself, below.
    if (pressed?.closest('.drive, .nitro, .drift')) return;
    const lifted = document.elementFromPoint(event.clientX, event.clientY);
    if (pressed?.contains(lifted)) pressed.click();
  });
  // Space stays with nitro after a click on the camera or the radio. Fingers
  // have no Space, and a screen reader that taps for them keeps its place.
  element.addEventListener('click', (event) => {
    if (running && event.detail && event.pointerType !== 'touch')
      nitro.focus({ preventScroll: true });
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
  for (const area of [road, find('pads')]) {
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

  // The focus stays on Nitro, so that Space still means nitro meanwhile.
  drift.onmousedown = (event) => event.preventDefault();
  drift.onpointerdown = (event) => {
    if (event.button !== 0) return;
    grab(drift, false);
    drift.setPointerCapture(event.pointerId);
    grab(event.pointerId, true);
  };
  drift.onpointerup =
    drift.onpointercancel =
    drift.onlostpointercapture =
      (event) => grab(event.pointerId, false);
  // Without a finger to hold it, a press switches it on or off.
  drift.onclick = (event) => pressed(event) && grab(drift, !brakes.has(drift));

  nitro.onpointerdown = (event) => event.button === 0 && fire();
  nitro.onclick = (event) => pressed(event) && fire();
  // It fires when Space goes down, and not again when it comes up.
  nitro.onkeyup = (event) => event.key === ' ' && event.preventDefault();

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
    if (key === ' ') {
      // Whoever moved on to another button with Tab means that one.
      const other = document.activeElement?.closest('button, a');
      if (other && other !== nitro) return;
      event.preventDefault();
      if (!event.repeat) fire();
    } else if (brakeKeys.has(key)) grab(key, true);
    else if (shiftKeys[key]) {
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
  document.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    release('key' + steerKeys[key]);
    if (brakeKeys.has(key)) grab(key, false);
  });
  window.addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  function followMotion() {
    session.still = reducesMotion();
    document.body.classList.toggle('reduce-motion', session.still);
    if (!session.still) return;
    // Whatever turns now comes to rest at once.
    const { phase } = element.dataset;
    swing = session.spin = 0;
    if (phase === 'start') session.spin = posed;
    if (phase === 'crash' || phase === 'over') session.impact = 1;
    if (phase !== 'start' && phase !== 'over') return;
    cancelAnimationFrame(request);
    paint();
  }
  onMotionChange(followMotion);
  find('prompt').textContent = touch
    ? 'Tap the key to start'
    : 'Press Enter to start';
  reset();
  showCoat();
  session.spin = posed;
  followMotion();
  window.addEventListener('resize', () => {
    fit();
    paint();
  });
  // The lettering can change the height of the lines around the picture.
  void document.fonts.ready.then(() => {
    fit();
    paint();
  });
  run('start', hint());
  // Only now is the line below the picture as high as it stays.
  fit();
  paint();
  twirl(2 * twirling);
  // Ready for Enter.
  ignition.focus({ preventScroll: true });
}
