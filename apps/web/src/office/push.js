import * as audio from './audio';
import { beginMotion } from './chair';
import { touchdown } from './hamster/mood';
/** @import { Office } from './state' */

const pushInterval = 900;

/** Pushing the chair. Pushes in quick succession build up to a launch.
 * @param {Office} office */
export function createChair(office) {
  const { state } = office;
  let lastPush = -Infinity;
  let pushPoint, chairTimer;
  let chairStep = 0;
  function spin(event) {
    if (state.motion?.kind === 'flight') return;
    const now = performance.now();
    chairStep = now - lastPush < pushInterval ? chairStep + 1 : 1;
    pushPoint =
      event.target === office.scene.canvas
        ? [event.clientX, event.clientY]
        : null;
    lastPush = now;
    const kind = ['nudge', 'spin', 'flight'][chairStep - 1];
    office.hammy.disturb(kind);
    // The push remembers its motion, so dust can hang after the chair stops.
    state.motion = state.push.motion = beginMotion(state.motion, kind);
    office.hammy.followMood();
    document.body.dataset.chair = kind;
    audio.chairSound(kind);
    if (state.reduceMotion)
      office.answer(
        'chair',
        {
          nudge: 'A little nudge',
          spin: 'A spin around the room',
          flight: 'Liftoff!',
        }[kind],
      );
    if (kind === 'flight')
      setTimeout(() => {
        if (office.phase === 'room' && !document.hidden)
          audio.chairSound('land');
      }, touchdown);
    clearTimeout(chairTimer);
    chairTimer = setTimeout(() => {
      state.motion = null;
      document.body.dataset.chair = 'still';
      office.scene.restChair();
    }, state.motion.duration);
  }
  return {
    spin,
    /** Start the next series of pushes from the beginning. */
    settle() {
      lastPush = -Infinity;
    },
    // A swivel can move the armrest or headrest away between taps.
    pushedAt: (x, y) =>
      Boolean(pushPoint) &&
      performance.now() - lastPush < pushInterval &&
      Math.hypot(x - pushPoint[0], y - pushPoint[1]) <= 12,
  };
}
