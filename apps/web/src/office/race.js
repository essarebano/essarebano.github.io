// The racing game's rules, apart from drawing and input. Distances run from 0
// at the player's bumper to 1 at the horizon.
export const lanes = [-1, 0, 1];
const spacing = 0.52; // Between rows of traffic.
const length = 0.05; // Half a car, front to back.
const width = 0.6; // Lanes between two centers that still touch.
const swerve = 8; // Lanes per second.
const paints = 5;

export const speedAt = (seconds) => Math.min(0.95, 0.45 + seconds * 0.01);
export const scoreOf = (race) => Math.floor(race.distance * 100);

export const newRace = () => ({
  lane: 0,
  x: 0,
  seconds: 0,
  distance: 0,
  nextRow: 0.2,
  cars: [],
  over: false,
});

export function steer(race, direction) {
  if (!race.over)
    race.lane = Math.max(-1, Math.min(1, race.lane + Math.sign(direction)));
}

/** One or two cars side by side. A lane always stays open. */
function row(random) {
  const open = Math.floor(random() * lanes.length);
  const blocked = lanes.filter((_, i) => i !== open);
  if (random() < 0.45) blocked.splice(Math.floor(random() * 2), 1);
  return blocked.map((lane) => ({
    lane,
    z: 1,
    paint: Math.floor(random() * paints),
    truck: random() < 0.25,
  }));
}

/** Moves the race forward in place. Keep dt under 0.05 so nothing is skipped. */
export function advance(race, dt, random = Math.random) {
  if (race.over) return;
  const travel = speedAt(race.seconds) * dt;
  race.seconds += dt;
  race.distance += travel;
  const drift = race.lane - race.x;
  race.x += Math.sign(drift) * Math.min(Math.abs(drift), swerve * dt);
  for (const car of race.cars) car.z -= travel;
  race.cars = race.cars.filter((car) => car.z > -0.12);
  race.nextRow -= travel;
  if (race.nextRow <= 0) {
    race.cars.push(...row(random));
    race.nextRow += spacing;
  }
  race.over = race.cars.some(
    ({ lane, z }) => Math.abs(z) < length && Math.abs(lane - race.x) < width,
  );
}

/** What the TV shows while nobody plays. The middle lane stays clear. */
export function demoRace(t) {
  const cars = [0, 1, 2].map((i) => {
    const run = t * 0.4 + i / 3;
    const count = Math.floor(run) * 3 + i;
    return {
      lane: count % 2 ? 1 : -1,
      z: 1 - (run % 1) * 1.1,
      paint: count % paints,
      truck: count % 4 === 3,
    };
  });
  return { ...newRace(), distance: t * 0.4, cars };
}
