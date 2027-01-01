// Small goals for one race at a time, from easy to hard. They outlast the best
// score, so there is always something else to try. What was reached is one
// whole number with a bit for each goal, which leaves room for 31. Add new
// goals at the end.
import { lapOf, legCount, rivals, scoreOf } from './race.js';

/** A race can only reach one of the next three, and two in all, so that they
 * last. */
const open = 3;
const most = 2;

/** What counts towards the goals in one race. */
export const newTally = () => ({
  coins: 0,
  bolts: 0,
  jumps: 0,
  streak: 0,
  checkpoints: 0,
  holds: 0,
  hearts: 0,
  hits: 0,
  // Legs in a row in fifth gear or above, and whether this one still counts.
  fast: 0,
  slow: true,
  /** @type {Record<string, number>} */
  passed: {},
});
/** @typedef {ReturnType<typeof newTally>} Tally */

const counters = {
  coin: 'coins',
  bolt: 'bolts',
  cleared: 'checkpoints',
  hold: 'holds',
  heart: 'hearts',
  hit: 'hits',
};
/** Adds what just happened.
 * @param {Tally} tally @param {import('./race').RaceEvent} event */
export function count(tally, { type, rival = '', streak = 0, jumped }, race) {
  if (counters[type]) tally[counters[type]]++;
  if (type === 'pass' && rival in rivals)
    tally.passed[rival] = (tally.passed[rival] ?? 0) + 1;
  if (type === 'close') {
    tally.streak = Math.max(tally.streak, streak);
    if (jumped) tally.jumps++;
  }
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
  ['Make 2 close passes in a row', some('streak', 2)],
  ['Jump over a car', some('jumps', 1)],
  ['Clear a checkpoint', some('checkpoints', 1)],
  ['Start lap 2', lap(2)],
  ['Catch 5 blue bolts', some('bolts', 5)],
  ['Pass 5 rivals', pass(5)],
  ['Win a bronze medal', medal(0)],
  ['Win a heart back', some('hearts', 1)],
  ['Make 5 close passes in a row', some('streak', 5)],
  ['Drive 2 whole legs in gear 5 or 6', some('fast', 2)],
  ['Collect 50 coins', some('coins', 50)],
  ['Reach lap 2 without a crash', unhurt(2)],
  ['Pass Bert twice', ({ passed }) => passed.Bert >= 2],
  ['Start lap 3', lap(3)],
  ['Jump over 3 cars', some('jumps', 3)],
  ['Keep a rival behind you', some('holds', 1)],
  ['Win a silver medal', medal(1)],
  ['Clear 3 checkpoints', some('checkpoints', 3)],
  [
    'Pass all six rivals',
    ({ passed }) => Object.keys(passed).length === Object.keys(rivals).length,
  ],
  ['Make 8 close passes in a row', some('streak', 8)],
  ['Drive a whole lap in gear 5 or 6', some('fast', legCount)],
  ['Start lap 5', lap(5)],
  ['Pass 20 rivals', pass(20)],
  ['Reach lap 3 without a crash', unhurt(3)],
  ['Jump over 6 cars', some('jumps', 6)],
  ['Collect 150 coins', some('coins', 150)],
  ['Win a gold medal', medal(2)],
  ['Start lap 8', lap(8)],
];
const missing = (done) =>
  goals.map((_, i) => i).filter((i) => !((done >> i) & 1));

/** Every goal reached by now. `before` are those from earlier races.
 * @param {number} before @param {number} done @param {Tally} tally */
export function reach(before, done, tally, race) {
  let left = most - (missing(before).length - missing(done).length);
  for (const i of missing(before).slice(0, open))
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
export function nextGoal(done) {
  const left = missing(done);
  const { length } = goals;
  return left.length
    ? `Goal ${length - left.length + 1} of ${length} · ${goals[left[0]][0]}`
    : `All ${length} goals reached`;
}
