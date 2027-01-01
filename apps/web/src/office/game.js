import { doubleTap } from './computer';
import { about } from './objects';
/** @import { Office } from './state' */

/** The PS4. One tap turns it on, and two go through the TV into the race.
 * @param {Office} office */
export function createGame(office) {
  const { state } = office;
  let tapped;
  function turnOn() {
    office.appliances.changeTV('game', true);
    // The pictures of the race are for visitors who turn the console on.
    import('./demo')
      .then(({ demo }) => {
        state.demo = demo;
        office.scene.refresh('tv');
      })
      .catch((error) => console.error('The demo could not load', error));
  }
  /** Select the console, its controller or the TV that it is on. */
  function select(key, event) {
    // Measure the taps themselves, even if drawing the room delayed a click.
    const now = event.timeStamp;
    const second = now - tapped <= doubleTap;
    tapped = now;
    // Keyboard and assistive activations do not require a timed pointer gesture.
    const pressed = office.opener(event);
    if (state.ps4 && (pressed || second)) return office.entrance.play(key);
    const next = pressed ? 'Select again to play' : office.twice + ' to play';
    if (state.ps4) return office.answer(key, next);
    turnOn();
    // The tap that turns it on also counts as the first of two.
    const on = key === 'ps4' ? 'On' : about('ps4', 'On');
    office.answer(key, on + ' · ' + next);
  }
  return {
    select,
    forgetTap() {
      tapped = undefined;
    },
  };
}
