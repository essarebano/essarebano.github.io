import { raceView } from './highway';
import { demoRace } from './race';
/** @import { Period } from './state' */

/** What the TV shows while the console is on: a drive that never ends.
 * @param {Period} time */
export const demo = (time, seconds) => raceView(demoRace(seconds), time);
