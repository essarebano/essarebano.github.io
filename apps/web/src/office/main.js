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
import { touchdown, travelling } from './hamster/mood';
import {
  disposition,
  habitAt,
  hammyAt,
  isFree,
  startLounging,
  pushed,
  startWork,
  startVisit,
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
  readOfficeGuest,
  writeOfficeGuest,
  readOfficeMarked,
  writeOfficeMarked,
  readOfficeGuided,
  writeOfficeGuided,
  leaveArrival,
} from '../desktop/storage';
import { icon } from './icons';
import { calendarCenter } from './calendar';
import { pins } from './pins';
import * as audio from './audio';
import morning from '../desktop/still/morning.png?no-inline';
import day from '../desktop/still/day.png?no-inline';
import sunset from '../desktop/still/sunset.png?no-inline';
import night from '../desktop/still/night.png?no-inline';
import { createArcade } from './arcade';
import { isDarkPeriod, timeOfDay } from '../daytime';
import { setDissolve } from '../dissolve';
import { about, deskDevices, labelOf, names } from './objects';
import { createPlacement } from './beside';
import { createMessages } from './messages';
import { createMarkers } from './markers';
import { createCabinet } from './cabinet';
import { createGuide } from './guide';
import { handOver, newCooling, press, shiftOver } from './cooling';
import { assignment, stations, landing } from './hamster/rounds';
import { handleHammy } from './hamster/drag';
import { sunlight } from './sunlight';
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
const placement = createPlacement(
  [$('.controls'), $('#look'), $('#ways'), $('#guide')],
  (key) => scene.bounds(key),
);
const messages = createMessages($('#tooltip'), $('#toast'), placement);
const detail = createDetail($('#detail'), placement, state, () => {
  mark();
  followBag();
});
const arcade = createArcade($('#race'), state, () => scene.refresh('tv'));
const cabinet = createCabinet($('#collection'));
const touch = matchMedia('(pointer:coarse)').matches;
const twice = touch ? 'Double-tap' : 'Double-click';
// Tips for a first visit. Room settings can bring them back.
const guide = createGuide(
  $('#guide'),
  () => ({ finger: touch, still: state.reduceMotion }),
  {
    changed: () => placement.measure(),
    closed(focused) {
      writeOfficeGuided();
      // The button that had the focus is gone, so go on to the next step.
      if (focused) $('#enter').focus({ preventScroll: true });
    },
  },
);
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
    showChannel(tvMode(time));
    state.ps4 = false;
    if (workspace !== 'meeting') state.deckOn = workspace === 'evening';
  }
  const habit = habitAt(state.time);
  state.time = time;
  if (
    habit !== habitAt(time) ||
    (state.visit?.key === 'window' && !sunlight(time))
  )
    newHabit();
  $('#sunbathe').textContent = sunlight(time) ? 'Sunbathe' : 'Morning sunbath';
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
  // Nothing hums until sound is allowed, so catch up with the room.
  audio.hum(muted ? null : state.cooling.running);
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
  // The menu opens over the race.
  if (open) arcade.pause();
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
const lamps = { lights: '#barLight', lamp: '#floorLamp' };
function describeLamps() {
  for (const [key, setting] of Object.entries(lamps))
    for (const el of [$(setting), $('[data-object=' + key + ']')])
      el.setAttribute('aria-pressed', state[key]);
  Object.keys(lamps).forEach(refreshLabel);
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
  for (const key of ['aircon', 'fan', 'switcher']) refreshLabel(key);
}
function cool(key) {
  setCooling(press(state.cooling, key, performance.now()));
  const { running, auto } = state.cooling;
  const next = running === 'fan' ? 'aircon' : 'fan';
  answer(
    key,
    !running
      ? 'Off'
      : key === 'switcher'
        ? names[running] + ' on, ' + next + ' next'
        : 'On' + (auto ? ' · Timer switches to the ' + next : ''),
  );
  audio.chirp(running ? 330 : 440, running ? 495 : 220);
}
function toggleDoor() {
  state.door = { open: !state.door.open, since: performance.now() };
  $('[data-object=door]').setAttribute('aria-expanded', state.door.open);
  refreshLabel('door');
  scene.refresh('door');
  audio.creak(state.door.open);
  answer('door', state.door.open ? 'Creaks open a crack' : 'Closed');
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
  answer(
    'couch',
    company ? 'Pillows fluffed. Hammy is not amused.' : 'Pillows fluffed ♡',
  );
}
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
// Show music as paused while the device keeps it silent.
audio.onMusicHeard((heard) => {
  if (state.playing !== heard) setPlaying(heard);
});
function play() {
  // This tap already restarted the music, so it should not pause it again.
  if (audio.musicReturned()) return answer('music', '♫ After Hours');
  // Asking for music also asks for sound, even after an earlier mute.
  // Sound that comes back can restart the music and change state.playing.
  const unmuting = audio.muted;
  const wanted = unmuting || !state.playing;
  if (unmuting) setMuted(false);
  function unavailable() {
    setPlaying(false);
    answer('music', 'Audio unavailable');
  }
  if (!audio.music(wanted, unavailable)) return unavailable();
  setPlaying(wanted);
  answer(
    'music',
    wanted ? '♫ After Hours' + (unmuting ? ' · Sound on' : '') : 'Music paused',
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
  followMood();
}
function toggleDeck() {
  state.deckOn = !state.deckOn;
  if (!state.deckOn && !state.ps4 && state.channel === 'game')
    showChannel('news');
  updateTV();
  scene.refresh('tv', 'handheld', 'ps4');
  audio.chirp(440, state.deckOn ? 880 : 220);
  answer('handheld', state.deckOn ? 'On' : 'Off');
}
// Hammy notices when the picture changes.
function showChannel(channel) {
  if (channel !== state.channel) state.channelSince = performance.now();
  state.channel = channel;
}
function changeTV(channel, ps4 = false) {
  state.ps4 = ps4;
  showChannel(channel);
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
    if (state.work) return resetIdle();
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
// Hammy reacts, complains and goes back to his routine on his own schedule.
function followMood() {
  const now = performance.now();
  if (state.held) return;
  if (workDone(state, now)) newHabit();
  const { mood, next, spot, station } = hammyAt(state, now);
  const { dataset } = document.body;
  dataset.hammyPlace = !spot
    ? 'chair'
    : (state.visit?.key ??
      (state.work ? 'desk' : state.lounge ? 'couch' : 'floor'));
  if (dataset.hamster !== mood) {
    dataset.hamster = mood;
    if (phase === 'room' && !document.hidden) {
      if (mood === 'cross') audio.scold();
      if (mood === 'sigh') audio.sigh();
    }
    scene.restChair();
  }
  if (station && !state.visit.asked && phase === 'room' && !document.hidden) {
    state.visit.asked = true;
    if (
      !$('#toast').textContent &&
      !detail.subject() &&
      lighting.hidden &&
      $('#race').hidden &&
      $('#collection').hidden
    )
      answer('hamster', assignment(station, state));
  }
  placeHammy();
  clearTimeout(moodTimer);
  if (next === undefined) return;
  // Keep his control beside him while he runs. Round up, or a sliver of a
  // millisecond could call this again and again.
  const wait =
    travelling(mood) && !state.reduceMotion ? Math.min(next, 100) : next;
  moodTimer = setTimeout(followMood, Math.max(1, Math.ceil(wait)));
}
/** Drop whatever he was doing and go back to his habit for this time of day. */
function newHabit() {
  const away = state.work || state.lounge || state.visit;
  if (state.work) state.workedAt = performance.now();
  state.push = state.work = state.lounge = state.visit = undefined;
  state.since = performance.now();
  if (!away) return;
  scene.refresh('computer', 'keyboard');
  planWork(60, 60, 0.7);
}
// Between desk shifts and couch breaks, inspect a different object in view.
let workTimer;
function planWork(soonest, spread, chance) {
  clearTimeout(workTimer);
  workTimer = setTimeout(
    () => {
      const idle = phase === 'room' && !document.hidden && !state.motion;
      const roll = Math.random();
      if (!idle || roll >= chance || !isFree(state, performance.now()))
        return planWork(60, 60, 0.7);
      const feeling = disposition(state, performance.now());
      if (feeling.irritated) return planWork(20, 15, chance);
      if (feeling.curious && roll >= chance * 0.24 && roll < chance * 0.64) {
        const stops = availableStops().filter((key) => key !== previousStop);
        if (stops.length) {
          previousStop =
            sunlight(state.time) &&
            stops.includes('window') &&
            roll < chance * 0.46
              ? 'window'
              : stops[Math.floor(Math.random() * stops.length)];
          startVisit(state, previousStop, performance.now(), scene.facingYaw());
          followMood();
          return;
        }
      }
      if (
        habitAt(state.time) === 'run' ||
        roll < chance * (feeling.tired ? 0.12 : 0.5)
      )
        goToWork();
      else {
        startLounging(state, performance.now());
        followMood();
      }
    },
    (soonest + spread * Math.random()) * 1000,
  );
}
function goToWork(atKeys = false) {
  startWork(state, performance.now(), atKeys);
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
  const now = performance.now();
  state.push = pushed(state, kind, now);
  if (kind === 'pet' || kind === 'thanks') state.pettedAt = now;
  else state.botheredAt = now;
}
let previousStop;
function availableStops() {
  return stations.filter(
    (key) =>
      key !== 'chair' &&
      (key !== 'coffee' || state.time === 'morning') &&
      scene.shows(key),
  );
}
let pets = 0;
function pet() {
  if (state.motion?.kind === 'flight' || state.held) return;
  const before = hammyAt(state, performance.now());
  disturb('pet');
  audio.peep();
  const praise = [
    'Fine. One more scratch. ♡',
    'You’re promoted. Chief ear scratcher.',
    'Enough! …Other ear, please.',
  ];
  answer(
    'hamster',
    before.mood === 'cross'
      ? 'Apology accepted. ♡'
      : praise[pets++ % praise.length],
  );
  followMood();
}
function sendHammy(
  target,
  { line = 'New office. Same boss.', yaw = scene.facingYaw() } = {},
) {
  state.held = undefined;
  const wasWorking = state.work;
  if (target === 'keyboard' && !state.reduceMotion) {
    goToWork(true);
    scene.restChair();
    return answer('hamster', 'I’ll type. You review the tickets.');
  }
  startVisit(state, target, performance.now(), yaw, true);
  if (wasWorking) scene.refresh('computer', 'keyboard');
  if (target === 'couch') {
    state.fluffed = performance.now();
    scene.refresh('couch');
  }
  if (typeof target !== 'string') answer('hamster', line);
  audio.pat();
  scene.restChair();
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
  lights: [...light, () => toggleLamp('lights')],
  aircon: [0, 0, () => cool('aircon')],
  fan: [0, 0, () => cool('fan')],
  switcher: [0, 0, () => cool('switcher')],
  bag: [0, 0, openBag],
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
  hamster: [seat[0], seat[1], pet],
  couch: [0, 0, fluffCouch],
  lamp: [0, 0, () => toggleLamp('lamp')],
  door: [0, 0, toggleDoor],
  cabinet: [0, 0, (event) => cabinet.open(opener(event))],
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
  if (key === 'hamster') {
    btn.setAttribute(
      'aria-description',
      'Enter to pet. Up or Down sends Hammy to another object in view.',
    );
    btn.onkeydown = (e) => {
      if (
        !['ArrowUp', 'ArrowDown'].includes(e.key) ||
        state.motion ||
        state.held
      )
        return;
      e.preventDefault();
      const choices = availableStops();
      if (!choices.length) return;
      const at = choices.indexOf(state.work ? 'keyboard' : state.visit?.key);
      const step = e.key === 'ArrowUp' ? 1 : -1;
      messages.clear();
      const index =
        at === -1 && step === -1
          ? choices.length - 1
          : (at + step + choices.length) % choices.length;
      sendHammy(choices[index]);
      scene.reveal('hamster');
    };
  }
  if (key === 'bag') btn.setAttribute('aria-expanded', 'false');
  btn.onfocus = () => {
    focused = key;
    mark();
    // Bring an object on the far side round, or slide to it on a phone.
    if (phase === 'room') scene.reveal(key);
    if (key === 'hamster') frameHammy(btn);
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
describeLamps();
describeCooling();
$('[data-object=door]').setAttribute('aria-expanded', 'false');
describeInput();
setLighting(state.time);
syncClock();
planWork(20, 15, 0.9);
window.addEventListener('focus', syncClock);
window.addEventListener('pageshow', syncClock);
document.addEventListener('visibilitychange', syncClock);
let markers;
// Keep the keyboard focus ring outside his ears and full cheek pouches.
function frameHammy(btn) {
  const { top, bottom } = scene.bounds('hamster');
  const size = Math.max(30, Math.ceil(bottom - top));
  btn.style.width = btn.style.height = size + 'px';
}
function placeHammy() {
  const btn = $('[data-object=hamster]');
  const [x, y] = scene.project('hamster');
  btn.style.left = x + 'px';
  btn.style.top = y + 'px';
  if (messages.labels('hamster') || messages.answers('hamster'))
    messages.place();
}
function place() {
  document.body.dataset.facing = scene.facing();
  messages.place();
  detail.place();
  markers?.place();
  if (focused === 'hamster') frameHammy($('[data-object=hamster]'));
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
  const key = scene.hit(x, y, reach);
  if (
    key === 'hamster' &&
    state.motion &&
    !hammyAt(state, performance.now()).spot
  )
    return 'chair';
  return key;
}
function activate(key, event) {
  if (phase !== 'room' || state.held) return;
  if (
    key &&
    key === hammyAt(state, performance.now()).station &&
    key !== 'chair' &&
    key !== 'couch'
  ) {
    disturb('thanks');
    state.visit.done = true;
    followMood();
  }
  const closesBag = key === 'bag' && state.bagOpen;
  detail.hide();
  arcade.close();
  cabinet.close();
  messages.clear();
  if (key !== 'chair') lastPush = -Infinity;
  if (key !== 'computer') monitorTap = undefined;
  if (!key) return;
  guide.did('touch');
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
// Runs before the room's own listener, which keeps a drag to itself.
let dragStart;
for (const type of ['pointerdown', 'pointermove'])
  $('#scene').addEventListener(
    type,
    ({ buttons, clientX: x, clientY: y }) => {
      if (type === 'pointerdown') dragStart = [x, y];
      else if (
        buttons &&
        dragStart &&
        !state.reduceMotion &&
        Math.hypot(x - dragStart[0], y - dragStart[1]) > 40
      )
        guide.did('look');
    },
    true,
  );
let cancelGrab;
window.addEventListener('blur', () => cancelGrab?.());
function connectRoom() {
  const { canvas } = scene;
  let finger = touch;
  const targetAt = (x, y) => {
    const key = scene.dropTarget(x, y);
    return stations.includes(key)
      ? key
      : landing(scene.roomPoint(x, y), state.time);
  };
  cancelGrab = handleHammy(scene, {
    hits(e) {
      finger = e.pointerType !== 'mouse';
      reach = finger ? 14 : 2;
      if (phase !== 'room' || state.motion) return false;
      // Avoid a second full raycast for presses elsewhere in the room.
      const { left, top, right, bottom } = scene.bounds('hamster');
      const pad = reach + 12;
      if (
        e.clientX < left - pad ||
        e.clientX > right + pad ||
        e.clientY < top - pad ||
        e.clientY > bottom + pad ||
        objectAt(e.clientX, e.clientY) !== 'hamster'
      )
        return false;
      dragStart = null;
      messages.hideLabel();
      return true;
    },
    pet(e) {
      activate('hamster', e);
    },
    carry(x, y) {
      if (!state.held) {
        guide.did('touch');
        detail.hide();
        arcade.close();
        cabinet.close();
        messages.clear();
        monitorTap = undefined;
        lastPush = floorTap = -Infinity;
        clearTimeout(moodTimer);
        state.held = { start: performance.now() };
        document.body.dataset.hamster = 'carried';
        document.body.dataset.hammyPlace = 'held';
      }
      state.held.spot = {
        ...scene.roomPoint(x, y, true),
        yaw: scene.facingYaw(),
      };
      const target = targetAt(x, y);
      const key = typeof target === 'string' ? target : undefined;
      if (key !== hovered) hover(key);
      if (key && messages.labels(key)) messages.place();
      else if (key)
        messages.label(
          key,
          key === 'window' && sunlight(state.time)
            ? 'Sunbathe by the window'
            : 'Drop on ' + names[key],
        );
      else messages.hideLabel();
      scene.restChair();
      placeHammy();
    },
    drop(x, y) {
      const target = targetAt(x, y);
      messages.hideLabel();
      hover();
      sendHammy(target);
    },
    cancel() {
      state.held = undefined;
      messages.hideLabel();
      hover();
      followMood();
      scene.restChair();
    },
  });
  canvas.onpointerdown = () => {
    messages.hideLabel();
  };
  canvas.onpointermove = (e) => {
    // A held button may be turning the room, which leaves the label behind.
    if (e.pointerType === 'touch' || e.buttons) return;
    const key = objectAt(e.clientX, e.clientY);
    canvas.style.cursor =
      key === 'hamster' ? 'grab' : key ? 'pointer' : 'default';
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
    // Measure the taps themselves, even if drawing the room delayed a click.
    const now = e.timeStamp;
    if (!key && now - floorTap <= 480) recenter();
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
  cancelGrab?.();
  detail.hide();
  messages.hideLabel();
  messages.clear();
  hover();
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
// A note about something out of sight would point at nothing.
function closeHiddenNote() {
  const subject = detail.subject();
  if (subject && !scene.shows(subject)) detail.hide();
}
function recenter() {
  scene.recenter();
  closeHiddenNote();
}
function rotate(direction) {
  if (phase !== 'room') return;
  guide.did('look');
  messages.hideLabel();
  hover();
  // A phone first slides to the edge of the room and then turns it.
  if (scene.rotate(direction)) toast(views[scene.facing()]);
  closeHiddenNote();
  place();
  audio.chirp(direction > 0 ? 392 : 523, direction > 0 ? 523 : 392);
}
for (const button of document.querySelectorAll('[data-turn]'))
  button.onclick = () => rotate(Number(button.dataset.turn));
$('#lookReset').onclick = recenter;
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
// The race, the cabinet and the scrolling menu need these keys for themselves.
document.addEventListener('keydown', (event) => {
  const name = { ArrowLeft: 'Left', ArrowRight: 'Right', Home: 'Reset' }[
    event.key
  ];
  if (
    !name ||
    phase !== 'room' ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    event.shiftKey ||
    !$('#race').hidden ||
    !$('#collection').hidden ||
    !lighting.hidden
  )
    return;
  event.preventDefault();
  const button = $('#look' + name);
  if ($('#look').contains(document.activeElement)) button.focus();
  button.click();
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
  new Image().src = { morning, day, sunset, night }[state.time];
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
  cabinet.close();
  audio.hum(null);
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
  // Interrupted music shows as paused, but would return with the next tap.
  audio.music(false);
  if (!state.playing) return;
  state.playing = false;
  refreshLabel('music');
  if (state.reduceMotion) scene.refresh();
}

function enter() {
  if (phase !== 'room') return;
  cancelGrab();
  guide.close();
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
  leaveArrival(state.time);
  setDissolve(!state.reduceMotion);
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
    audio.hum(state.cooling.running);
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
  if (state.held) return cancelGrab();
  if (!lighting.hidden) {
    setMenu(false);
    timeControl.focus();
    return;
  }
  if (arcade.close(true) || cabinet.close(true) || detail.hide(true)) return;
  messages.hideLabel();
  if (phase === 'boot') login();
  else back();
});

function updateMotion() {
  const preference = reducesMotion();
  $('#motion').setAttribute('aria-pressed', !preference);
  if (state.reduceMotion !== preference) {
    cancelGrab?.();
    state.reduceMotion = preference;
    if (state.work || state.lounge || state.visit) newHabit();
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
  guide.refresh();
  if (state.reduceMotion && phase === 'boot') login();
}
$('#motion').onclick = () => {
  writeOfficeMotion(state.reduceMotion);
  updateMotion();
  audio.chirp();
};
// Bring him into reach even when the chair back or a wall hides him.
function callHammy(activity) {
  const sunbath = activity === 'sunbathe';
  setMenu(false);
  timeControl.focus({ focusVisible: false });
  if (state.motion || state.held) return toast('Hammy · Give me a second!');
  detail.hide();
  arcade.close();
  cabinet.close();
  messages.clear();
  if (sunbath) {
    if (!sunlight(state.time)) chooseTime('morning');
    scene.face(0);
    sendHammy('window', { yaw: 0 });
  } else {
    sendHammy(
      { spot: { x: 188, y: 0, z: 206 }, mood: activity },
      {
        line:
          activity === 'pouch'
            ? 'One for now. One for later.'
            : 'Reporting for duty. Pet me or drag me to a job.',
      },
    );
  }
  scene.reveal('hamster');
  if (!byPointer && !sunbath) $('[data-object=hamster]').focus();
}
$('#sunbathe').onclick = () => callHammy('sunbathe');
$('#feedHammy').onclick = () => callHammy('pouch');
$('#callHammy').onclick = () => callHammy('stare');
$('#tips').onclick = () => {
  setMenu(false);
  guide.open(!byPointer);
  if (byPointer) timeControl.focus({ focusVisible: false });
};
// The browser can bring this page back after it left for the desktop.
window.addEventListener('pageshow', ({ persisted }) => {
  if (persisted) setDissolve(false);
});
reduced.addEventListener('change', updateMotion);
window.addEventListener('storage', updateMotion);
window.addEventListener('pageshow', updateMotion);
updateMotion();
$('#fallback').hidden = true;
$('#room').hidden = false;
// Reloading at login keeps login, with the office still one step back.
followHistory();
placement.measure();
// Someone who has been on the desktop knows their way.
if (phase === 'room' && !readOfficeGuided() && !readOfficeGuest()) guide.open();
if (phase === 'room' && !readOfficeMarked()) {
  writeOfficeMarked();
  markers = createMarkers(
    $('#hotspots'),
    ['computer', 'robot', 'lamp', 'chair'],
    (key) => scene.bounds(key),
  );
}
