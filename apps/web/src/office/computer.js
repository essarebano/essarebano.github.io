import * as audio from './audio';
import { names } from './objects';
import { control } from './page';
import { activity } from './screens';
/** @import { Office } from './state' */

/** The longest time between two taps that count as one double-tap, in ms */
export const doubleTap = 480;

/** The screens on the desk: what they show, and when they sleep.
 * @param {Office} office */
export function createComputer(office) {
  const { state, messages } = office;
  let idleTimer, monitorTap;
  function refresh() {
    office.scene.refresh('computer', 'portrait', 'laptop');
  }
  function describeInput() {
    document.body.dataset.source = state.laptop ? 'laptop' : 'mini';
    control('kvm').setAttribute(
      'aria-description',
      state.laptop ? 'Laptop connected' : 'Mac mini connected',
    );
  }
  function switchInput(key, laptop = !state.laptop) {
    state.laptop = laptop;
    describeInput();
    office.scene.refresh('computer', 'portrait', 'laptop', 'kvm', 'mini');
    audio.chirp(440, laptop ? 550 : 660);
    office.answer(
      key,
      key === 'kvm'
        ? names[laptop ? 'laptop' : 'mini'] + ' connected'
        : 'Connected to screens',
    );
  }
  function updateScreens() {
    const workspace = activity(state.time);
    document.body.dataset.screens = state.sleeping ? 'asleep' : 'awake';
    const side = control('portrait');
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
    control('computer').setAttribute(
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
      office.refreshLabel(key);
  }
  function resetIdle() {
    clearTimeout(idleTimer);
    if (office.phase !== 'room' || state.sleeping) return;
    idleTimer = setTimeout(() => {
      if (state.work) return resetIdle();
      state.sleeping = true;
      monitorTap = undefined;
      messages.hideLabel();
      updateScreens();
      refresh();
    }, 30000);
  }
  function wake(key) {
    rouse();
    resetIdle();
    audio.chirp(330, 550);
    office.answer(key, 'Screens awake');
  }
  function togglePortrait() {
    state.portraitOn = !state.portraitOn;
    updateScreens();
    refresh();
    audio.chirp(440, state.portraitOn ? 660 : 220);
    office.answer('portrait', state.portraitOn ? 'On' : 'Off');
  }
  function startMonitor(event) {
    const now = performance.now();
    const second = now - monitorTap <= doubleTap;
    monitorTap = now;
    // The click that wakes the screen also counts as the first of two.
    if (state.sleeping) return wake('computer');
    // Keyboard and assistive activations do not require a timed pointer gesture.
    if (office.opener(event) || second) return office.entrance.enter();
    office.answer('computer', office.twice + ' to start');
  }
  /** Wake the screens without a word, for Hammy or for the way in. */
  function rouse() {
    state.sleeping = false;
    updateScreens();
    refresh();
  }
  return {
    describeInput,
    switchInput,
    updateScreens,
    rouse,
    resetIdle,
    stopIdle: () => clearTimeout(idleTimer),
    wake,
    togglePortrait,
    startMonitor,
    /** Let the next tap on the monitor count as the first of two. */
    forgetTap() {
      monitorTap = undefined;
    },
  };
}
