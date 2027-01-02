// A game controller, in the layout that browsers call standard. It is the one
// of the PS4 in the office and of most others.
/** @typedef {'nitro' | 'up' | 'down' | 'camera' | 'pause'} Press */
/** @type {Record<number, Press>} */
const layout = {
  0: 'nitro',
  2: 'nitro',
  3: 'camera',
  4: 'down',
  5: 'up',
  9: 'pause',
  12: 'up',
  13: 'down',
};
// Held for as long as the drift lasts: the triggers and the right-hand button.
const brakes = [1, 6, 7];
const slack = 0.14; // A worn stick does not rest at zero.

/**
 * Looks at the controller for as long as one is connected, also between races.
 * @param {(press: Press) => void} act called once for each button that goes down
 */
export function createGamepad(act) {
  let side = 0,
    looking = false;
  /** @type {Set<number>} */
  let down = new Set();
  /** Browsers that know no controllers have no list of them either. */
  const find = () =>
    [...(navigator.getGamepads?.() ?? [])].find(
      (pad) => pad?.connected && pad.mapping === 'standard',
    );
  function look() {
    const pad = find();
    looking = !!pad;
    side = 0;
    if (!pad) return;
    requestAnimationFrame(look);
    const pressed = new Set(
      pad.buttons.flatMap((button, i) => (button.pressed ? [i] : [])),
    );
    const before = down;
    down = pressed;
    const stick = pad.axes[0] ?? 0;
    const far = Math.max(0, Math.abs(stick) - slack) / (1 - slack);
    side =
      Number(pressed.has(15)) - Number(pressed.has(14)) ||
      Math.sign(stick) * Math.min(1, far);
    for (const i of pressed) if (!before.has(i) && layout[i]) act(layout[i]);
  }
  function begin() {
    if (looking || !find()) return;
    looking = true;
    requestAnimationFrame(look);
  }
  window.addEventListener('gamepadconnected', begin);
  begin();
  return {
    /** How far the stick is to one side, from -1 to 1. */
    side: () => side,
    /** Whether a button for the handbrake is down. */
    braking: () => looking && brakes.some((i) => down.has(i)),
    connected: () => looking,
    /** @param {number} strength from 0 to 1 @param {number} duration in ms */
    rumble(strength, duration) {
      const motor = find()?.vibrationActuator;
      void motor
        ?.playEffect?.('dual-rumble', {
          duration,
          strongMagnitude: strength,
          weakMagnitude: strength,
        })
        .catch(() => {});
    },
  };
}
