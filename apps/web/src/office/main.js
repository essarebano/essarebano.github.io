import './style.css';
import { createRoom } from './scene';
import {
  tvMode,
  television,
  handheld,
  consoleCenter,
  gamepadCenter,
} from './gaming';
import { bag, miniCenter, kvmCenter, notebook, cans, light, mug } from './desk';
import { monitor, portrait, activity } from './screens';
import { createDetail } from './details';
import { model, corkCenter, pegCenter, clockCenter } from './decor';
import { seat, beginMotion } from './chair';
import { moodAt, plushPose, touchdown } from './dedenne/mood';
import {
  readPreferences,
  readOfficeView,
  writeOfficeView,
  readOfficeMotion,
  writeOfficeMotion,
  readOfficeMuted,
  writeOfficeMuted,
  readOfficeGuest,
  writeOfficeGuest,
  readOfficeMarked,
  writeOfficeMarked,
} from '../desktop/storage';
import { icon } from './icons';
import { calendarCenter } from './calendar';
import { pins } from './pins';
import * as audio from './audio';
import landscape from '../desktop/coast.svg?no-inline';
import { createArcade } from './arcade';
import { isDarkPeriod, timeOfDay } from '../daytime';
import { about, deskDevices, labelOf, names } from './objects';
import { createPlacement } from './beside';
import { createMessages } from './messages';
import { createMarkers } from './markers';

const $ = (s) => document.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
// A choice made in the room wins over the system setting.
function reducesMotion() {
  const animate = readOfficeMotion();
  return animate === undefined
    ? reduced.matches || readPreferences().reduceMotion
    : !animate;
}
const initialTime = new Date();
const period = timeOfDay(initialTime);
const state = {
  now: initialTime,
  reduceMotion: reducesMotion(),
  time: period,
  channel: tvMode(period),
  ps4: false,
  race: null,
  deckOn: activity(period) === 'evening',
  portraitOn: true,
  sleeping: false,
  mode: 'auto',
  lights: true,
  playing: false,
  laptop: false,
  bagOpen: false,
  empty: false,
};
let scene = createRoom($('#scene'), state, readOfficeView(), loseRoom);
const placement = createPlacement(
  [$('.controls'), $('#look'), $('#enter')],
  (key) => scene.bounds(key),
);
const messages = createMessages($('#tooltip'), $('#toast'), placement);
const detail = createDetail($('#detail'), placement, state, () => {
  mark();
  followBag();
});
const arcade = createArcade($('#race'), state, () => scene.refresh('tv'));
const touch = matchMedia('(pointer:coarse)').matches;
const twice = touch ? 'Double-tap' : 'Double-click';
let phase = 'room';
let clockTimer;
let calendarDate;
function syncClock() {
  clearTimeout(clockTimer);
  const now = new Date();
  state.now = now;
  // Realign after every tick, including delayed timers and tab restores.
  if (!document.hidden)
    clockTimer = setTimeout(syncClock, 1000 - now.getMilliseconds());

  const value = now.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  if ($('#time span').textContent !== value) {
    $('#time span').textContent = value;
    $('#login time').textContent = value.split(' ')[0];
  }
  const date = now.toDateString();
  const dateChanged = calendarDate !== date;
  if (dateChanged) {
    calendarDate = date;
    $('[data-object=calendar]').setAttribute(
      'aria-description',
      now.toLocaleDateString('en-US', { dateStyle: 'full' }),
    );

    $('#date').textContent = now.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
  }
  const exact = now.toLocaleTimeString('en-US');
  $('[data-object=clock]').setAttribute('aria-description', exact);
  detail.refresh();

  const time = state.mode === 'auto' ? timeOfDay(now) : state.mode;
  if (time !== state.time) setLighting(time);
  else scene.refreshClock(dateChanged);
}

function setLighting(time) {
  const workspace = activity(time);
  // Sunset and night share one evening. Keep manual channel and power choices at dusk.
  if (workspace !== activity(state.time)) {
    state.channel = tvMode(time);
    state.ps4 = false;
    if (workspace !== 'meeting') state.deckOn = workspace === 'evening';
  }
  state.time = time;
  document.body.dataset.activity = workspace;
  updateTV();
  updateScreens();
  const coffee = $('[data-object=coffee]');
  coffee.hidden = time !== 'morning';
  if (coffee.hidden) {
    if (messages.labels('coffee')) messages.hideLabel();
    state.empty = false;
    sips = 0;
    refreshLabel('coffee');
  }
  for (const option of document.querySelectorAll('[data-mode]'))
    option.setAttribute('aria-pressed', option.dataset.mode === state.mode);
  $('#time i').innerHTML = icon(state.time === 'night' ? 'moon' : 'sun');
  document.body.dataset.time = state.time;
  $('#login').dataset.theme = isDarkPeriod(time) ? 'dark' : 'light';
  scene.refresh();
}
function icons() {
  document
    .querySelectorAll('[data-icon]')
    .forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
}
// Stars twinkle in a few groups. Animating each one separately costs a layer apiece.
const constellations = Array.from({ length: 6 }, (_, i) => {
  const group = document.createElement('div');
  group.style.animationDelay = -i * 0.9 + 's';
  $('#sky').append(group);
  return group;
});
for (let i = 0; i < Math.max(52, Math.min(190, innerWidth * 0.1)); i++) {
  const s = document.createElement('b');
  s.style.cssText =
    'left:' + Math.random() * 100 + '%;top:' + Math.random() * 100 + '%';
  constellations[i % constellations.length].append(s);
}
if (readOfficeMuted() === false) audio.mute(false);
function setMuted(muted) {
  audio.mute(muted);
  writeOfficeMuted(muted);
  updateSound();
  refreshLabel('music');
}
function updateSound() {
  const b = $('#sound');
  b.innerHTML = icon(audio.muted ? 'mute' : 'speaker');
  b.title = audio.muted ? 'Unmute sound' : 'Mute sound';
  b.setAttribute('aria-label', b.title);
}
updateSound();
$('#sound').onclick = () => {
  setMuted(!audio.muted);
  audio.chirp();
};
if (!document.fullscreenEnabled) $('#fullscreen').hidden = true;
$('#fullscreen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    toast('Full screen unavailable');
  }
};
document.onfullscreenchange = () => {
  let el = $('#fullscreen'),
    on = !!document.fullscreenElement;
  el.innerHTML = icon(on ? 'shrink' : 'expand');
  el.title = on ? 'Exit full screen' : 'Full screen';
  el.setAttribute('aria-label', el.title);
};
// Objects answer beside themselves. Other notices stay near the top.
function toast(text) {
  if (phase === 'room') messages.say(text);
}
function answer(key, text) {
  if (phase === 'room') messages.say(about(key, text), key);
}
const lighting = $('#lighting');
const timeControl = $('#time');
function setMenu(open) {
  lighting.hidden = !open;
  timeControl.setAttribute('aria-expanded', open);
}
timeControl.onclick = () => setMenu(lighting.hidden);
function dismissMenu(event) {
  if (
    !lighting.hidden &&
    !lighting.contains(event.target) &&
    !timeControl.contains(event.target)
  )
    setMenu(false);
}
document.addEventListener('pointerdown', dismissMenu);
document.addEventListener('focusin', dismissMenu);
function chooseTime(mode) {
  state.mode = mode;
  setLighting(mode === 'auto' ? timeOfDay(state.now) : mode);
  audio.chirp();
}
for (const option of lighting.querySelectorAll('[data-mode]'))
  option.onclick = () => chooseTime(option.dataset.mode);
function cycleTime() {
  const modes = ['morning', 'day', 'sunset', 'night'];
  chooseTime(modes[(modes.indexOf(state.time) + 1) % modes.length]);
  answer('window', $('[data-mode=' + state.time + ']').textContent);
}
function lights() {
  state.lights = !state.lights;
  $('#lamp').setAttribute('aria-pressed', state.lights);
  $('[data-object=lights]').setAttribute('aria-pressed', state.lights);
  refreshLabel('lights');
  scene.refresh();
  audio.chirp(440, state.lights ? 660 : 330);
}
$('#lamp').onclick = lights;
// A click on the artwork has no control to return focus to.
const opener = (event) => (event.target === scene.canvas ? null : event.target);
let nextPin = 0;
function pin(event, index = nextPin) {
  nextPin = (index + 1) % pins.length;
  detail.pin(index, opener(event));
  audio.chirp(550, 660);
}
function setPlaying(playing) {
  state.playing = playing;
  refreshLabel('music');
  scene.refresh('music');
}
function play() {
  // Asking for music also asks for sound, even after an earlier mute.
  const unmuting = !state.playing && audio.muted;
  if (unmuting) setMuted(false);
  function unavailable() {
    setPlaying(false);
    answer('music', 'Audio unavailable');
  }
  if (!audio.music(!state.playing, unavailable)) return unavailable();
  setPlaying(!state.playing);
  answer(
    'music',
    !state.playing
      ? 'Music paused'
      : '♫ After Hours' + (unmuting ? ' · Sound on' : ''),
  );
}
let sips = 0;
function sip() {
  if (state.empty) {
    state.empty = false;
    sips = 0;
    answer('coffee', 'Freshly brewed');
    audio.chirp();
  } else {
    if (++sips === 3) state.empty = true;
    answer('coffee', state.empty ? 'The mug is empty' : 'A warm sip ♡');
    audio.chirp(380, 250);
  }
  refreshLabel('coffee');
  scene.refresh('coffee');
}
const channels = {
  news: 'News',
  reality: 'Reality Show',
  series: 'Series',
  movie: 'Movie',
  game: 'Game',
  off: 'Off',
};
function updateTV() {
  document.body.dataset.tv = state.channel;
  $('[data-object=tv]').setAttribute(
    'aria-description',
    channels[state.channel],
  );
  $('[data-object=handheld]').setAttribute('aria-pressed', state.deckOn);
  $('[data-object=ps4]').setAttribute('aria-pressed', state.ps4);
  refreshLabel('handheld');
}
function toggleDeck() {
  state.deckOn = !state.deckOn;
  if (!state.deckOn && !state.ps4 && state.channel === 'game')
    state.channel = 'news';
  updateTV();
  scene.refresh('tv', 'handheld', 'ps4');
  audio.chirp(440, state.deckOn ? 880 : 220);
  answer('handheld', state.deckOn ? 'On' : 'Off');
}
function changeTV(channel, ps4 = false) {
  state.ps4 = ps4;
  state.channel = channel;
  updateTV();
  scene.refresh('tv', 'handheld', 'ps4');
  audio.chirp(390, 520);
}
function playRace(event) {
  changeTV('game', true);
  // Pointer visitors return to the room, keyboard visitors to the console.
  arcade.open(opener(event));
}
function cycleTV(key) {
  const next = {
    off: 'news',
    news: 'reality',
    reality: 'series',
    series: 'movie',
    movie: state.deckOn ? 'game' : 'news',
    game: 'news',
  };
  changeTV(next[state.channel]);
  answer(key, channels[state.channel]);
}
function describeInput() {
  document.body.dataset.source = state.laptop ? 'laptop' : 'mini';
  $('[data-object=kvm]').setAttribute(
    'aria-description',
    state.laptop ? 'Laptop connected' : 'Mac mini connected',
  );
}
function switchInput(key, laptop = !state.laptop) {
  state.laptop = laptop;
  describeInput();
  scene.refresh('computer', 'portrait', 'laptop', 'kvm', 'mini');
  audio.chirp(440, laptop ? 550 : 660);
  answer(
    key,
    key === 'kvm'
      ? names[laptop ? 'laptop' : 'mini'] + ' connected'
      : 'Connected to screens',
  );
}
let idleTimer;
let monitorTap;
function updateScreens() {
  const workspace = activity(state.time);
  document.body.dataset.screens = state.sleeping ? 'asleep' : 'awake';
  const side = $('[data-object=portrait]');
  side.setAttribute('aria-pressed', state.portraitOn);
  side.setAttribute(
    'aria-description',
    !state.portraitOn
      ? 'Off'
      : state.sleeping
        ? 'Asleep'
        : { work: 'Code editor', meeting: 'Team chat', evening: 'Reading' }[
            workspace
          ],
  );
  $('[data-object=computer]').setAttribute(
    'aria-description',
    state.sleeping
      ? 'Asleep'
      : {
          work: 'Website and developer tools',
          meeting: 'Video meeting',
          evening: 'Video player',
        }[workspace],
  );
  for (const key of ['portrait', 'computer', 'laptop', 'keyboard'])
    refreshLabel(key);
}
function resetIdle() {
  clearTimeout(idleTimer);
  if (phase !== 'room' || state.sleeping) return;
  idleTimer = setTimeout(() => {
    state.sleeping = true;
    monitorTap = undefined;
    messages.hideLabel();
    updateScreens();
    scene.refresh('computer', 'portrait', 'laptop');
  }, 30000);
}
function wake(key) {
  state.sleeping = false;
  updateScreens();
  scene.refresh('computer', 'portrait', 'laptop');
  resetIdle();
  audio.chirp(330, 550);
  answer(key, 'Screens awake');
}
function togglePortrait() {
  state.portraitOn = !state.portraitOn;
  updateScreens();
  scene.refresh('computer', 'portrait', 'laptop');
  audio.chirp(440, state.portraitOn ? 660 : 220);
  answer('portrait', state.portraitOn ? 'On' : 'Off');
}
function startMonitor(event) {
  const now = performance.now();
  const second = now - monitorTap <= 480;
  monitorTap = now;
  // The click that wakes the screen also counts as the first of two.
  if (state.sleeping) return wake('computer');
  // Keyboard and assistive activations do not require a timed pointer gesture.
  if (opener(event) || second) return enter();
  answer('computer', twice + ' to start');
}
// The bag is open exactly while its note is, however that note closes.
function followBag() {
  const open = detail.subject() === 'bag';
  if (open === state.bagOpen) return;
  state.bagOpen = open;
  $('[data-object=bag]').setAttribute('aria-expanded', open);
  refreshLabel('bag');
  scene.refresh('bag');
}
function openBag(event) {
  audio.chirp(280, 420);
  const inside = 'Notebook, cord & charger';
  detail.door('bag', inside, 'Profile', '/about/', opener(event));
}
const pushInterval = 900;
let lastPush = -Infinity;
let pushPoint;
let chairStep = 0;
let chairTimer;
let moodTimer;
document.body.dataset.dedenne = 'asleep';
// Dedenne reacts, recovers and dozes off again on its own schedule.
function followMood() {
  const { mood, next } = moodAt(state.push, performance.now());
  if (document.body.dataset.dedenne !== mood) {
    document.body.dataset.dedenne = mood;
    if (mood === 'sigh' && phase === 'room' && !document.hidden) audio.sigh();
    scene.restChair();
  }
  clearTimeout(moodTimer);
  if (next) moodTimer = setTimeout(followMood, next);
}
function spinChair(event) {
  if (state.motion?.kind === 'flight') return;
  const now = performance.now();
  chairStep = now - lastPush < pushInterval ? chairStep + 1 : 1;
  pushPoint =
    event.target === scene.canvas ? [event.clientX, event.clientY] : null;
  lastPush = now;
  const kind = ['nudge', 'spin', 'flight'][chairStep - 1];
  const { mood, age, from } = moodAt(state.push, now);
  state.push = { kind, start: now, from: plushPose(mood, age, from) };
  // The push remembers its motion, so dust can hang after the chair stops.
  state.motion = state.push.motion = beginMotion(state.motion, kind);
  followMood();
  document.body.dataset.chair = kind;
  audio.chairSound(kind);
  if (state.reduceMotion)
    answer(
      'chair',
      {
        nudge: 'A little nudge',
        spin: 'A spin around the room',
        flight: 'Liftoff!',
      }[kind],
    );
  if (kind === 'flight')
    setTimeout(() => {
      if (phase === 'room' && !document.hidden) audio.chairSound('land');
    }, touchdown);
  clearTimeout(chairTimer);
  chairTimer = setTimeout(() => {
    state.motion = null;
    document.body.dataset.chair = 'still';
    scene.restChair();
  }, state.motion.duration);
}
// Where each object's focus ring sits in 2D, and what selecting it does.
const targets = {
  computer: [monitor.x, monitor.y, startMonitor],
  portrait: [portrait.x, portrait.y, togglePortrait],
  mini: [...miniCenter, () => switchInput('mini', false)],
  kvm: [...kvmCenter, () => switchInput('kvm')],
  clock: [...clockCenter, (event) => detail.magnify('clock', opener(event))],
  laptop: [notebook.x, notebook.y, () => switchInput('laptop', true)],
  keyboard: [
    176,
    190,
    () => {
      audio.chirp(320, 390);
      answer('keyboard', twice + ' the main monitor to start');
    },
  ],
  board: [...corkCenter, (event) => pin(event)],
  calendar: [
    ...calendarCenter,
    (event) => detail.magnify('calendar', opener(event)),
  ],
  window: [87, 120, cycleTime],
  music: [...cans, play],
  coffee: [mug[0], mug[1] - 7, sip],
  lights: [light[0] + 12, light[1] - 32, lights],
  bag: [...bag, openBag],
  robot: [
    model[0],
    model[1] - 20,
    (event) => {
      audio.chirp(620, 930);
      const duty = 'Shelf sentry reporting for duty!';
      detail.door('robot', duty, 'Projects', '/projects/', opener(event));
    },
  ],
  pegboard: [...pegCenter, () => cycleTV('pegboard')],
  tv: [...television, () => cycleTV('tv')],
  gamepad: [...gamepadCenter, playRace],
  ps4: [...consoleCenter, playRace],
  handheld: [...handheld, toggleDeck],
  chair: [seat[0], seat[1] - 60, spinChair],
};
const label = (key) => labelOf(key, state, audio.muted);
function refreshLabel(key) {
  const name = label(key);
  $(`[data-object="${key}"]`).setAttribute('aria-label', name);
  if (messages.labels(key)) messages.label(key, name);
}
// Outline what the pointer is on, else what the keyboard or a note is on.
let hovered, focused, marked, tapTimer;
function mark() {
  const key = hovered ?? focused ?? detail.subject();
  if (key === marked) return;
  marked = key;
  scene.highlight(key);
}
function hover(key) {
  clearTimeout(tapTimer);
  hovered = key;
  mark();
}
const buttons = [];
for (const [key, [x, y]] of Object.entries(targets)) {
  const btn = document.createElement('button');
  btn.dataset.object = key;
  btn.setAttribute('aria-label', label(key));
  btn.onclick = (event) => activate(key, event);
  if (key === 'bag') btn.setAttribute('aria-expanded', 'false');
  btn.onfocus = () => {
    focused = key;
    mark();
    // A phone may show only part of the room.
    scene.reveal(key);
    messages.label(key, label(key));
  };
  btn.onblur = () => {
    focused = undefined;
    mark();
    messages.hideLabel();
  };
  $('#hotspots').append(btn);
  buttons.push([btn, x, y]);
}
icons();
$('#lamp').setAttribute('aria-pressed', state.lights);
$('[data-object=lights]').setAttribute('aria-pressed', state.lights);
describeInput();
setLighting(state.time);
syncClock();
window.addEventListener('focus', syncClock);
window.addEventListener('pageshow', syncClock);
document.addEventListener('visibilitychange', syncClock);
let markers;
function place() {
  messages.place();
  detail.place();
  markers?.place();
  for (const [button, x, y] of buttons) {
    const [u, v] = scene.project(button.dataset.object, x, y);
    button.style.left = u + 'px';
    button.style.top = v + 'px';
  }
}
// Fingers cover more than the pixel under them.
let reach = touch ? 14 : 2;
function objectAt(x, y) {
  // A swivel can move the armrest or headrest away between taps.
  if (
    pushPoint &&
    performance.now() - lastPush < pushInterval &&
    Math.hypot(x - pushPoint[0], y - pushPoint[1]) <= 12
  )
    return 'chair';
  return scene.hit(x, y, reach);
}
function activate(key, event) {
  if (phase !== 'room') return;
  const closesBag = key === 'bag' && state.bagOpen;
  detail.hide();
  arcade.close();
  messages.clear();
  if (key !== 'chair') lastPush = -Infinity;
  if (key !== 'computer') monitorTap = undefined;
  if (!key) return;
  if (state.sleeping && key !== 'computer' && deskDevices.includes(key))
    return wake(key);
  if (closesBag) {
    audio.chirp(280, 210);
    return answer('bag', 'Closed');
  }
  if (key === 'board' && !opener(event)) {
    const [column, row] = scene.boardPoint(event.clientX, event.clientY);
    if (column > 0) {
      if (row > 0) detail.magnify('calendar');
      else pin(event, 1);
    } else pin(event, row > 0 ? 2 : row > -13 ? 3 : 0);
  } else targets[key][2](event);
}
let floorTap = -Infinity;
function connectRoom() {
  const { canvas } = scene;
  let finger = touch;
  canvas.onpointerdown = (e) => {
    finger = e.pointerType !== 'mouse';
    reach = finger ? 14 : 2;
    messages.hideLabel();
  };
  canvas.onpointermove = (e) => {
    // A held button may be turning the room, which leaves the label behind.
    if (e.pointerType === 'touch' || e.buttons) return;
    const key = objectAt(e.clientX, e.clientY);
    canvas.style.cursor = key ? 'pointer' : 'default';
    if (key !== hovered) hover(key);
    if (!key || messages.answers(key)) return messages.hideLabel();
    if (messages.labels(key)) return;
    const words =
      key === 'computer' && !state.sleeping
        ? about(key, twice + ' to start')
        : label(key);
    messages.label(key, words);
  };
  canvas.onpointerleave = (e) => {
    if (e.pointerType === 'touch') return;
    hover();
    messages.hideLabel();
  };
  canvas.onclick = (e) => {
    messages.hideLabel();
    const key = objectAt(e.clientX, e.clientY);
    // A finger cannot hover, so confirm what it selected.
    if (finger) {
      hover(key);
      tapTimer = setTimeout(hover, 900);
    }
    // Two taps on empty space face the room forward again.
    const now = performance.now();
    if (!key && now - floorTap <= 480) scene.recenter();
    floorTap = key ? -Infinity : now;
    activate(key, e);
  };
  scene.onOrbit(place);
  scene.highlight(marked);
  place();
  document.body.dataset.view = scene.solid ? '3d' : '2d';
  const next = scene.solid ? '2D' : '3D';
  $('#view').textContent = next;
  $('#view').title = 'Switch to ' + next + ' view';
  $('#view').setAttribute('aria-label', $('#view').title);
}
function showRoom(view) {
  detail.hide();
  messages.hideLabel();
  messages.clear();
  hover();
  scene.dispose();
  scene = createRoom($('#scene'), state, view, loseRoom);
  connectRoom();
}
// Without a working graphics context the 2D room keeps everything usable.
let roomLost = false;
function loseRoom() {
  if (phase !== 'room') {
    roomLost = true;
    return;
  }
  roomLost = false;
  showRoom('2d');
  toast('Switched to 2D');
}
$('#view').onclick = () => {
  const view = scene.solid ? '2d' : '3d';
  showRoom(view);
  audio.chirp(440, scene.solid ? 660 : 330);
  if (scene.solid !== (view === '3d')) {
    $('#view').hidden = true;
    return toast('3D is unavailable on this device');
  }
  writeOfficeView(view);
};
// Nothing to switch to when the browser could not start the 3D room.
$('#view').hidden = !scene.solid && readOfficeView() === '3d';
connectRoom();

// Notes close when the visitor turns to something else. Looking around keeps
// them, and a tap on the room is handled with the object under it.
document.addEventListener('pointerdown', ({ target }) => {
  if (
    target !== scene.canvas &&
    !$('#detail').contains(target) &&
    !$('#look').contains(target)
  )
    detail.hide();
});
$('#lookLeft').onclick = () => scene.turn(-1);
$('#lookRight').onclick = () => scene.turn(1);
$('#lookReset').onclick = () => scene.recenter();
// The race and the scrolling menu need these keys for themselves.
document.addEventListener('keydown', (event) => {
  const button = { ArrowLeft: 'Left', ArrowRight: 'Right', Home: 'Reset' }[
    event.key
  ];
  if (
    !button ||
    phase !== 'room' ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    event.shiftKey ||
    !$('#race').hidden ||
    !lighting.hidden
  )
    return;
  event.preventDefault();
  $('#look' + button).click();
});

for (const event of ['pointerdown', 'pointermove', 'keydown'])
  document.addEventListener(event, resetIdle, { capture: true });
resetIdle();

// Show the ring on the next screen only to visitors who arrived by keyboard.
let byPointer = false;
document.addEventListener('pointerdown', () => (byPointer = true), true);
document.addEventListener('keydown', () => (byPointer = false), true);
function focusNext(selector) {
  $(selector).focus(byPointer ? { focusVisible: false } : undefined);
}

let animation;
let bootTimer;
function zoom(inward, done) {
  const start = performance.now();
  function tick(t) {
    const p = state.reduceMotion
      ? 1
      : Math.min(1, Math.max(0, (t - start) / (inward ? 900 : 660)));
    const eased = p * p * (3 - 2 * p);
    const amount = inward ? eased : 1 - eased;
    scene.move(amount);
    // Ease the active screen to black just before the startup chime.
    $('#scene').style.setProperty(
      '--blackout',
      Math.max(0, (amount - 0.82) / 0.18),
    );
    if (p < 1) animation = requestAnimationFrame(tick);
    else done();
  }
  animation = requestAnimationFrame(tick);
}

function login() {
  if (phase !== 'boot') return;
  history.pushState({ office: 'login' }, '');
  showLogin();
}

function showLogin() {
  leaveRoom();
  fetchDesktop();
  phase = 'login';
  $('#boot').hidden = true;
  $('#skip').hidden = true;
  $('#room').hidden = true;
  $('#scene').hidden = true;
  $('#login').hidden = false;
  focusNext('#loginButton');
}

// Fetch what comes next during the zoom. The build lists the desktop's files
// in an inert template, which is empty after the first call.
function fetchDesktop() {
  new Image().src = landscape;
  const files = $('#desktop-files');
  if (files) document.head.append(files.content);
}

// Stop everything the room is doing before another screen takes over.
function leaveRoom() {
  cancelAnimationFrame(animation);
  clearTimeout(bootTimer);
  clearTimeout(idleTimer);
  monitorTap = undefined;
  detail.hide();
  arcade.close();
  setMenu(false);
  if (state.sleeping) {
    state.sleeping = false;
    updateScreens();
    scene.refresh('computer', 'portrait', 'laptop');
  }
  messages.hideLabel();
  messages.clear();
  hover();
  markers?.dismiss();
  $('#room').inert = true;
  $('#room').classList.add('zoom');
  stopMusic();
}

function stopMusic() {
  if (!state.playing) return;
  state.playing = false;
  refreshLabel('music');
  audio.music(false);
  if (state.reduceMotion) scene.refresh();
}

function enter() {
  if (phase !== 'room') return;
  if (readOfficeGuest()) {
    // The browser may restore this page later, so leave the room usable.
    stopMusic();
    location.assign(desktopAddress());
    return;
  }
  phase = 'boot';
  leaveRoom();
  fetchDesktop();
  // Unlock audio on the user gesture, then sound the chord when the display powers up.
  audio.startAudio();
  if (state.reduceMotion) {
    audio.boot();
    return login();
  }
  $('#skip').hidden = false;
  focusNext('#skip');
  zoom(true, () => {
    $('#boot').hidden = false;
    audio.boot();
    bootTimer = setTimeout(login, 400);
  });
}
$('#skip').onclick = login;
$('#enter').onclick = enter;

// The desktop has its own short boot for direct visits. Skip it after the office.
function desktopAddress() {
  try {
    sessionStorage.setItem('portfolio.boot.v1', 'done');
    return './desktop.html';
  } catch {
    return './desktop.html#office';
  }
}
$('#loginButton').onclick = (event) => {
  writeOfficeGuest();
  const link = event.currentTarget;
  link.href = desktopAddress();
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  // The desktop takes login's place in history, so Back returns to the office.
  event.preventDefault();
  location.replace(link.href);
};

function showOffice() {
  cancelAnimationFrame(animation);
  phase = 'leaving';
  $('#room').hidden = false;
  $('#scene').hidden = false;
  $('#login').hidden = true;
  function ready() {
    scene.move(0);
    $('#scene').style.removeProperty('--blackout');
    placement.measure();
    place();
    $('#room').classList.remove('zoom');
    $('#room').inert = false;
    phase = 'room';
    if (roomLost) loseRoom();
    resetIdle();
    focusNext('#enter');
  }
  if (state.reduceMotion) ready();
  else zoom(false, ready);
}
// Login owns one history entry. Every way back pops it, so none pile up.
function back() {
  if (phase !== 'login') return;
  phase = 'leaving';
  history.back();
}
function followHistory() {
  if (history.state?.office === 'login') {
    if (phase !== 'login') showLogin();
  } else if (phase === 'login' || phase === 'leaving') showOffice();
}
window.addEventListener('popstate', followHistory);
window.addEventListener('pageshow', (event) => {
  if (event.persisted) followHistory();
});
$('.back').onclick = back;
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!lighting.hidden) {
    setMenu(false);
    timeControl.focus();
    return;
  }
  if (arcade.close(true) || detail.hide(true)) return;
  messages.hideLabel();
  if (phase === 'boot') login();
  else back();
});

function updateMotion() {
  const preference = reducesMotion();
  $('#motion').setAttribute('aria-pressed', !preference);
  if (state.reduceMotion !== preference) {
    state.reduceMotion = preference;
    scene.refresh();
  }
  $('.hint span').textContent = !state.reduceMotion
    ? touch
      ? 'Tap or drag to explore'
      : 'Click or drag to explore'
    : touch
      ? 'Tap objects · Motion is off'
      : 'Click objects · Motion is off';
  document.body.classList.toggle('reduce-motion', state.reduceMotion);
  if (state.reduceMotion && phase === 'boot') login();
}
$('#motion').onclick = () => {
  writeOfficeMotion(state.reduceMotion);
  updateMotion();
  audio.chirp();
};
reduced.addEventListener('change', updateMotion);
window.addEventListener('storage', updateMotion);
window.addEventListener('pageshow', updateMotion);
updateMotion();
$('#fallback').hidden = true;
$('#room').hidden = false;
// Reloading at login keeps login, with the office still one step back.
followHistory();
placement.measure();
if (phase === 'room' && !readOfficeMarked()) {
  writeOfficeMarked();
  markers = createMarkers(
    $('#hotspots'),
    ['computer', 'robot', 'bag', 'chair'],
    (key) => scene.bounds(key),
  );
}
