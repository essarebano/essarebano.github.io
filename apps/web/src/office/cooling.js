// The aircon and the fan share one outlet through a changeover timer. Only one
// has power at a time. Everything is worked out from the state and the time.
import { places } from './layout.js';
/** @import { OfficeState } from './state' */

const { sin, cos, exp, PI, max, min } = Math;

/** How long each one runs before the timer hands over, in milliseconds. */
export const shiftOver = 20000;
const other = { aircon: 'fan', fan: 'aircon' };

export const newCooling = () => ({
  running: null,
  // Set while the timer alternates between the two.
  auto: false,
  since: -Infinity,
  fan: { since: 0, run: 0, speed: 0, on: false },
});
function power(cooling, running, auto, now) {
  const on = running === 'fan';
  const { fan } = cooling;
  return {
    running,
    auto,
    since: now,
    fan: on === fan.on ? fan : { ...fanRun(fan, now), on, since: now },
  };
}
/** What a tap on the aircon, fan or timer does. */
export function press(cooling, key, now) {
  const { running, auto } = cooling;
  if (key === 'switcher')
    return auto
      ? power(cooling, null, false, now)
      : power(cooling, running ?? 'aircon', true, now);
  if (running === key) return power(cooling, null, false, now);
  // The aircon always runs on the timer. The fan can run on its own.
  return power(cooling, key, auto || key === 'aircon', now);
}
/** Hand over to the other one when the timer runs out. */
export const handOver = (cooling, now) =>
  power(cooling, other[cooling.running], true, now);

// The blades take a moment to reach full speed and to coast to a stop.
const inertia = 0.7;
function fanRun({ on, since, run, speed }, now) {
  const t = max(0, now - since) / 1000;
  const goal = on ? 1 : 0;
  const rest = exp(-t / inertia);
  return {
    run: run + goal * t + (speed - goal) * inertia * (1 - rest),
    speed: goal + (speed - goal) * rest,
  };
}
/**
 * Turn of the blades and of the head, and whether either still moves.
 * @param {OfficeState} state
 */
export function fanPose({ cooling, reduceMotion }, now) {
  if (reduceMotion) return { spin: 0, sweep: 0, moving: false };
  const { run, speed } = fanRun(cooling.fan, now);
  return {
    spin: run * 21,
    sweep: 0.5 * sin(run * 0.9),
    moving: speed > 0.01,
  };
}
/**
 * Swing of the aircon's louvers, from -1 to 1.
 * @param {OfficeState} state
 */
export const louvers = ({ cooling, reduceMotion }, now) =>
  cooling.running === 'aircon' && !reduceMotion
    ? sin((now - cooling.since) / 900)
    : 0;
/**
 * Position of the timer's dial, from 0 to 1.
 * @param {OfficeState} state
 */
export const dial = ({ cooling }, now) =>
  cooling.auto ? min(1, max(0, (now - cooling.since) / shiftOver)) : 0;

export const wisps = 24,
  trail = 22;
/**
 * One wisp of moving air. It leaves the aircon or the fan, crosses the room,
 * sinks on the far side and returns along the floor.
 * @param {OfficeState} state
 */
export function airflow({ cooling, reduceMotion }, now, index) {
  const { running, since } = cooling;
  if (!running || reduceMotion) return null;
  const t = max(0, now - since) / 1000;
  const cold = running === 'aircon';
  const head = t * 0.15 - ((index * 0.618) % 1);
  // Each wisp waits for its turn, so the breeze builds up from the source.
  if (head < 0) return null;
  const source = cold ? places.aircon : places.fan;
  const wide = ((index * 7) % wisps) / (wisps - 1);
  const points = Array.from({ length: trail }, (_, i) => {
    const u = max(0, head - i * 0.0045) % 1;
    const a = 2 * PI * u;
    const away = (1 - cos(a)) / 2;
    // Aim the start of the loop out of the machine instead of up the wall.
    const height = cold ? 68 : 52,
      lift = cold ? 50 : 26;
    return {
      x: source.x + 12 + (222 - 34 * wide) * away,
      // Each wisp curls as it drifts.
      y:
        height +
        lift * sin(a + (cold ? 0.9 : 0.4)) +
        5 * away * sin(a * 9 + index * 2),
      z:
        source.z - (34 + 150 * wide) * away + 9 * away * cos(a * 9 + index * 2),
    };
  });
  const u = head % 1;
  return {
    points,
    color: cold ? '#c4f1ff' : '#fff1d0',
    // Strongest near the machine, and gone before it reaches the wall again
    strength: min(1, u / 0.04) * (1 - u) ** 0.5,
  };
}
