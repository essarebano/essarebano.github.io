import { isDarkPeriod, timeOfDay } from '../daytime';
import * as audio from './audio';
import { tvMode } from './gaming';
import { habitAt } from './hamster/routine';
import { icon } from './icons';
import { $, control, every } from './page';
import { activity } from './screens';
import { sunlight } from './sunlight';
/** @import { Office } from './state' */

/** The clock, and the time of day that the whole room follows.
 * @param {Office} office */
export function createDaylight(office) {
  const { state, appliances, computer, hammy } = office;
  let clockTimer, calendarDate;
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
      control('calendar').setAttribute(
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
    control('clock').setAttribute('aria-description', exact);
    office.detail.refresh();

    const time = state.mode === 'auto' ? timeOfDay(now) : state.mode;
    if (time !== state.time) setLighting(time);
    // The second hand is not worth a picture of the whole room during a race.
    else if (dateChanged || !state.race?.driving)
      office.scene.refreshClock(dateChanged);
  }
  function setLighting(time) {
    const workspace = activity(time);
    // Sunset and night share one evening. Keep manual channel and power choices at dusk.
    if (workspace !== activity(state.time)) {
      appliances.showChannel(tvMode(time));
      state.ps4 = false;
      if (workspace !== 'meeting') state.deckOn = workspace === 'evening';
    }
    const habit = habitAt(state.time);
    state.time = time;
    if (
      habit !== habitAt(time) ||
      (state.visit?.key === 'window' && !sunlight(time))
    )
      hammy.newHabit();
    $('#sunbathe').textContent = sunlight(time)
      ? 'Sunbathe'
      : 'Morning sunbath';
    document.body.dataset.activity = workspace;
    appliances.updateTV();
    computer.updateScreens();
    appliances.serveCoffee();
    for (const option of every('[data-mode]'))
      option.setAttribute(
        'aria-pressed',
        String(option.dataset.mode === state.mode),
      );
    $('#time i').innerHTML = icon(state.time === 'night' ? 'moon' : 'sun');
    document.body.dataset.time = state.time;
    $('#login').dataset.theme = isDarkPeriod(time) ? 'dark' : 'light';
    office.scene.refresh();
  }
  function chooseTime(mode) {
    state.mode = mode;
    setLighting(mode === 'auto' ? timeOfDay(state.now) : mode);
    audio.chirp();
  }
  function cycleTime() {
    const modes = ['morning', 'day', 'sunset', 'night'];
    chooseTime(modes[(modes.indexOf(state.time) + 1) % modes.length]);
    office.answer('window', $('[data-mode=' + state.time + ']').textContent);
  }
  for (const option of $('#lighting').querySelectorAll('[data-mode]'))
    option.onclick = () => chooseTime(option.dataset.mode);
  window.addEventListener('focus', syncClock);
  window.addEventListener('pageshow', syncClock);
  document.addEventListener('visibilitychange', syncClock);
  return { syncClock, setLighting, chooseTime, cycleTime };
}
