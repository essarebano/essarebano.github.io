// A stop is somewhere to stand, something to do there and an order for the
// visitor. Share standing room between objects that live together.
import { sunlight, sunSpot } from '../sunlight.js';
import { places } from '../layout.js';
/** @import { OfficeState } from '../state' */

const desk = [57, 60, 106];
const consoleTop = [166, 38, 39];
const corner = [228, 2, 77];
const breeze = [70, 1, places.fan.z];
const bench = [241, 1, places.bag.z];
const stops = {
  computer: [desk, 'type', 'Start the computer. We have work to do.'],
  keyboard: [[57, 60, 88], 'type', 'Your turn. Check the keyboard.'],
  portrait: [[58, 58, 69], 'sniff', 'Check the portrait monitor for me.'],
  laptop: [[59, 59, 158], 'type', 'Connect the laptop. I need more screens.'],
  mini: [[58, 58, 140], 'sniff', 'Connect the Mac mini, please.'],
  kvm: [[58, 58, 140], 'boss', 'Switch inputs with the KVM. Chop chop.'],
  lights: [desk, 'stretch', 'Try the monitor lamp. I’m squinting.'],
  window: [[60, 58, 178], 'stretch', 'Tap the window. Pick a better hour.'],
  music: [[56, 58, 76], 'dance', 'Put on the headphones. Dance break!'],
  coffee: [[55, 60, 88], 'sniff', 'Drink your coffee before it goes cold.'],
  robot: [[59, 58, 22], 'boss', 'Ask the robot for Projects. I want a review.'],
  tv: [consoleTop, 'watch', 'Change the channel. I’ve seen this one.'],
  handheld: [[137, 38, 42], 'sniff', 'Check the Steam Deck. Is it game time?'],
  ps4: [consoleTop, 'dance', 'Start a race on the PS4. I’ll supervise.'],
  gamepad: [consoleTop, 'dance', 'Grab the controller. Beat my score.'],
  pegboard: [corner, 'sniff', 'Tap the pegboard to change the channel.'],
  clock: [corner, 'glare', 'Check the wall clock. Are we late?'],
  board: [corner, 'boss', 'Read the corkboard. There’s a memo for you.'],
  calendar: [corner, 'stretch', 'Check the calendar. When’s snack day?'],
  aircon: [breeze, 'sniff', 'Try the aircon. This coat is very warm.'],
  fan: [breeze, 'stretch', 'Turn on the fan. Cool my whiskers.'],
  switcher: [breeze, 'boss', 'Set the timer. Give the fan a shift.'],
  couch: [[162, 29, 294], 'loaf', 'Fluff the couch. My nap starts now.'],
  lamp: [[239, 1, 272], 'stretch', 'Try the standing lamp. I’m reading.'],
  door: [[241, 1, 245], 'sniff', 'Open the door. Check for deliveries.'],
  cabinet: [[239, 1, 128], 'sniff', 'Open the hobby cabinet. Pick a book.'],
  bag: [bench, 'boss', 'Open the laptop bag. Fetch Essa’s Profile.'],
  chair: [[141, 45, 121], 'groom', 'Give my chair a spin. Just one!'],
};

export const stations = Object.keys(stops);

/** @param {OfficeState} state */
export function assignment(key, state) {
  const [, , order] = stops[key];
  if (key === 'window' && sunlight(state.time))
    return 'Sun break. Keep this spot warm for me.';
  if (key === 'coffee' && state.empty)
    return 'Refill the mug. We’re running on fumes.';
  if (key === 'tv' && state.channel === 'off')
    return 'Turn the TV back on. I’m on next.';
  if (key === 'door' && state.door.open)
    return 'Close the door. There’s a draft.';
  if (key === 'music' && state.playing)
    return 'Pause the headphones. Meeting in session!';
  if (key === 'fan' && state.cooling.running === 'fan')
    return 'Stop the fan. I’m losing my fur.';
  return order;
}

export function station(key) {
  const [[x, y, z], mood] = stops[key];
  return { spot: { x, y, z }, mood };
}

// Keep a floor drop clear of the walls, chair, desk, TV stand and lounge.
export function landing(point, time = 'night') {
  if (
    sunlight(time) &&
    Math.hypot(point.x - sunSpot.x, point.z - sunSpot.z) < 25
  )
    return 'window';
  const x = Math.min(242, Math.max(94, point.x));
  const z = Math.min(258, Math.max(74, point.z));
  if (Math.hypot(x - 141, z - 115) < 43) return 'chair';
  if (Math.hypot(x - places.table.x, z - places.table.z) < 33)
    return { x: places.table.x, y: places.table.y + 3, z: places.table.z };
  return { x, y: Math.hypot(x - 142, z - 125) < 65 ? 2 : 0, z };
}
