// Small goals for one race at a time, from easy to hard. They outlast the best
// score, so there is always something else to try. What was reached is one
// whole number with a bit for each goal, and 31 is all it has room for. Keep
// each goal where it is. `order` says when it comes up.
import { lapOf, legCount, rivals, scoreOf } from './race.js';

/** A race can only reach one of the next three, and two in all, so that they
 * last. After a few races without any, one more opens up. */
const few = 3;
const openFor = (dry) => (dry < few ? 3 : 4);
const most = 2;

/** What counts towards the goals in one race. */
export const newTally = () => ({
  coins: 0,
  jumps: 0,
  streak: 0,
  checkpoints: 0,
  bends: 0,
  holds: 0,
  hearts: 0,
  hits: 0,
  // Drifts with pink sparks
  drifts: 0,
  // Legs in a row in fifth gear or above, and whether this one still counts.
  fast: 0,
  slow: true,
  /** @type {Record<string, number>} */
  passed: {},
});
/** @typedef {ReturnType<typeof newTally>} Tally */

const counters = {
  coin: 'coins',
  cleared: 'checkpoints',
  bend: 'bends',
  hold: 'holds',
  heart: 'hearts',
  hit: 'hits',
};
/** Adds what just happened.
 * @param {Tally} tally @param {import('./race').RaceEvent} event */
export function count(
  tally,
  { type, rival = '', streak = 0, jumped, tier },
  race,
) {
  if (counters[type]) tally[counters[type]]++;
  if (type === 'pass' && rival in rivals)
    tally.passed[rival] = (tally.passed[rival] ?? 0) + 1;
  if (type === 'close') {
    tally.streak = Math.max(tally.streak, streak);
    if (jumped) tally.jumps++;
  }
  if (type === 'drift' && tier === 3) tally.drifts++;
  if (type === 'arrival') {
    tally.fast = tally.slow ? 0 : tally.fast + 1;
    tally.slow = false;
  }
  if (race.gear < 5) tally.slow = true;
}
/** How many rivals were left behind. @param {Tally} tally */
export const beaten = ({ passed }) =>
  Object.values(passed).reduce((a, b) => a + b, 0);

/** At least this many of something. */
const some = (what, least) => (tally) => tally[what] >= least;
const lap = (number) => (_, race) => lapOf(race) >= number - 1;
const medal = (i) => (_, race) => scoreOf(race) >= race.rules.medals[i].points;
const unhurt = (number) => (tally, race) =>
  !tally.hits && lap(number)(tally, race);
const pass = (least) => (tally) => beaten(tally) >= least;
/** @type {[string, (tally: Tally, race: any) => boolean][]} */
const goals = [
  ['Collect 10 coins', some('coins', 10)],
  ['Reach the Beach', (_, { arrivals }) => arrivals >= 3],
  ['2 close passes in a row', some('streak', 2)],
  ['Jump over a car', some('jumps', 1)],
  ['Take a sharp bend cleanly', some('bends', 1)],
  ['Start lap 2', lap(2)],
  ['Clear a checkpoint', some('checkpoints', 1)],
  ['Pass 5 rivals', pass(5)],
  ['Win a bronze medal', medal(0)],
  ['Win a heart back', some('hearts', 1)],
  ['5 close passes in a row', some('streak', 5)],
  ['Two whole legs in gear 5+', some('fast', 2)],
  ['Collect 50 coins', some('coins', 50)],
  ['Reach lap 2 unhurt', unhurt(2)],
  ['Pass Bert twice', ({ passed }) => passed.Bert >= 2],
  ['Start lap 3', lap(3)],
  ['Jump over 3 cars', some('jumps', 3)],
  ['Keep a rival behind you', some('holds', 1)],
  ['Win a silver medal', medal(1)],
  ['Take 10 sharp bends cleanly', some('bends', 10)],
  [
    'Pass all six rivals',
    ({ passed }) => Object.keys(passed).length === Object.keys(rivals).length,
  ],
  ['8 close passes in a row', some('streak', 8)],
  ['A whole lap in gear 5+', some('fast', legCount)],
  ['Start lap 5', lap(5)],
  ['Pass 20 rivals', pass(20)],
  ['Reach lap 3 unhurt', unhurt(3)],
  ['Jump over 6 cars', some('jumps', 6)],
  ['Collect 150 coins', some('coins', 150)],
  ['Win a gold medal', medal(2)],
  ['Start lap 8', lap(8)],
  ['Make a perfect drift', some('drifts', 1)],
];
// From easy to hard. The drift came later, and is one of the first.
const order = goals.map((_, i) => i).slice(0, -1);
order.splice(3, 0, goals.length - 1);
const missing = (done) => order.filter((i) => !((done >> i) & 1));

/** How many of them are reached. @param {number} done */
export const countGoals = (done) => goals.length - missing(done).length;

/** Every goal reached by now. `before` are those from earlier races.
 * `dry` is how many races in a row reached none.
 * @param {number} before @param {number} done @param {Tally} tally */
export function reach(before, done, tally, race, dry = 0) {
  let left = most - (missing(before).length - missing(done).length);
  for (const i of missing(before).slice(0, openFor(dry)))
    if (left > 0 && !((done >> i) & 1) && goals[i][1](tally, race)) {
      done |= 1 << i;
      left--;
    }
  return done;
}
/** The names of the goals in `now` that were not in `before`. */
export const fresh = (now, before) =>
  goals.filter((_, i) => ((now & ~before) >> i) & 1).map(([name]) => name);
/** What to try next, for the cover. */
export function openGoals(done, dry = 0) {
  const left = missing(done);
  const { length } = goals;
  return {
    title: left.length
      ? `Next goals · ${length - left.length} of ${length} done`
      : `All ${length} goals reached`,
    names: left.slice(0, openFor(dry)).map((i) => goals[i][0]),
  };
}
