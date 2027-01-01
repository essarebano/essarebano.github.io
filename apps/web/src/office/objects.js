/** @import { OfficeState } from './state' */

// One plain name per object. Its label, message, note and accessible name all
// start with it, so they cannot drift apart.
export const names = {
  computer: 'Main monitor',
  portrait: 'Portrait monitor',
  mini: 'Mac mini',
  kvm: 'KVM switch',
  clock: 'Wall clock',
  laptop: 'Laptop',
  keyboard: 'Keyboard and mouse',
  board: 'Corkboard',
  calendar: 'Calendar',
  window: 'Window',
  music: 'Headphones',
  coffee: 'Coffee',
  lights: 'Monitor lamp',
  bag: 'Laptop bag',
  robot: 'Robot figurine',
  pegboard: 'Controller pegboard',
  tv: 'TV',
  gamepad: 'Game controller',
  ps4: 'PS4',
  handheld: 'Steam Deck',
  chair: 'Desk chair',
  hamster: 'Hammy',
  aircon: 'Aircon',
  fan: 'Electric fan',
  switcher: 'Aircon and fan timer',
  couch: 'Couch',
  lamp: 'Standing lamp',
  door: 'Door',
  cabinet: 'Hobby cabinet',
};

export const about = (key, text) => names[key] + (text ? ' · ' + text : '');

export const deskDevices = ['computer', 'laptop', 'keyboard', 'portrait'];

/**
 * The name, then what selecting the object does or whether it is on.
 * @param {OfficeState} state
 */
export function labelOf(key, state, muted) {
  const power = (on) => (on ? 'On' : 'Off');
  const play = 'Play Skyway HEX';
  if (state.sleeping && deskDevices.includes(key))
    return about(key, 'Wake screens');
  return about(
    key,
    {
      computer: 'Start computer',
      portrait: power(state.portraitOn),
      mini: 'Connect to screens',
      kvm: 'Switch input',
      clock: 'Look closer',
      laptop: 'Connect to screens',
      board: 'Read a note',
      calendar: 'Look closer',
      window: 'Change time of day',
      music: muted
        ? 'Play music · Turns sound on'
        : state.playing
          ? 'Pause music'
          : 'Play music',
      coffee: state.empty ? 'Refill' : 'Take a sip',
      lights: power(state.lights),
      bag: state.bagOpen ? 'Close' : 'See Profile',
      robot: 'See Projects',
      pegboard: 'Change channel',
      tv: state.ps4 ? play : 'Change channel',
      gamepad: state.ps4 ? play : 'Turn on the PS4',
      ps4: state.ps4 ? play : 'Turn on',
      handheld: power(state.deckOn),
      chair: 'Give it a spin',
      hamster: 'Pet or drag me',
      aircon: power(state.cooling.running === 'aircon'),
      fan: power(state.cooling.running === 'fan'),
      switcher: power(state.cooling.auto),
      couch: 'Fluff the pillows',
      lamp: power(state.lamp),
      door: state.door.open ? 'Close' : 'Open',
      cabinet: 'Look closer',
    }[key],
  );
}
