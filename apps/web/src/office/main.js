import '@fontsource/jersey-10/latin-400.css';
import '@fontsource/pixelify-sans/latin-400.css';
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
} from '../desktop/storage';
import { icon } from './icons';
import { calendarCenter } from './calendar';
import { pins } from './pins';
import * as audio from './audio';
import landscape from '../desktop/coast.svg?no-inline';
import { createArcade } from './arcade';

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
const detail = createDetail(
  $('#detail'),
  (...anchor) => scene.project(...anchor),
  state,
);
const arcade = createArcade($('#race'), state, () => scene.refresh('tv'));
const tip = $('#tooltip');
const touch = matchMedia('(pointer:coarse)').matches;
const monitorHint = touch
  ? 'Double-tap the main monitor'
  : 'Double-click the main monitor';
let phase = 'room';
function timeOfDay(now) {
  const h = now.getHours();
  return h < 5 || h >= 20
    ? 'night'
    : h < 12
      ? 'morning'
      : h < 17
        ? 'day'
        : 'sunset';
}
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
    clearNotice();
  }
  state.time = time;
  document.body.dataset.activity = workspace;
  updateTV();
  updateScreens();
  const coffee = $('[data-object=coffee]');
  coffee.hidden = time !== 'morning';
  if (coffee.hidden) {
    if (document.activeElement === coffee) tip.hidden = true;
    state.empty = false;
    sips = 0;
    refreshLabel('coffee');
  }
  for (const option of document.querySelectorAll('[data-mode]'))
    option.setAttribute('aria-pressed', option.dataset.mode === state.mode);
  $('#time i').innerHTML = icon(state.time === 'night' ? 'moon' : 'sun');
  document.body.dataset.time = state.time;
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
let toastTimer;
function toast(text) {
  if (phase !== 'room') return;
  clearTimeout(toastTimer);
  $('#toast').textContent = text;
  toastTimer = setTimeout(() => ($('#toast').textContent = ''), 2350);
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
  if (!lighting.hidden) {
    setMenu(false);
    timeControl.focus();
  }
  audio.chirp();
}
for (const option of lighting.querySelectorAll('[data-mode]'))
  option.onclick = () => chooseTime(option.dataset.mode);
function cycleTime() {
  const modes = ['morning', 'day', 'sunset', 'night'];
  chooseTime(modes[(modes.indexOf(state.time) + 1) % modes.length]);
  toast($('[data-mode=' + state.time + ']').textContent);
}
function lights() {
  state.lights = !state.lights;
  $('#lamp').setAttribute('aria-pressed', state.lights);
  $('[data-object=lights]').setAttribute('aria-pressed', state.lights);
  scene.refresh();
  audio.chirp(440, state.lights ? 660 : 330);
}
$('#lamp').onclick = lights;
let nextPin = 0;
function pin(index = nextPin) {
  nextPin = (index + 1) % pins.length;
  detail.pin(index, corkCenter);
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
    toast('Audio unavailable');
  }
  if (!audio.music(!state.playing, unavailable)) return unavailable();
  setPlaying(!state.playing);
  toast(
    !state.playing
      ? 'Music paused'
      : unmuting
        ? '♫  After Hours · Sound on'
        : '♫  After Hours',
  );
}
let sips = 0;
function sip() {
  if (state.empty) {
    state.empty = false;
    sips = 0;
    toast('Freshly brewed!');
    audio.chirp();
  } else {
    if (++sips === 3) state.empty = true;
    toast(state.empty ? 'Empty mug · Refill coffee' : 'A warm sip of coffee ♡');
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
  off: 'TV off',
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
let noticeTimer;
function clearNotice() {
  clearTimeout(noticeTimer);
  $('#tvNotice').textContent = '';
}
function toggleDeck() {
  clearNotice();
  state.deckOn = !state.deckOn;
  if (!state.deckOn && !state.ps4 && state.channel === 'game')
    state.channel = 'news';
  updateTV();
  scene.refresh('tv', 'handheld', 'ps4');
  $('#tvNotice').textContent = state.deckOn
    ? 'Game console\nis on'
    : 'Game console\nis off';
  noticeTimer = setTimeout(clearNotice, 2500);
  audio.chirp(440, state.deckOn ? 880 : 220);
}
function changeTV(channel, ps4 = false) {
  state.ps4 = ps4;
  clearNotice();
  state.channel = channel;
  updateTV();
  scene.refresh('tv', 'handheld', 'ps4');
  audio.chirp(390, 520);
  toast(channels[channel]);
}
function playRace(event) {
  changeTV('game', true);
  // Pointer visitors return to the room, keyboard visitors to the console.
  arcade.open(event.target === scene.canvas ? null : event.target);
}
function cycleTV() {
  const next = {
    off: 'news',
    news: 'reality',
    reality: 'series',
    series: 'movie',
    movie: state.deckOn ? 'game' : 'news',
    game: 'news',
  };
  changeTV(next[state.channel]);
}
function describeInput() {
  document.body.dataset.source = state.laptop ? 'laptop' : 'mini';
  $('[data-object=kvm]').setAttribute(
    'aria-description',
    state.laptop ? 'Laptop connected' : 'Mac mini connected',
  );
}
function switchInput(laptop = !state.laptop) {
  state.laptop = laptop;
  describeInput();
  scene.refresh('computer', 'portrait', 'laptop', 'kvm', 'mini');
  audio.chirp(440, laptop ? 550 : 660);
  toast(laptop ? 'KVM · Laptop connected' : 'KVM · Mac mini connected');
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
    tip.hidden = true;
    updateScreens();
    scene.refresh('computer', 'portrait', 'laptop');
  }, 30000);
}
function wake() {
  state.sleeping = false;
  updateScreens();
  scene.refresh('computer', 'portrait', 'laptop');
  resetIdle();
  audio.chirp(330, 550);
  toast('Screens awake');
}
function togglePortrait() {
  state.portraitOn = !state.portraitOn;
  updateScreens();
  scene.refresh('computer', 'portrait', 'laptop');
  audio.chirp(440, state.portraitOn ? 660 : 220);
  toast(state.portraitOn ? 'Portrait monitor on' : 'Portrait monitor off');
}
function startMonitor(event) {
  // Keyboard and assistive activations do not require a timed pointer gesture.
  const now = performance.now();
  if (event.detail === 0 || now - monitorTap <= 480) return enter();
  monitorTap = now;
  toast(monitorHint);
}
function openBag() {
  state.bagOpen = !state.bagOpen;
  $('[data-object=bag]').setAttribute('aria-expanded', state.bagOpen);
  refreshLabel('bag');
  scene.refresh('bag');
  audio.chirp(280, state.bagOpen ? 420 : 210);
  toast(state.bagOpen ? 'Notebook, cord & charger' : 'Laptop bag closed');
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
    toast(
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
const targets = {
  computer: ['Start monitor', monitor.x, monitor.y, startMonitor],
  portrait: ['Portrait monitor', portrait.x, portrait.y, togglePortrait],
  mini: ['Mac mini', ...miniCenter, () => switchInput(false)],
  kvm: ['Switch KVM input', ...kvmCenter, () => switchInput()],
  clock: [
    'Wall clock',
    ...clockCenter,
    () => detail.magnify('clock', clockCenter),
  ],
  laptop: ['Connect laptop', notebook.x, notebook.y, () => switchInput(true)],
  keyboard: [
    'Keyboard and mouse',
    176,
    190,
    () => {
      audio.chirp(320, 390);
      toast(monitorHint);
    },
  ],
  board: ['Explore corkboard', ...corkCenter, () => pin()],
  calendar: [
    'Calendar',
    ...calendarCenter,
    () => detail.magnify('calendar', calendarCenter),
  ],
  window: ['Change time of day', 87, 120, cycleTime],
  music: ['Play music', ...cans, play],
  coffee: ['Sip coffee', mug[0], mug[1] - 7, sip],
  lights: ['Toggle lights', light[0] + 12, light[1] - 32, lights],
  bag: ['Open laptop bag', ...bag, openBag],
  robot: [
    'Robot figurine',
    model[0],
    model[1] - 20,
    () => {
      audio.chirp(620, 930);
      toast('Shelf sentry reporting for duty!');
    },
  ],
  pegboard: ['Controller pegboard', ...pegCenter, cycleTV],
  tv: ['Cycle TV channel', ...television, cycleTV],
  gamepad: ['Game controller', ...gamepadCenter, playRace],
  ps4: ['Play on PS4', ...consoleCenter, playRace],
  handheld: ['Steam Deck', ...handheld, toggleDeck],
  chair: ['Spin chair with Dedenne', seat[0], seat[1] - 60, spinChair],
};
const deskDevices = ['computer', 'laptop', 'keyboard', 'portrait'];
function label(key) {
  if (state.sleeping && deskDevices.includes(key))
    return 'Wake screens · ' + targets[key][0];
  if (key === 'portrait')
    return state.portraitOn
      ? 'Turn portrait monitor off'
      : 'Turn portrait monitor on';
  if (key === 'handheld')
    return 'Steam Deck · ' + (state.deckOn ? 'On' : 'Off');
  if (key === 'bag' && state.bagOpen) return 'Close laptop bag';
  if (key === 'music') {
    if (state.playing) return 'Pause music';
    if (audio.muted) return 'Play music · Turns sound on';
  }
  if (key === 'coffee' && state.empty) return 'Refill coffee';
  return targets[key][0];
}
function refreshLabel(key) {
  const button = $(`[data-object="${key}"]`);
  const name = label(key);
  button.setAttribute('aria-label', name);
  if (document.activeElement === button && !tip.hidden) tip.textContent = name;
}
function tooltip(key, x, y) {
  tip.hidden = !key || !$('#detail').hidden;
  if (key) {
    tip.textContent =
      key === 'computer' && !state.sleeping ? monitorHint : label(key);
    const edge = tip.offsetWidth / 2 + 8;
    tip.style.left =
      Math.max(edge, Math.min(document.documentElement.clientWidth - edge, x)) +
      'px';
    tip.style.top = Math.max(60, y - 18) + 'px';
  }
}
const buttons = [];
for (const [key, [, x, y]] of Object.entries(targets)) {
  const btn = document.createElement('button');
  btn.dataset.object = key;
  btn.setAttribute('aria-label', label(key));
  btn.onclick = (event) => activate(key, event);
  if (key === 'bag') btn.setAttribute('aria-expanded', 'false');
  btn.onfocus = () => tooltip(key, ...scene.project(key, x, y));
  btn.onblur = () => (tip.hidden = true);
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
function place() {
  buttons.forEach(([b, x, y]) => {
    const [u, v] = scene.project(b.dataset.object, x, y);
    if (
      document.activeElement === b &&
      !tip.hidden &&
      b.matches(':focus-visible')
    )
      tooltip(b.dataset.object, u, v);
    b.style.left = u + 'px';
    b.style.top = v + 'px';
  });
  const [right, top] = scene.project('tvNotice', 441, 204);
  $('#tvNotice').style.right =
    Math.max(8, document.documentElement.clientWidth - right) + 'px';
  $('#tvNotice').style.top = top + 'px';
  detail.place();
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
  detail.hide();
  arcade.close();
  clearNotice();
  $('#toast').textContent = '';
  if (['board', 'calendar', 'clock'].includes(key)) tip.hidden = true;
  if (key !== 'chair') lastPush = -Infinity;
  if (key !== 'computer') monitorTap = undefined;
  if (!key) return;
  if (state.sleeping && deskDevices.includes(key)) return wake();
  if (key === 'board' && event.target === scene.canvas) {
    const [column, row] = scene.boardPoint(event.clientX, event.clientY);
    if (column > 0) {
      if (row > 0) detail.magnify('calendar', calendarCenter);
      else pin(1);
    } else pin(row > 0 ? 2 : row > -13 ? 3 : 0);
  } else targets[key][3](event);
}
let floorTap = -Infinity;
function connectRoom() {
  const { canvas } = scene;
  canvas.onpointerdown = (e) => {
    reach = e.pointerType === 'mouse' ? 2 : 14;
    tip.hidden = true;
  };
  canvas.onpointermove = (e) => {
    // A held button may be turning the room, which leaves the label behind.
    if (e.pointerType === 'touch' || e.buttons) return;
    const key = objectAt(e.clientX, e.clientY);
    canvas.style.cursor = key ? 'pointer' : 'default';
    tooltip(key, e.clientX, e.clientY);
  };
  canvas.onpointerleave = () => (tip.hidden = true);
  canvas.onclick = (e) => {
    tip.hidden = true;
    const key = objectAt(e.clientX, e.clientY);
    // Two taps on empty space face the room forward again.
    const now = performance.now();
    if (!key && now - floorTap <= 480) scene.recenter();
    floorTap = key ? -Infinity : now;
    activate(key, e);
  };
  scene.onOrbit(place);
  place();
  document.body.dataset.view = scene.solid ? '3d' : '2d';
  const next = scene.solid ? '2D' : '3D';
  $('#view').textContent = next;
  $('#view').title = 'Switch to ' + next + ' view';
  $('#view').setAttribute('aria-label', $('#view').title);
}
function showRoom(view) {
  detail.hide();
  tip.hidden = true;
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
  clearNotice();
  setMenu(false);
  if (state.sleeping) {
    state.sleeping = false;
    updateScreens();
    scene.refresh('computer', 'portrait', 'laptop');
  }
  tip.hidden = true;
  $('#toast').textContent = '';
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
  if (lighting.hidden && arcade.close(true)) return;
  if (!lighting.hidden) {
    setMenu(false);
    timeControl.focus();
  }
  detail.hide();
  tip.hidden = true;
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
