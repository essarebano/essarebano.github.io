import './style.css';
import { createRoom } from './scene';
import { createState } from './state';
import { television, handheld, consoleCenter, gamepadCenter } from './gaming';
import { miniCenter, kvmCenter, notebook, cans, light, mug } from './desk';
import { monitor, portrait } from './screens';
import { createDetail } from './details';
import { model, corkCenter, pegCenter, clockCenter } from './decor';
import { seat } from './chair';
import { hammyAt } from './hamster/routine';
import { createHammy } from './hamster/company';
import {
  readPreferences,
  reducesMotion as followsDesktop,
  readOfficeView,
  writeOfficeView,
  readOfficeMotion,
  writeOfficeMotion,
  readOfficeGuest,
  readOfficeMarked,
  writeOfficeMarked,
  readOfficeGuided,
  writeOfficeGuided,
} from '../desktop/storage';
import { icon } from './icons';
import { calendarCenter } from './calendar';
import { pins } from './pins';
import * as audio from './audio';
import { createAppliances } from './appliances';
import { createGame } from './game';
import { createChair } from './push';
import { createComputer } from './computer';
import { createControls } from './controls';
import { createDaylight } from './daylight';
import { createEntrance } from './entrance';
import { createMusic } from './music';
import { createPointer } from './pointer';
import { setDissolve } from '../dissolve';
import { about, deskDevices, labelOf } from './objects';
import { createPlacement } from './beside';
import { createMessages } from './messages';
import { createMarkers } from './markers';
import { createCabinet } from './cabinet';
import { createGuide } from './guide';
import { $, control, every } from './page';
import { drawStars } from './stars';
import { sunlight } from './sunlight';
import { views } from './layout';
/** @import { Office } from './state' */

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
// A choice made in the room wins over the system setting.
function reducesMotion() {
  const animate = readOfficeMotion();
  return animate === undefined
    ? followsDesktop(readPreferences(), reduced.matches)
    : !animate;
}
const state = createState(new Date(), reducesMotion());
const touch = matchMedia('(pointer:coarse)').matches;
const placement = createPlacement(
  [$('.controls'), $('#look'), $('#ways'), $('#guide')],
  (key) => office.scene.bounds(key),
);
const messages = createMessages($('#tooltip'), $('#toast'), placement);
const detail = createDetail($('#detail'), placement, state, () => {
  office.controls.mark();
  followBag();
});
const arcade = createGame($('#race'), state, {
  repaint: () => office.scene.refresh('tv'),
  say: (text) => answer('ps4', text),
  loaded: () => office.music.connectRadio(),
});
const cabinet = createCabinet($('#collection'));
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
// What the parts below share. Each one is added as it is created.
const office = /** @type {Office} */ ({
  state,
  scene: createRoom($('#scene'), state, readOfficeView(), loseRoom),
  placement,
  messages,
  detail,
  arcade,
  guide,
  phase: 'room',
  byPointer: false,
  twice: touch ? 'Double-tap' : 'Double-click',
  answer,
  toast,
  label,
  refreshLabel,
  opener,
  activate,
  closePanels,
  isCovered,
  setMenu,
  recenter,
  restoreRoom,
});

// Objects answer beside themselves. Other notices stay near the top.
function toast(text) {
  if (office.phase === 'room') messages.say(text);
}
function answer(key, text) {
  if (office.phase === 'room') messages.say(about(key, text), key);
}
function label(key) {
  return labelOf(key, state, audio.muted);
}
function refreshLabel(key) {
  const name = label(key);
  control(key).setAttribute('aria-label', name);
  if (messages.labels(key)) messages.label(key, name);
}
// A click on the artwork has no control to return focus to.
function opener(event) {
  return event.target === office.scene.canvas ? null : event.target;
}
/** Close everything that opens over the room, except the menu. */
function closePanels() {
  detail.hide();
  arcade.close();
  cabinet.close();
  messages.clear();
}
/** Whether the race, the cabinet or the menu is open. */
function isCovered() {
  return (
    !$('#race').hidden || !$('#collection').hidden || !$('#lighting').hidden
  );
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

// These look each other up only when something happens, not while they start.
office.music = createMusic(office);
const appliances = (office.appliances = createAppliances(office));
const computer = (office.computer = createComputer(office));
const hammy = (office.hammy = createHammy(office));
office.chair = createChair(office);
const daylight = createDaylight(office);
const entrance = (office.entrance = createEntrance(office));

let nextPin = 0;
function pin(event, index = nextPin) {
  nextPin = (index + 1) % pins.length;
  detail.pin(index, opener(event));
  audio.chirp(550, 660);
}
// The bag is open exactly while its note is, however that note closes.
function followBag() {
  const open = detail.subject() === 'bag';
  if (open === state.bagOpen) return;
  state.bagOpen = open;
  control('bag').setAttribute('aria-expanded', open);
  refreshLabel('bag');
  office.scene.refresh('bag');
}
function openBag(event) {
  audio.chirp(280, 420);
  const inside = 'Notebook, cord & charger';
  detail.door('bag', inside, 'Profile', '/about/', opener(event));
}
// Where each object's focus ring sits in 2D, and what selecting it does.
const targets = {
  computer: [monitor.x, monitor.y, computer.startMonitor],
  portrait: [portrait.x, portrait.y, computer.togglePortrait],
  mini: [...miniCenter, () => computer.switchInput('mini', false)],
  kvm: [...kvmCenter, () => computer.switchInput('kvm')],
  clock: [...clockCenter, (event) => detail.magnify('clock', opener(event))],
  laptop: [notebook.x, notebook.y, () => computer.switchInput('laptop', true)],
  keyboard: [
    176,
    190,
    () => {
      audio.chirp(320, 390);
      answer('keyboard', office.twice + ' the main monitor to start');
    },
  ],
  board: [...corkCenter, (event) => pin(event)],
  calendar: [
    ...calendarCenter,
    (event) => detail.magnify('calendar', opener(event)),
  ],
  window: [87, 120, daylight.cycleTime],
  music: [...cans, office.music.play],
  coffee: [mug[0], mug[1] - 7, appliances.sip],
  lights: [...light, () => appliances.toggleLamp('lights')],
  aircon: [0, 0, () => appliances.cool('aircon')],
  fan: [0, 0, () => appliances.cool('fan')],
  switcher: [0, 0, () => appliances.cool('switcher')],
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
  pegboard: [...pegCenter, () => appliances.cycleTV('pegboard')],
  tv: [...television, () => appliances.cycleTV('tv')],
  gamepad: [...gamepadCenter, appliances.playRace],
  ps4: [...consoleCenter, appliances.playRace],
  handheld: [...handheld, appliances.toggleDeck],
  chair: [seat[0], seat[1] - 60, office.chair.spin],
  hamster: [seat[0], seat[1], hammy.pet],
  couch: [0, 0, appliances.fluffCouch],
  lamp: [0, 0, () => appliances.toggleLamp('lamp')],
  door: [0, 0, appliances.toggleDoor],
  cabinet: [0, 0, (event) => cabinet.open(opener(event))],
};
office.controls = createControls(office, targets);
office.pointer = createPointer(office, touch);
function activate(key, event) {
  if (office.phase !== 'room' || state.held) return;
  const { visit } = state;
  if (
    key &&
    visit &&
    key === hammyAt(state, performance.now()).station &&
    key !== 'chair' &&
    key !== 'couch'
  ) {
    hammy.disturb('thanks');
    visit.done = true;
    hammy.followMood();
  }
  const closesBag = key === 'bag' && state.bagOpen;
  closePanels();
  if (key !== 'chair') office.chair.settle();
  if (key !== 'computer') computer.forgetTap();
  if (!key) return;
  guide.did('touch');
  if (state.sleeping && key !== 'computer' && deskDevices.includes(key))
    return computer.wake(key);
  if (closesBag) {
    audio.chirp(280, 210);
    return answer('bag', 'Closed');
  }
  if (key === 'board' && !opener(event)) {
    const [column, row] = office.scene.boardPoint(event.clientX, event.clientY);
    if (column > 0) {
      if (row > 0) detail.magnify('calendar');
      else pin(event, 1);
    } else pin(event, row > 0 ? 2 : row > -13 ? 3 : 0);
  } else targets[key][2](event);
}

drawStars();
for (const el of every('[data-icon]')) el.innerHTML = icon(el.dataset.icon);
appliances.describeLamps();
appliances.describeCooling();
control('door').setAttribute('aria-expanded', 'false');
computer.describeInput();
daylight.setLighting(state.time);
daylight.syncClock();
hammy.planWork(20, 15, 0.9);

function connectRoom() {
  office.pointer.connect();
  document.body.dataset.view = office.scene.solid ? '3d' : '2d';
  const next = office.scene.solid ? '2D' : '3D';
  $('#view').textContent = next;
  $('#view').title = 'Switch to ' + next + ' view';
  $('#view').setAttribute('aria-label', $('#view').title);
}
function showRoom(view) {
  office.pointer.cancel();
  detail.hide();
  messages.hideLabel();
  messages.clear();
  office.controls.hover();
  const side = office.scene.facing();
  office.scene.dispose();
  office.scene = createRoom($('#scene'), state, view, loseRoom);
  office.scene.face(side, true);
  connectRoom();
}
// Without a working graphics context the 2D room keeps everything usable.
let roomLost = false;
function loseRoom() {
  if (office.phase !== 'room') {
    roomLost = true;
    return;
  }
  roomLost = false;
  showRoom('2d');
  toast('Switched to 2D');
}
/** Replace a room that was lost behind another screen. */
function restoreRoom() {
  if (roomLost) loseRoom();
}
$('#view').onclick = () => {
  const view = office.scene.solid ? '2d' : '3d';
  showRoom(view);
  audio.chirp(440, office.scene.solid ? 660 : 330);
  if (office.scene.solid !== (view === '3d')) {
    $('#view').hidden = true;
    return toast('3D is unavailable on this device');
  }
  writeOfficeView(view);
};
// A note about something out of sight would point at nothing.
function closeHiddenNote() {
  const subject = detail.subject();
  if (subject && !office.scene.shows(subject)) detail.hide();
}
function recenter() {
  office.scene.recenter();
  closeHiddenNote();
}
function rotate(direction) {
  if (office.phase !== 'room') return;
  guide.did('look');
  messages.hideLabel();
  office.controls.hover();
  // A phone first slides to the edge of the room and then turns it.
  if (office.scene.rotate(direction)) toast(views[office.scene.facing()]);
  closeHiddenNote();
  office.controls.place();
  audio.chirp(direction > 0 ? 392 : 523, direction > 0 ? 523 : 392);
}
for (const button of every('[data-turn]'))
  button.onclick = () => rotate(Number(button.dataset.turn));
$('#lookReset').onclick = recenter;
// Nothing to switch to when the browser could not start the 3D room.
$('#view').hidden = !office.scene.solid && readOfficeView() === '3d';
connectRoom();

// Notes close when the visitor turns to something else. Looking around keeps
// them, and a tap on the room is handled with the object under it.
document.addEventListener('pointerdown', ({ target }) => {
  if (
    target !== office.scene.canvas &&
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
    office.phase !== 'room' ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    event.shiftKey ||
    isCovered()
  )
    return;
  event.preventDefault();
  const button = $('#look' + name);
  if ($('#look').contains(document.activeElement)) button.focus();
  button.click();
});

for (const event of ['pointerdown', 'pointermove', 'keydown'])
  document.addEventListener(event, computer.resetIdle, { capture: true });
computer.resetIdle();
document.addEventListener('pointerdown', () => (office.byPointer = true), true);
document.addEventListener('keydown', () => (office.byPointer = false), true);
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (state.held) return office.pointer.cancel();
  if (!lighting.hidden) {
    setMenu(false);
    timeControl.focus();
    return;
  }
  if (arcade.close(true) || cabinet.close(true) || detail.hide(true)) return;
  messages.hideLabel();
  if (office.phase === 'boot') entrance.login();
  else entrance.back();
});

function updateMotion() {
  const preference = reducesMotion();
  $('#motion').setAttribute('aria-pressed', !preference);
  if (state.reduceMotion !== preference) {
    office.pointer.cancel();
    state.reduceMotion = preference;
    if (state.work || state.lounge || state.visit) hammy.newHabit();
    hammy.followMood();
    office.scene.refresh();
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
  if (state.reduceMotion && office.phase === 'boot') entrance.login();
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
  closePanels();
  if (sunbath) {
    if (!sunlight(state.time)) daylight.chooseTime('morning');
    office.scene.face(0);
    hammy.sendHammy('window', { yaw: 0 });
  } else {
    hammy.sendHammy(
      { spot: { x: 188, y: 0, z: 206 }, mood: activity },
      {
        line:
          activity === 'pouch'
            ? 'One for now. One for later.'
            : 'Reporting for duty. Pet me or drag me to a job.',
      },
    );
  }
  office.scene.reveal('hamster');
  if (!office.byPointer && !sunbath) control('hamster').focus();
}
$('#sunbathe').onclick = () => callHammy('sunbathe');
$('#feedHammy').onclick = () => callHammy('pouch');
$('#callHammy').onclick = () => callHammy('stare');
$('#tips').onclick = () => {
  setMenu(false);
  guide.open(!office.byPointer);
  if (office.byPointer) timeControl.focus({ focusVisible: false });
};
// The browser can bring this page back after it left for the desktop.
window.addEventListener('pageshow', ({ persisted }) => {
  if (persisted) setDissolve(false);
});
reduced.addEventListener('change', updateMotion);
window.addEventListener('storage', updateMotion);
window.addEventListener('pageshow', updateMotion);
updateMotion();
$('#room').removeAttribute('data-loading');
// Reloading at login keeps login, with the office still one step back.
entrance.followHistory();
placement.measure();
// Someone who has been on the desktop knows their way.
if (office.phase === 'room' && !readOfficeGuided() && !readOfficeGuest())
  guide.open();
if (office.phase === 'room' && !readOfficeMarked()) {
  writeOfficeMarked();
  office.markers = createMarkers(
    $('#hotspots'),
    ['computer', 'robot', 'lamp', 'chair'],
    (key) => office.scene.bounds(key),
  );
}
