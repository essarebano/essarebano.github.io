import * as audio from './audio';
import { handOver, press, shiftOver } from './cooling';
import { habitAt } from './hamster/routine';
import { names } from './objects';
import { $, control } from './page';
/** @import { Office } from './state' */

// The lamps have a second switch in the room settings.
const lamps = { lights: '#barLight', lamp: '#floorLamp' };
const channels = {
  news: 'News',
  reality: 'Reality Show',
  series: 'Series',
  movie: 'Movie',
  game: 'Game',
  off: 'Off',
};

/** What switches on, opens or runs out: lamps, cooling, door, couch, coffee, TV.
 * @param {Office} office */
export function createAppliances(office) {
  const { state, messages, arcade } = office;
  let shiftTimer;
  let sips = 0;
  function describeLamps() {
    for (const [key, setting] of Object.entries(lamps))
      for (const el of [$(setting), control(key)])
        el.setAttribute('aria-pressed', state[key]);
    Object.keys(lamps).forEach(office.refreshLabel);
  }
  function toggleLamp(key) {
    state[key] = !state[key];
    describeLamps();
    office.scene.refresh();
    audio.chirp(440, state[key] ? 660 : 330);
  }
  function setCooling(cooling) {
    clearTimeout(shiftTimer);
    const changed = cooling.running !== state.cooling.running;
    state.cooling = cooling;
    const { running, auto } = cooling;
    if (running && auto)
      shiftTimer = setTimeout(
        () => {
          setCooling(handOver(state.cooling, performance.now()));
          if (office.phase === 'room')
            office.toast(
              state.cooling.running === 'fan'
                ? 'Timer · Aircon rests, fan on'
                : 'Timer · Fan rests, aircon on',
            );
        },
        Math.max(0, cooling.since + shiftOver - performance.now()),
      );
    describeCooling();
    if (changed && office.phase === 'room') audio.hum(running);
    office.scene.refresh('aircon', 'fan', 'switcher');
  }
  function describeCooling() {
    const { running, auto } = state.cooling;
    document.body.dataset.cooling = running ?? 'off';
    for (const key of ['aircon', 'fan'])
      control(key).setAttribute('aria-pressed', running === key);
    const timer = control('switcher');
    timer.setAttribute('aria-pressed', auto);
    timer.setAttribute(
      'aria-description',
      { aircon: 'Aircon has power', fan: 'Fan has power' }[running] ??
        'Nothing has power',
    );
    for (const key of ['aircon', 'fan', 'switcher']) office.refreshLabel(key);
  }
  function cool(key) {
    setCooling(press(state.cooling, key, performance.now()));
    const { running, auto } = state.cooling;
    const next = running === 'fan' ? 'aircon' : 'fan';
    office.answer(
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
    control('door').setAttribute('aria-expanded', state.door.open);
    office.refreshLabel('door');
    office.scene.refresh('door');
    audio.creak(state.door.open);
    office.answer('door', state.door.open ? 'Creaks open a crack' : 'Closed');
  }
  function fluffCouch() {
    state.fluffed = performance.now();
    office.scene.refresh('couch');
    audio.pat();
    const company = document.body.dataset.hammyPlace === 'couch';
    if (company) {
      office.hammy.disturb('fluff');
      office.hammy.followMood();
    }
    office.answer(
      'couch',
      company ? 'Pillows fluffed. Hammy is not amused.' : 'Pillows fluffed ♡',
    );
  }
  function sip() {
    if (state.empty) {
      state.empty = false;
      sips = 0;
      office.answer('coffee', 'Freshly brewed');
      audio.chirp();
    } else {
      if (++sips === 3) state.empty = true;
      office.answer(
        'coffee',
        state.empty ? 'The mug is empty' : 'A warm sip ♡',
      );
      audio.chirp(380, 250);
    }
    office.refreshLabel('coffee');
    office.scene.refresh('coffee');
  }
  /** The mug is on the desk only in the morning. */
  function serveCoffee() {
    const coffee = control('coffee');
    coffee.hidden = state.time !== 'morning';
    if (!coffee.hidden) return;
    if (messages.labels('coffee')) messages.hideLabel();
    state.empty = false;
    sips = 0;
    office.refreshLabel('coffee');
  }
  function updateTV() {
    document.body.dataset.tv = state.channel;
    control('tv').setAttribute('aria-description', channels[state.channel]);
    control('handheld').setAttribute('aria-pressed', state.deckOn);
    control('ps4').setAttribute('aria-pressed', state.ps4);
    office.refreshLabel('handheld');
    office.hammy.followMood();
  }
  function toggleDeck() {
    state.deckOn = !state.deckOn;
    if (!state.deckOn && !state.ps4 && state.channel === 'game')
      showChannel('news');
    updateTV();
    office.scene.refresh('tv', 'handheld', 'ps4');
    audio.chirp(440, state.deckOn ? 880 : 220);
    office.answer('handheld', state.deckOn ? 'On' : 'Off');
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
    office.scene.refresh('tv', 'handheld', 'ps4');
    audio.chirp(390, 520);
  }
  function playRace(event) {
    changeTV('game', true);
    // Pointer visitors return to the room, keyboard visitors to the console.
    arcade.open(office.opener(event));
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
    office.answer(key, channels[state.channel]);
  }
  for (const [key, setting] of Object.entries(lamps))
    $(setting).onclick = () => toggleLamp(key);
  return {
    describeLamps,
    toggleLamp,
    describeCooling,
    cool,
    toggleDoor,
    fluffCouch,
    sip,
    serveCoffee,
    updateTV,
    toggleDeck,
    showChannel,
    playRace,
    cycleTV,
  };
}
