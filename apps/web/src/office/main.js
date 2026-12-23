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
import { miniCenter, kvmCenter, notebook, cans, light, mug } from './desk';
import { monitor, portrait, activity } from './screens';
import { createDetail } from './details';
import { model, corkCenter, pegCenter, clockCenter } from './decor';
import { seat, beginMotion } from './chair';
import { touchdown } from './hamster/mood';
import {
  habitAt,
  hammyAt,
  isFree,
  startLounging,
  pushed,
  startWork,
  workDone,
} from './hamster/routine';
import {
  readPreferences,
  reducesMotion as followsDesktop,
  readOfficeView,
  writeOfficeView,
  readOfficeMotion,
  writeOfficeMotion,
  readOfficeMuted,
  writeOfficeMuted,
} from '../desktop/storage';
import { icon } from './icons';
import { calendarCenter } from './calendar';
import { pins } from './pins';
import * as audio from './audio';
import { createArcade } from './arcade';
import { createCabinet } from './cabinet';
import { handOver, newCooling, press, shiftOver } from './cooling';
import { views } from './layout';

const $ = (s) => document.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
// A choice made in the room wins over the system setting.
function reducesMotion() {
  const animate = readOfficeMotion();
  return animate === undefined
    ? followsDesktop(readPreferences(), reduced.matches)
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
  // The light bar on the monitor and the standing lamp beside the couch
  lights: true,
  lamp: true,
  cooling: newCooling(),
  door: { open: false, since: -Infinity },
  fluffed: -Infinity,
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
const cabinet = createCabinet($('#collection'));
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
    showChannel(tvMode(time));
    state.ps4 = false;
    if (workspace !== 'meeting') state.deckOn = workspace === 'evening';
    clearNotice();
  }
  const habit = habitAt(state.time);
  state.time = time;
  if (habit !== habitAt(time)) newHabit();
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
if (readOfficeMuted()) audio.mute(true);
function sound() {
  audio.mute(!audio.muted);
  writeOfficeMuted(audio.muted);
  audio.chirp();
  // Nothing hums until sound is allowed, so catch up with the room.
  audio.hum(audio.muted ? null : state.cooling.running);
  updateSound();
}
function updateSound() {
  const b = $('#sound');
  b.innerHTML = icon(audio.muted ? 'mute' : 'speaker');
  b.title = audio.muted ? 'Unmute sound' : 'Mute sound';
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
const lamps = { lights: '#barLight', lamp: '#floorLamp' };
function describeLamps() {
  for (const [key, setting] of Object.entries(lamps))
    for (const el of [$(setting), $('[data-object=' + key + ']')])
      el.setAttribute('aria-pressed', state[key]);
}
function toggleLamp(key) {
  state[key] = !state[key];
  describeLamps();
  scene.refresh();
  audio.chirp(440, state[key] ? 660 : 330);
}
for (const [key, setting] of Object.entries(lamps))
  $(setting).onclick = () => toggleLamp(key);

// The aircon and the fan take turns on one outlet.
let shiftTimer;
function setCooling(cooling) {
  clearTimeout(shiftTimer);
  const changed = cooling.running !== state.cooling.running;
  state.cooling = cooling;
  const { running, auto } = cooling;
  if (running && auto)
    shiftTimer = setTimeout(
      () => {
        setCooling(handOver(state.cooling, performance.now()));
        if (phase === 'room')
          toast(
            state.cooling.running === 'fan'
              ? 'Timer · Aircon rests, fan on'
              : 'Timer · Fan rests, aircon on',
          );
      },
      Math.max(0, cooling.since + shiftOver - performance.now()),
    );
  describeCooling();
  if (changed && phase === 'room') audio.hum(running);
  scene.refresh('aircon', 'fan', 'switcher');
}
function describeCooling() {
  const { running, auto } = state.cooling;
  document.body.dataset.cooling = running ?? 'off';
  for (const key of ['aircon', 'fan'])
    $('[data-object=' + key + ']').setAttribute(
      'aria-pressed',
      running === key,
    );
  const timer = $('[data-object=switcher]');
  timer.setAttribute('aria-pressed', auto);
  timer.setAttribute(
    'aria-description',
    { aircon: 'Aircon has power', fan: 'Fan has power' }[running] ??
      'Nothing has power',
  );
}
function cool(key) {
  setCooling(press(state.cooling, key, performance.now()));
  const { running, auto } = state.cooling;
  const name = { aircon: 'Aircon on', fan: 'Fan on' }[running];
  toast(
    !name
      ? 'Aircon and fan off'
      : auto
        ? name +
          ' · Timer switches to the ' +
          (running === 'fan' ? 'aircon' : 'fan')
        : name,
  );
  audio.chirp(running ? 330 : 440, running ? 495 : 220);
}
function toggleDoor() {
  state.door = { open: !state.door.open, since: performance.now() };
  $('[data-object=door]').setAttribute('aria-expanded', state.door.open);
  refreshLabel('door');
  scene.refresh('door');
  audio.creak(state.door.open);
  toast(state.door.open ? 'The door creaks open a crack' : 'Door closed');
}
function fluffCouch() {
  state.fluffed = performance.now();
  scene.refresh('couch');
  audio.pat();
  const company = document.body.dataset.hammyPlace === 'couch';
  if (company) {
    disturb('fluff');
    followMood();
  }
  toast(
    company ? 'Pillows fluffed. Hammy is not amused.' : 'Pillows fluffed ♡',
  );
}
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
// Show music as paused while the device keeps it silent.
audio.onMusicHeard((heard) => {
  if (state.playing !== heard) setPlaying(heard);
});
function play() {
  // This tap already restarted the music, so it should not pause it again.
  if (audio.musicReturned()) return toast('♫  After Hours');
  if (!state.playing && audio.muted) return toast('Unmute sound to play music');
  function unavailable() {
    setPlaying(false);
    toast('Audio unavailable');
  }
  if (!audio.music(!state.playing, unavailable)) return unavailable();
  setPlaying(!state.playing);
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
  followMood();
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
    showChannel('news');
  updateTV();
  scene.refresh('tv', 'handheld', 'ps4');
  $('#tvNotice').textContent = state.deckOn
    ? 'Game console\nis on'
    : 'Game console\nis off';
  noticeTimer = setTimeout(clearNotice, 2500);
  audio.chirp(440, state.deckOn ? 880 : 220);
}
// Hammy notices when the picture changes.
function showChannel(channel) {
  if (channel !== state.channel) state.channelSince = performance.now();
  state.channel = channel;
}
function changeTV(channel, ps4 = false) {
  state.ps4 = ps4;
  clearNotice();
  showChannel(channel);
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
  // His afternoon show can be switched off, if you dare.
  const last = habitAt(state.time) === 'watch' ? 'off' : 'news';
  const next = {
    off: 'news',
    news: 'reality',
    reality: 'series',
    series: 'movie',
    movie: state.deckOn ? 'game' : last,
    game: last,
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
    if (state.work) return resetIdle();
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
// Hammy reacts, complains and goes back to his routine on his own schedule.
function followMood() {
  const now = performance.now();
  if (workDone(state, now)) newHabit();
  const { mood, next, spot } = hammyAt(state, now);
  const { dataset } = document.body;
  dataset.hammyPlace = !spot
    ? 'chair'
    : state.work
      ? 'desk'
      : state.lounge
        ? 'couch'
        : 'floor';
  if (dataset.hamster !== mood) {
    dataset.hamster = mood;
    if (phase === 'room' && !document.hidden) {
      if (mood === 'cross') audio.scold();
      if (mood === 'sigh') audio.sigh();
    }
    scene.restChair();
  }
  const button = $('[data-object=hamster]');
  if (button.hidden !== !spot) {
    if (document.activeElement === button) tip.hidden = true;
    button.hidden = !spot;
    refreshLabel('chair');
  }
  if (spot) place();
  clearTimeout(moodTimer);
  if (next === undefined) return;
  // Keep his control beside him while he runs. Round up, or a sliver of a
  // millisecond could call this again and again.
  const wait =
    mood === 'run' && !state.reduceMotion ? Math.min(next, 250) : next;
  moodTimer = setTimeout(followMood, Math.max(1, Math.ceil(wait)));
}
/** Drop whatever he was doing and go back to his habit for this time of day. */
function newHabit() {
  const away = state.work || state.lounge;
  state.push = state.work = state.lounge = undefined;
  state.since = performance.now();
  if (!away) return;
  scene.refresh('computer', 'keyboard');
  planWork(60, 60, 0.7);
}
// Every so often the tech manager puts in a shift at the desk, or moves from his
// chair to the couch.
let workTimer;
function planWork(soonest, spread, chance) {
  clearTimeout(workTimer);
  workTimer = setTimeout(
    () => {
      const idle = phase === 'room' && !document.hidden && !state.motion;
      const roll = Math.random();
      if (!idle || roll >= chance || !isFree(state, performance.now()))
        return planWork(60, 60, 0.7);
      if (habitAt(state.time) === 'run' || roll < chance / 2) goToWork();
      else {
        startLounging(state, performance.now());
        followMood();
      }
    },
    (soonest + spread * Math.random()) * 1000,
  );
}
function goToWork() {
  startWork(state, performance.now());
  if (state.sleeping) {
    state.sleeping = false;
    updateScreens();
  }
  scene.refresh('computer', 'portrait', 'laptop');
  resetIdle();
  followMood();
}
/** Record how he takes a push of the chair or a poke. */
function disturb(kind) {
  state.push = pushed(state, kind, performance.now());
}
function poke() {
  // He is busy hiding while the chair is in the air.
  if (state.motion?.kind === 'flight') return;
  disturb('poke');
  audio.peep();
  toast(
    state.work
      ? 'Hammy is working. He glares at you.'
      : state.lounge
        ? 'This is his couch now.'
        : 'Hammy freezes!',
  );
  followMood();
}
function spinChair(event) {
  if (state.motion?.kind === 'flight') return;
  const now = performance.now();
  chairStep = now - lastPush < pushInterval ? chairStep + 1 : 1;
  pushPoint =
    event.target === scene.canvas ? [event.clientX, event.clientY] : null;
  lastPush = now;
  const kind = ['nudge', 'spin', 'flight'][chairStep - 1];
  disturb(kind);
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
  lights: ['Monitor lamp', ...light, () => toggleLamp('lights')],
  aircon: ['Aircon', 0, 0, () => cool('aircon')],
  fan: ['Electric fan', 0, 0, () => cool('fan')],
  switcher: ['Aircon and fan timer', 0, 0, () => cool('switcher')],
  bag: ['Open laptop bag', 0, 0, openBag],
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
  chair: ['Spin chair with Hammy', seat[0], seat[1] - 60, spinChair],
  hamster: ['Say hi to Hammy', seat[0], seat[1], poke],
  couch: ['Fluff the pillows', 0, 0, fluffCouch],
  lamp: ['Standing lamp', 0, 0, () => toggleLamp('lamp')],
  door: ['Open the door', 0, 0, toggleDoor],
  cabinet: [
    'Hobby cabinet',
    0,
    0,
    (event) =>
      cabinet.open(event.target === scene.canvas ? null : event.target),
  ],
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
  if (key === 'music' && state.playing) return 'Pause music';
  if (key === 'door' && state.door.open) return 'Close the door';
  if (key === 'coffee' && state.empty) return 'Refill coffee';
  if (key === 'chair' && document.body.dataset.hammyPlace !== 'chair')
    return 'Spin chair';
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
for (const [key, [name, x, y]] of Object.entries(targets)) {
  const btn = document.createElement('button');
  btn.dataset.object = key;
  btn.setAttribute('aria-label', name);
  btn.onclick = (event) => activate(key, event);
  if (key === 'bag') btn.setAttribute('aria-expanded', 'false');
  btn.onfocus = () => {
    // Bring an object on the far side round before pointing at it.
    if (phase === 'room') scene.reveal(key);
    tooltip(key, ...scene.project(key, x, y));
  };
  btn.onblur = () => (tip.hidden = true);
  $('#hotspots').append(btn);
  buttons.push([btn, x, y]);
}
icons();
describeLamps();
describeCooling();
$('[data-object=door]').setAttribute('aria-expanded', 'false');
describeInput();
setLighting(state.time);
syncClock();
planWork(20, 30, 0.9);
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
  // The TV has its back to visitors on the far side.
  $('#tvNotice').style.visibility = scene.shows('tvNotice') ? '' : 'hidden';
  document.body.dataset.facing = scene.facing();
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
  cabinet.close();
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
  const side = scene.facing();
  scene.dispose();
  scene = createRoom($('#scene'), state, view, loseRoom);
  scene.face(side, true);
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
function rotate(direction) {
  if (phase !== 'room') return;
  detail.hide();
  tip.hidden = true;
  scene.rotate(direction);
  place();
  toast(views[scene.facing()]);
  audio.chirp(direction > 0 ? 392 : 523, direction > 0 ? 523 : 392);
}
for (const button of document.querySelectorAll('[data-turn]'))
  button.onclick = () => rotate(Number(button.dataset.turn));
$('#rotate').addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!direction) return;
  event.preventDefault();
  $('[data-turn="' + direction + '"]').focus();
  rotate(direction);
});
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
  cancelAnimationFrame(animation);
  clearTimeout(bootTimer);
  $('#boot').hidden = true;
  $('#skip').hidden = true;
  $('#room').hidden = true;
  $('#scene').hidden = true;
  $('#login').hidden = false;
  phase = 'login';
  focusNext('#loginButton');
}

function enter() {
  if (phase !== 'room') return;
  phase = 'boot';
  monitorTap = undefined;
  clearTimeout(idleTimer);
  detail.hide();
  arcade.close();
  cabinet.close();
  audio.hum(null);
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
  // Interrupted music shows as paused, but would return with the next tap.
  audio.music(false);
  if (state.playing) {
    state.playing = false;
    refreshLabel('music');
    if (state.reduceMotion) scene.refresh();
  }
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
    if (roomLost) loseRoom();
    audio.hum(state.cooling.running);
    resetIdle();
    focusNext('#enter');
  }
  if (state.reduceMotion) ready();
  else zoom(false, ready);
}
$('.back').onclick = back;
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (lighting.hidden && (arcade.close(true) || cabinet.close(true))) return;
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
    if (state.work || state.lounge) newHabit();
    followMood();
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
