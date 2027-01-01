// Small goals for one race at a time, from easy to hard. They outlast the best
// score, so there is always something else to try. What was reached is one
// whole number with a bit for each goal. Add new goals at the end.
import { lapOf, rivals } from './race.js';

/** What counts towards the goals in one race. */
export const newTally = () => ({
  coins: 0,
  jumps: 0,
  streak: 0,
  checkpoints: 0,
  hearts: 0,
  hits: 0,
  /** @type {Record<string, number>} */
  passed: {},
});
/** @typedef {ReturnType<typeof newTally>} Tally */

/** Adds what just happened.
 * @param {Tally} tally @param {import('./race').RaceEvent} event */
export function count(tally, { type, rival = '', streak = 0, jumped }) {
  if (type === 'coin') tally.coins++;
  if (type === 'cleared') tally.checkpoints++;
  if (type === 'heart') tally.hearts++;
  if (type === 'hit') tally.hits++;
  if (type === 'pass' && rival in rivals)
    tally.passed[rival] = (tally.passed[rival] ?? 0) + 1;
  if (type !== 'close') return;
  tally.streak = Math.max(tally.streak, streak);
  if (jumped) tally.jumps++;
}

/** @type {[string, (tally: Tally, race: any) => boolean][]} */
const goals = [
  ['Collect 10 coins', ({ coins }) => coins >= 10],
  ['Reach the Beach', (_, { arrivals }) => arrivals >= 3],
  ['Make 2 close passes in a row', ({ streak }) => streak >= 2],
  ['Jump over a car', ({ jumps }) => jumps >= 1],
  ['Clear a checkpoint', ({ checkpoints }) => checkpoints >= 1],
  ['Start a second lap', (_, race) => lapOf(race) >= 1],
  ['Pass Bert twice in a race', ({ passed }) => passed.Bert >= 2],
  ['Win a heart back', ({ hearts }) => hearts >= 1],
  ['Make 5 close passes in a row', ({ streak }) => streak >= 5],
  [
    'Reach the Highlands with every heart',
    ({ hits }, { arrivals }) => arrivals >= 4 && !hits,
  ],
  [
    'Pass all six rivals in a race',
    ({ passed }) => Object.keys(passed).length === Object.keys(rivals).length,
  ],
  ['Start a third lap', (_, race) => lapOf(race) >= 2],
  ['Jump over 5 cars in a race', ({ jumps }) => jumps >= 5],
  ['Clear 3 checkpoints in a race', ({ checkpoints }) => checkpoints >= 3],
  ['Start a fifth lap', (_, race) => lapOf(race) >= 4],
];

/** Every goal reached so far, with those that were reached before.
 * @param {number} done @param {Tally} tally */
export const reach = (done, tally, race) =>
  goals.reduce(
    (all, [, met], i) => (met(tally, race) ? all | (1 << i) : all),
    done,
  );
/** The names of the goals in `now` that were not in `before`. */
export const fresh = (now, before) =>
  goals.filter((_, i) => ((now & ~before) >> i) & 1).map(([name]) => name);
/** What to try next, for the cover. */
export function nextGoal(done) {
  const at = goals.findIndex((_, i) => !((done >> i) & 1));
  const left = goals.filter((_, i) => !((done >> i) & 1)).length;
  return at < 0
    ? 'All ' + goals.length + ' goals reached'
    : 'Goal ' +
        (goals.length - left + 1) +
        ' of ' +
        goals.length +
        ' · ' +
        goals[at][0];
}
