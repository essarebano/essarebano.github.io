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
import { renderPortrait } from './portrait';
import { start } from './pixel';
import { model, corkCenter, pegCenter, clockCenter, clockFace } from './decor';
import { seat } from './chair';
import { readPreferences } from '../desktop/storage';
import { icon } from './icons';
import { landscape } from './scenery';
import { calendarCenter, renderMonth } from './calendar';
import { pins } from './pins';
import * as audio from './audio';

const $ = (s) => document.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const initialTime = new Date();
const state = {
  now: initialTime,
  reduceMotion: reduced.matches || readPreferences().reduceMotion,
  time: timeOfDay(initialTime),
  channel: tvMode(timeOfDay(initialTime)),
  mode: 'auto',
  lights: true,
  playing: false,
  laptop: false,
  bagOpen: false,
  empty: false,
  muted: false,
};
const scene = createRoom($('#scene'), state);
const dialog = $('dialog'),
  content = $('#content'),
  tip = $('#tooltip');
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
    if (dialog.open && $('.calendar')) renderMonth($('.calendar'), now);
    $('#date').textContent = now.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
  }
  const exact = now.toLocaleTimeString('en-US');
  $('[data-object=clock]').setAttribute('aria-description', exact);
  if (dialog.open && $('.clock-detail')) drawClockDetail(exact);

  const time = state.mode === 'auto' ? timeOfDay(now) : state.mode;
  if (time !== state.time) setLighting(time);
  else scene.refreshClock(dateChanged);
}

function setLighting(time) {
  state.channel = tvMode(time);
  const previous = state.time;
  state.time = time;
  const workspace = activity(time);
  document.body.dataset.activity = workspace;
  if (
    activity(previous) !== workspace &&
    dialog.open &&
    content.querySelector('.portrait')
  ) {
    inspectPortrait();
    $('#close').focus();
  }
  document.body.dataset.tv = state.channel;
  $('[data-object=portrait]').setAttribute(
    'aria-description',
    portraitTitles[workspace],
  );
  $('[data-object=computer]').setAttribute(
    'aria-description',
    {
      work: 'Website and developer tools',
      meeting: 'Video meeting',
      evening: 'YouTube video',
    }[workspace],
  );
  $('#time i').innerHTML = icon(state.time === 'night' ? 'moon' : 'sun');
  document.body.dataset.time = state.time;
  scene.refresh();
}
function icons() {
  document
    .querySelectorAll('[data-icon]')
    .forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
}
for (let i = 0; i < Math.max(52, Math.min(190, innerWidth * 0.1)); i++) {
  const s = document.createElement('b');
  s.style.cssText =
    'left:' +
    Math.random() * 100 +
    '%;top:' +
    Math.random() * 100 +
    '%;animation-delay:-' +
    Math.random() * 5 +
    's';
  $('#sky').append(s);
}
function sound() {
  state.muted = !state.muted;
  audio.mute(state.muted);
  if (!state.muted) audio.chirp();
  updateSound();
}
function updateSound() {
  const b = $('#sound');
  b.innerHTML = icon(state.muted ? 'mute' : 'speaker');
  b.title = state.muted ? 'Unmute sound' : 'Mute sound';
  b.setAttribute('aria-label', b.title);
}
updateSound();
$('#sound').onclick = sound;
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
function panel(title) {
  tip.hidden = true;
  $('#title').textContent = title;
  content.replaceChildren();
  if (!dialog.open) dialog.showModal();
}
function add(tag, text, cls = '', action) {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = cls;
  if (action) el.onclick = action;
  content.append(el);
  return el;
}
$('#close').onclick = () => dialog.close();
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) dialog.close();
});
function drawClockDetail(exact) {
  const dial = $('.clock-detail canvas');
  const ctx = dial.getContext('2d');
  ctx.clearRect(0, 0, dial.width, dial.height);
  start(ctx);
  clockFace(state.now, [20, 21]);
  const readout = $('.clock-detail time');
  readout.dateTime = state.now.toTimeString().slice(0, 8);
  readout.textContent = exact;
}

function lighting(showClock = false) {
  panel(showClock ? 'Wall clock' : 'Room lighting');
  if (showClock) {
    const detail = add('div', '', 'clock-detail');
    const dial = document.createElement('canvas');
    dial.width = 42;
    dial.height = 46;
    dial.setAttribute('aria-hidden', 'true');
    detail.append(dial, document.createElement('time'));
    drawClockDetail(state.now.toLocaleTimeString('en-US'));
  }
  for (let mode of ['auto', 'morning', 'day', 'sunset', 'night']) {
    const b = add(
      'button',
      {
        auto: 'Local time',
        morning: 'Morning',
        day: 'Afternoon',
        sunset: 'Sunset',
        night: 'Night',
      }[mode],
      'row',
      () => {
        state.mode = mode;
        setLighting(mode === 'auto' ? timeOfDay(state.now) : mode);
        dialog.close();
      },
    );
    b.setAttribute('aria-pressed', state.mode === mode);
  }
  add(
    'button',
    state.lights ? 'Switch lamp off' : 'Switch lamp on',
    'row',
    () => {
      lights();
      dialog.close();
    },
  );
}
$('#time').onclick = () => lighting();
function lights() {
  state.lights = !state.lights;
  scene.refresh();
  audio.chirp(440, state.lights ? 660 : 330);
}
const calendarIndex = pins.findIndex((post) => post.calendar);
function pin(index = 0, direction = 0) {
  const post = pins[index];
  const title = post.calendar ? 'Calendar' : 'Corkboard';
  panel(title + '  ·  ' + (index + 1) + ' / ' + pins.length);
  if (post.calendar) {
    renderMonth(add('div', '', 'calendar'), state.now);
  } else {
    if (post.picture)
      landscape(add('canvas', '', 'snapshot'), post.picture === 'moon');
    add('h2', post.title);
    add('p', post.text, post.picture ? '' : 'paper');
  }
  for (const step of [-1, 1]) {
    const button = add(
      'button',
      step < 0 ? '‹  Previous pin' : 'Next pin  ›',
      'small',
      () => pin((index + step + pins.length) % pins.length, step),
    );
    if (direction === step) button.focus();
  }
}
function play() {
  if (!state.playing && state.muted) sound();
  if (!audio.music(!state.playing)) return toast('Audio unavailable');
  state.playing = !state.playing;
  refreshLabel('music');
  scene.refresh();
  toast(state.playing ? '♫  After Hours' : 'Music paused');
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
    toast(
      state.empty ? 'Empty mug · Click to refill' : 'A warm sip of coffee ♡',
    );
    audio.chirp(380, 250);
  }
  refreshLabel('coffee');
  scene.refresh();
}
const channels = { news: 'Morning news', off: 'TV off', game: 'Game mode' };
function changeTV(channel) {
  state.channel = channel;
  document.body.dataset.tv = channel;
  scene.refresh();
  audio.chirp(390, 520);
  toast(channels[channel]);
}
function tvControl() {
  panel('Television');
  for (const [key, title] of Object.entries(channels)) {
    const button = add('button', title, 'row', () => {
      changeTV(key);
      dialog.close();
    });
    button.setAttribute('aria-pressed', state.channel === key);
  }
  add('button', 'Follow time of day', 'row', () => {
    changeTV(tvMode(state.time));
    dialog.close();
  });
}
function inspect(title, text) {
  panel(title);
  add('p', text);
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
  scene.refresh();
  audio.chirp(440, laptop ? 550 : 660);
  toast(laptop ? 'KVM · Laptop connected' : 'KVM · Mac mini connected');
}
function miniOptions() {
  panel('Mac mini');
  add(
    'p',
    state.laptop
      ? 'The laptop is using both displays.'
      : 'Both displays are connected to the Mac mini.',
  );
  add(
    'button',
    state.laptop ? 'Connect Mac mini' : 'Connect laptop',
    'row',
    () => {
      switchInput();
      dialog.close();
    },
  );
  add('button', 'Start portfolio', 'row', () => {
    if (state.laptop) switchInput(false);
    dialog.close();
    enter();
  });
}
const portraitTitles = {
  work: 'Code editor',
  meeting: 'Team chat',
  evening: 'Reading',
};
function inspectPortrait() {
  const workspace = activity(state.time);
  panel(portraitTitles[workspace]);
  renderPortrait(add('section', '', 'portrait'), state.laptop, workspace);
}
function openBag() {
  state.bagOpen = !state.bagOpen;
  $('[data-object=bag]').setAttribute('aria-expanded', state.bagOpen);
  refreshLabel('bag');
  scene.refresh();
  audio.chirp(280, state.bagOpen ? 420 : 210);
  toast(state.bagOpen ? 'Notebook, cord & charger' : 'Laptop bag closed');
}
function cycleTV() {
  changeTV({ news: 'off', off: 'game', game: 'news' }[state.channel]);
}
const targets = {
  computer: ['Start monitor', monitor.x, monitor.y, enter],
  portrait: ['View portrait monitor', portrait.x, portrait.y, inspectPortrait],
  mini: ['Mac mini', ...miniCenter, miniOptions],
  kvm: ['Switch KVM input', ...kvmCenter, () => switchInput()],
  clock: ['Wall clock', ...clockCenter, () => lighting(true)],
  laptop: ['Start laptop', notebook.x, notebook.y, enter],
  board: ['Explore corkboard', ...corkCenter, () => pin()],
  calendar: ['Calendar', ...calendarCenter, () => pin(calendarIndex)],
  window: ['Change time of day', 87, 120, () => lighting()],
  music: ['Play music', ...cans, play],
  coffee: ['Sip coffee', mug[0], mug[1] - 7, sip],
  lights: ['Toggle lights', light[0] + 12, light[1] - 32, lights],
  bag: ['Open laptop bag', ...bag, openBag],
  robot: [
    'Robot figurine',
    model[0],
    model[1] - 20,
    () =>
      inspect(
        'Shelf sentry',
        'A tiny robot on watch between the window and the books.',
      ),
  ],
  pegboard: ['Controller pegboard', ...pegCenter, tvControl],
  tv: ['Cycle TV mode', ...television, cycleTV],
  gamepad: ['Game controller', ...gamepadCenter, () => changeTV('game')],
  ps4: ['Play on PS4', ...consoleCenter, () => changeTV('game')],
  handheld: ['Steam Deck', ...handheld, () => changeTV('game')],
  plush: [
    'Hug Dedenne',
    seat[0] + 4,
    seat[1] - 60,
    () => {
      audio.chirp(784, 1046);
      toast('A tiny hug from Dedenne ♡');
    },
  ],
};
function label(key) {
  if (key === 'bag' && state.bagOpen) return 'Close laptop bag';
  if (key === 'music' && state.playing) return 'Pause music';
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
  tip.hidden = !key;
  if (key) {
    tip.textContent = label(key);
    tip.style.left = Math.max(100, Math.min(innerWidth - 100, x)) + 'px';
    tip.style.top = Math.max(60, y - 18) + 'px';
  }
}
const buttons = [];
for (const [key, [name, x, y, action]] of Object.entries(targets)) {
  const btn = document.createElement('button');
  btn.dataset.object = key;
  btn.setAttribute('aria-label', name);
  btn.onclick = action;
  if (key === 'bag') btn.setAttribute('aria-expanded', 'false');
  btn.onfocus = () => tooltip(key, ...scene.project(x, y));
  btn.onblur = () => (tip.hidden = true);
  $('#hotspots').append(btn);
  buttons.push([btn, x, y]);
}
icons();
describeInput();
setLighting(state.time);
syncClock();
window.addEventListener('focus', syncClock);
window.addEventListener('pageshow', syncClock);
document.addEventListener('visibilitychange', syncClock);
function place() {
  buttons.forEach(([b, x, y]) => {
    const [u, v] = scene.project(x, y);
    b.style.left = u + 'px';
    b.style.top = v + 'px';
  });
}
place();
window.addEventListener('resize', place);
scene.canvas.onpointermove = (e) => {
  if (e.pointerType === 'touch') return;
  const key = scene.hit(e.clientX, e.clientY);
  scene.canvas.style.cursor = key ? 'pointer' : 'default';
  tooltip(key, e.clientX, e.clientY);
};
scene.canvas.onpointerleave = () => (tip.hidden = true);
scene.canvas.onclick = (e) => {
  const key = scene.hit(e.clientX, e.clientY);
  if (key) {
    tip.hidden = true;
    if (key === 'board') {
      const [x, y] = scene.project(...corkCenter);
      // Undo the board's slope before selecting a photo or note.
      const row = e.clientY - (e.clientX - x) / 2;
      const [, divider] = scene.project(corkCenter[0], corkCenter[1] - 13);
      if (e.clientX > x) pin(row > y ? calendarIndex : 1);
      else pin(row > y ? 2 : row > divider ? 3 : 0);
    } else targets[key][3]();
  }
};
if (matchMedia('(pointer:coarse)').matches)
  $('.hint span').textContent = 'Tap objects to interact';

let phase = 'room';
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
  cancelAnimationFrame(animation);
  clearTimeout(bootTimer);
  $('#boot').hidden = true;
  $('#skip').hidden = true;
  $('#room').hidden = true;
  $('#scene').hidden = true;
  $('#login').hidden = false;
  phase = 'login';
  $('#loginButton').focus({ focusVisible: false });
}

function enter() {
  if (phase !== 'room') return;
  phase = 'boot';
  tip.hidden = true;
  $('#toast').textContent = '';
  $('#room').inert = true;
  $('#room').classList.add('zoom');
  if (state.playing) {
    state.playing = false;
    refreshLabel('music');
    audio.music(false);
    if (state.reduceMotion) scene.refresh();
  }
  // Unlock audio on the user gesture, then sound the chord when the display powers up.
  if (!state.muted) audio.startAudio();
  if (state.reduceMotion) {
    if (!state.muted) audio.boot();
    return login();
  }
  $('#skip').hidden = false;
  $('#skip').focus({ focusVisible: false });
  zoom(true, () => {
    $('#boot').hidden = false;
    if (!state.muted) audio.boot();
    bootTimer = setTimeout(login, 950);
  });
}
$('#skip').onclick = login;
$('#enter').onclick = enter;

// The existing desktop already handles direct visits. Avoid replaying its boot after ours.
$('#loginButton').onclick = (event) => {
  try {
    sessionStorage.setItem('portfolio.boot.v1', 'done');
  } catch {
    event.currentTarget.href = './desktop.html#office';
  }
};
function back() {
  if (phase !== 'login') return;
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
    $('#enter').focus({ focusVisible: false });
  }
  if (state.reduceMotion) ready();
  else zoom(false, ready);
}
$('.back').onclick = back;
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (phase === 'boot') login();
  else back();
});

function updateMotion() {
  const preference = reduced.matches || readPreferences().reduceMotion;
  if (state.reduceMotion !== preference) {
    state.reduceMotion = preference;
    scene.refresh();
  }
  document.body.classList.toggle('reduce-motion', state.reduceMotion);
  if (state.reduceMotion && phase === 'boot') login();
}
reduced.addEventListener('change', updateMotion);
window.addEventListener('storage', updateMotion);
window.addEventListener('pageshow', updateMotion);
updateMotion();
$('#fallback').hidden = true;
$('#room').hidden = false;
