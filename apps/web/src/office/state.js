import { timeOfDay } from '../daytime';
import { newCooling } from './cooling';
import { tvMode } from './gaming';
import { activity } from './screens';

/**
 * @typedef {import('../daytime').Period} Period
 * @typedef {{ x: number, y: number, z: number, yaw?: number }} Place in room units
 */

/**
 * Everything the room shows, in 2D and in 3D. main.js changes it and the scene
 * draws it. Times are from performance.now().
 * @typedef {object} OfficeState
 * @property {Date} now the clock on the wall
 * @property {Period} time the light outside, which the visitor can choose
 * @property {string} mode `auto` while the light follows the clock
 * @property {boolean} reduceMotion
 * @property {string} channel on the TV
 * @property {number} [channelSince]
 * @property {boolean} ps4 whether the console is on
 * @property {any} race the game on the TV, while someone plays
 * @property {boolean} deckOn the handheld in its dock
 * @property {boolean} portraitOn the second monitor
 * @property {boolean} sleeping whether the screens sleep
 * @property {boolean} lights the light bar on the monitor
 * @property {boolean} lamp the standing lamp beside the couch
 * @property {ReturnType<typeof newCooling>} cooling
 * @property {{ open: boolean, since: number }} door
 * @property {number} fluffed when someone last fluffed the couch
 * @property {boolean} playing the music
 * @property {boolean} laptop whether the screens show the laptop
 * @property {boolean} bagOpen
 * @property {boolean} empty the mug
 * @property {Motion | null} [motion] of the chair
 *
 * What Hammy is doing. Without any of these, he follows his habit.
 * @property {number} [since] when he started his habit
 * @property {{ start: number, spot?: Place }} [held] in the visitor's hand
 * @property {any} [push] his reaction to a push of the chair or a poke
 * @property {Stay} [work] a shift at the desk
 * @property {Stay} [lounge] a break on the couch
 * @property {Visit} [visit] to an object in the room
 * @property {number} [workedAt]
 * @property {number} [pettedAt]
 * @property {number} [botheredAt]
 * @property {number} [exploredAt]
 * @property {number} [fedAt]
 */

/**
 * @typedef {object} Motion
 * @property {string} kind
 * @property {number} start
 * @property {number} angle
 * @property {number} speed
 * @property {number} offset
 * @property {number} sink
 * @property {number} target
 * @property {number} duration
 */

/** @typedef {{ start: number, from: Place }} Stay */

/**
 * @typedef {object} Visit
 * @property {string} [key] the object, unless he was put on the floor
 * @property {Place} spot
 * @property {string} mood
 * @property {number} yaw
 * @property {Place} from
 * @property {number} start
 * @property {number} arrive
 * @property {number} stay
 * @property {number} duration
 * @property {boolean} [asked] whether he has asked for help
 * @property {boolean} [done] whether the visitor has helped
 */

/**
 * The room when the page opens.
 * @param {Date} now
 * @param {boolean} reduceMotion
 * @returns {OfficeState}
 */
export function createState(now, reduceMotion) {
  const time = timeOfDay(now);
  return {
    now,
    time,
    mode: 'auto',
    reduceMotion,
    channel: tvMode(time),
    ps4: false,
    race: null,
    deckOn: activity(time) === 'evening',
    portraitOn: true,
    sleeping: false,
    lights: true,
    lamp: true,
    cooling: newCooling(),
    door: { open: false, since: -Infinity },
    fluffed: -Infinity,
    playing: false,
    laptop: false,
    bagOpen: false,
    empty: false,
  };
}
