import * as audio from '../audio';
import { $ } from '../page';
import { sunlight } from '../sunlight';
import { travelling } from './mood';
import {
  disposition,
  habitAt,
  hammyAt,
  isFree,
  pushed,
  startLounging,
  startVisit,
  startWork,
  workDone,
} from './routine';
import { assignment, stations } from './rounds';
/** @import { Office } from '../state' */

/** Hammy as the visitor meets him: where he goes and how he answers.
 * @param {Office} office */
export function createHammy(office) {
  const { state, detail } = office;
  let moodTimer, workTimer, previousStop;
  let pets = 0;
  // Hammy reacts, complains and goes back to his routine on his own schedule.
  function followMood() {
    const now = performance.now();
    if (state.held) return;
    if (workDone(state, now)) newHabit();
    const { mood, next, spot, station } = hammyAt(state, now);
    const { dataset } = document.body;
    dataset.hammyPlace = !spot
      ? 'chair'
      : (state.visit?.key ??
        (state.work ? 'desk' : state.lounge ? 'couch' : 'floor'));
    if (dataset.hamster !== mood) {
      dataset.hamster = mood;
      if (office.phase === 'room' && !document.hidden) {
        if (mood === 'cross') audio.scold();
        if (mood === 'sigh') audio.sigh();
      }
      office.scene.restChair();
    }
    if (
      station &&
      state.visit &&
      !state.visit.asked &&
      office.phase === 'room' &&
      !document.hidden
    ) {
      state.visit.asked = true;
      if (!$('#toast').textContent && !detail.subject() && !office.isCovered())
        office.answer('hamster', assignment(station, state));
    }
    office.controls.placeHammy();
    clearTimeout(moodTimer);
    if (next === undefined) return;
    // Keep his control beside him while he runs. Round up, or a sliver of a
    // millisecond could call this again and again.
    const wait =
      travelling(mood) && !state.reduceMotion ? Math.min(next, 100) : next;
    moodTimer = setTimeout(followMood, Math.max(1, Math.ceil(wait)));
  }
  /** Drop whatever he was doing and go back to his habit for this time of day. */
  function newHabit() {
    const away = state.work || state.lounge || state.visit;
    if (state.work) state.workedAt = performance.now();
    state.push = state.work = state.lounge = state.visit = undefined;
    state.since = performance.now();
    if (!away) return;
    office.scene.refresh('computer', 'keyboard');
    planWork(60, 60, 0.7);
  }
  function planWork(soonest, spread, chance) {
    clearTimeout(workTimer);
    workTimer = setTimeout(
      () => {
        const idle =
          office.phase === 'room' && !document.hidden && !state.motion;
        const roll = Math.random();
        if (!idle || roll >= chance || !isFree(state, performance.now()))
          return planWork(60, 60, 0.7);
        const feeling = disposition(state, performance.now());
        if (feeling.irritated) return planWork(20, 15, chance);
        if (feeling.curious && roll >= chance * 0.24 && roll < chance * 0.64) {
          const stops = availableStops().filter((key) => key !== previousStop);
          if (stops.length) {
            previousStop =
              sunlight(state.time) &&
              stops.includes('window') &&
              roll < chance * 0.46
                ? 'window'
                : stops[Math.floor(Math.random() * stops.length)];
            startVisit(
              state,
              previousStop,
              performance.now(),
              office.scene.facingYaw(),
            );
            followMood();
            return;
          }
        }
        if (
          habitAt(state.time) === 'run' ||
          roll < chance * (feeling.tired ? 0.12 : 0.5)
        )
          goToWork();
        else {
          startLounging(state, performance.now());
          followMood();
        }
      },
      (soonest + spread * Math.random()) * 1000,
    );
  }
  function goToWork(atKeys = false) {
    startWork(state, performance.now(), atKeys);
    office.computer.rouse();
    office.computer.resetIdle();
    followMood();
  }
  /** Record how he takes a push of the chair or a poke. */
  function disturb(kind) {
    const now = performance.now();
    state.push = pushed(state, kind, now);
    if (kind === 'pet' || kind === 'thanks') state.pettedAt = now;
    else state.botheredAt = now;
  }
  function availableStops() {
    return stations.filter(
      (key) =>
        key !== 'chair' &&
        (key !== 'coffee' || state.time === 'morning') &&
        office.scene.shows(key),
    );
  }
  function pet() {
    if (state.motion?.kind === 'flight' || state.held) return;
    const before = hammyAt(state, performance.now());
    disturb('pet');
    audio.peep();
    const praise = [
      'Fine. One more scratch. ♡',
      'You’re promoted. Chief ear scratcher.',
      'Enough! …Other ear, please.',
    ];
    office.answer(
      'hamster',
      before.mood === 'cross'
        ? 'Apology accepted. ♡'
        : praise[pets++ % praise.length],
    );
    followMood();
  }
  function sendHammy(
    target,
    { line = 'New office. Same boss.', yaw = office.scene.facingYaw() } = {},
  ) {
    state.held = undefined;
    const wasWorking = state.work;
    if (target === 'keyboard' && !state.reduceMotion) {
      goToWork(true);
      office.scene.restChair();
      return office.answer('hamster', 'I’ll type. You review the tickets.');
    }
    startVisit(state, target, performance.now(), yaw, true);
    if (wasWorking) office.scene.refresh('computer', 'keyboard');
    if (target === 'couch') {
      state.fluffed = performance.now();
      office.scene.refresh('couch');
    }
    if (typeof target !== 'string') office.answer('hamster', line);
    audio.pat();
    office.scene.restChair();
    followMood();
  }
  /** Hold him at a spot. What he was doing waits until he is put down. */
  function carry(spot) {
    if (state.held) state.held.spot = spot;
    else {
      clearTimeout(moodTimer);
      state.held = { start: performance.now(), spot };
      document.body.dataset.hamster = 'carried';
      document.body.dataset.hammyPlace = 'held';
    }
  }
  return {
    followMood,
    newHabit,
    planWork,
    disturb,
    availableStops,
    pet,
    sendHammy,
    carry,
  };
}
