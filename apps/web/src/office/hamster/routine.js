// Hammy's day. Everything here is worked out from the state of the room and the
// time, so the 2D and 3D rooms always agree on what he is doing and where.
import { sunlight, sunSpot } from '../sunlight.js';
import { station } from './rounds.js';
import {
  facing,
  forage,
  plushPose,
  restYaw,
  rugRadius,
  snack,
  speeds,
  stash,
  shoving,
  touchdown,
  typing,
} from './mood.js';
/** @import { OfficeState, Stay, Visit } from '../state' */

const { sin, cos, PI, hypot, atan2, min, max, abs, round } = Math;
const turn = 2 * PI;

/** He naps in the morning, watches TV in the afternoon and runs at night. */
export function habitAt(time) {
  return { morning: 'nap', day: 'watch' }[time] ?? 'run';
}

// Places are in room units: x and z run along the two walls and y points up.
export const seatAt = { x: 145, y: 45, z: 118 };
const rug = { x: 142, z: 125, r: rugRadius };
// Under the desk beside its drawers, and behind the main monitor
const hideouts = {
  run: { cover: { x: 44, y: 0, z: 138 }, peek: { x: 62, y: 0, z: 108 } },
  work: { cover: { x: 5, y: 57, z: 118 }, peek: { x: 5, y: 57, z: 146 } },
};
// The end of the couch without the blanket, where he faces the TV
export const couchAt = { x: 189, y: 29, z: 304, yaw: (3 * PI) / 4 };
const keys = { x: 57, y: 60 },
  mouseAt = { x: 37, y: 57, z: 67 };

const smooth = (p) => p * p * (3 - 2 * p);
const mix = (a, b, p) => a + (b - a) * p;
const between = (a, b, p) => ({
  x: mix(a.x, b.x, p),
  y: mix(a.y, b.y, p),
  z: mix(a.z, b.z, p),
});
const apart = (a, b) => hypot(a.x - b.x, a.z - b.z);
const onRug = (angle, r = rug.r) => ({
  x: rug.x + r * cos(angle),
  y: 2,
  z: rug.z + r * sin(angle),
});
/** The way he faces while moving from one place to another. */
const towards = (a, b) =>
  atan2(b.x - a.x - (b.z - a.z), b.x - a.x + (b.z - a.z));

// Charge around the rug, then investigate the near edge in short
// excursions. Each leg begins exactly where the previous one ended.
const start = -0.2;
// Ease into a leg and brake before stopping. Integrate speed so distance
// and the step cycle advance together, even on a very short dash.
const ramp = 180;
function travelTime(t, ms) {
  if (t <= 0) return 0;
  if (t < ramp) return (t * t) / (2 * ramp);
  if (t > ms - ramp) return ms - ramp - (ms - t) ** 2 / (2 * ramp);
  return t - ramp / 2;
}
const route =
  /** @type {[from: number, to: number, mood: string, pause: string, rest: number][]} */ ([
    [start, 1.75 + turn, 'run', 'sniff', 2080],
    [1.75, 0.8, 'walk', 'stare', 3200],
    [0.8, start - turn, 'sprint', 'dig', 1920],
    // Stop at the scent, pick up two seeds and take them to the cache.
    [start, 0.65, 'walk', 'forage', forage],
    [0.65, 1.4, 'walk', 'pouch', (snack * 2.6) / 3],
    [1.4, 0.4, 'carrySeeds', 'stash', stash],
    [0.4, 0.45 - turn, 'run', 'scrub', 2400],
    [0.45, 1.9, 'sprint', 'scratch', 2400],
    [1.9, 0.75, 'walk', 'groom', 2400],
    [0.75, start + turn, 'sprint', 'stretch', 2400],
  ]).map(([from, to, mood, pause, rest]) => ({
    from,
    to,
    mood,
    pause,
    rest,
    gathering: ['forage', 'pouch', 'stash'].includes(pause),
    speed: speeds[mood],
    ms: ramp + (abs(to - from) * rug.r) / speeds[mood],
  }));
const circuit = route.reduce((sum, { ms, rest }) => sum + ms + rest, 0);

// A tangent is exact even while braking. The signed radius also tells the
// paws how far the inside and outside tracks travel during each stance.
const heading = (angle, direction) =>
  -angle - PI / 4 + (direction < 0 ? PI : 0);

const delta = (a, b) => atan2(sin(b - a), cos(b - a));
function pivot(a, b) {
  const angle = delta(a, b);
  return { angle, ms: max(220, 130 + abs(angle) * 125) };
}

// Turn on all fours at each end of the pause. Reserve the middle for the
// complete action (especially the last seed) without lengthening the lap.
function stopped(leg, following, t) {
  const { from, to, pause, rest, gathering } = leg;
  const yaw = facing[pause] ?? restYaw;
  const arrive = heading(to, to - from);
  const enter = pivot(arrive, yaw);
  const exit = pivot(yaw, heading(to, following.to - following.from));
  const spot = onRug(to);
  const leaving = t >= rest - exit.ms;
  if (t < enter.ms || leaving) {
    const { angle, ms } = leaving ? exit : enter;
    const age = leaving ? t - (rest - ms) : t;
    const full = (leaving ? following : leg).mood === 'carrySeeds';
    // The opposite 2D view still shows the front of fixed-pose sprites.
    // Turn towards that view as well. Sniff has its own directional frames.
    const far = pause === 'sniff' ? yaw + PI : yaw;
    const start = leaving ? far : arrive + PI;
    const end = leaving ? heading(to, following.to - following.from) + PI : far;
    const progress = smooth(age / ms);
    return {
      mood: full ? 'pivotFull' : 'pivot',
      age,
      gathering,
      next: ms - age,
      spot: {
        ...spot,
        yaw: (leaving ? yaw : arrive) + angle * progress,
        farYaw: start + delta(start, end) * progress,
      },
    };
  }
  const elapsed = t - enter.ms;
  const span = rest - enter.ms - exit.ms;
  const catchBreath = leg.mood === 'sprint' ? 540 : 0;
  if (elapsed < catchBreath)
    return {
      mood: 'recover',
      gathering,
      elapsed,
      age: (elapsed * 2400) / catchBreath,
      next: catchBreath - elapsed,
      spot: { ...spot, yaw },
    };
  return {
    mood: pause,
    gathering,
    elapsed: elapsed - catchBreath,
    age: ((elapsed - catchBreath) * rest) / (span - catchBreath),
    next: span - elapsed,
    spot: { ...spot, yaw },
  };
}

// The next lap brings him back to the same cache to dig it up. Swap
// actions at existing stops so neither the path nor its clock jumps.
const revisit = route.map((leg) => {
  switch (leg.pause) {
    case 'pouch':
      return { ...leg, pause: 'forage' };
    case 'stash':
      return { ...leg, mood: 'walk', pause: 'dig' };
    case 'scrub':
      return { ...leg, pause: 'preen' };
    case 'groom':
      return { ...leg, pause: 'beg' };
    case 'stare':
      return { ...leg, pause: 'pancake' };
    default:
      return leg;
  }
});

function running(clock) {
  let t = ((clock % circuit) + circuit) % circuit;
  const lap = Math.floor(clock / circuit);
  const legs = lap % 2 ? revisit : route;
  for (const [i, leg] of legs.entries()) {
    const { from, to, mood, rest, ms, gathering } = leg;
    if (t < ms) {
      // One long dash on the first lap, two short bursts on the next.
      const split = lap % 2 && mood === 'sprint' && ms > 2000;
      const distanceTime = split
        ? ((t < ms / 2
            ? travelTime(t, ms / 2)
            : ms / 2 - ramp + travelTime(t - ms / 2, ms / 2)) *
            (ms - ramp)) /
          (ms - 2 * ramp)
        : travelTime(t, ms);
      const age = distanceTime * (leg.speed / speeds[mood]);
      const angle = mix(from, to, distanceTime / (ms - ramp));
      return {
        mood,
        age,
        elapsed: t,
        gathering,
        next: ms - t,
        curve: Math.sign(from - to),
        spot: { ...onRug(angle), yaw: heading(angle, to - from) },
      };
    }
    t -= ms;
    if (t < rest) return stopped(leg, legs[(i + 1) % legs.length], t);
    t -= rest;
  }
  return running(0);
}

// One shift at the desk. A step with two places moves him between them.
const key = (z) => ({ ...keys, z });
const shift = [
  { mood: 'run', ms: 750, to: key(88), leap: 26 },
  { mood: 'type', ms: 3400, from: key(88), to: key(120), yaw: typing[0] },
  { mood: 'type', ms: 2800, from: key(120), to: key(88), yaw: typing[1] },
  { mood: 'sniff', ms: 1300, from: key(88) },
  { mood: 'run', ms: 450, from: key(88), to: mouseAt },
  { mood: 'shove', ms: 3900, from: mouseAt, yaw: shoving },
  { mood: 'run', ms: 450, from: mouseAt, to: key(88) },
  { mood: 'type', ms: 3400, from: key(88), to: key(120), yaw: typing[0] },
  { mood: 'run', ms: 750, from: key(120), leap: 26 },
];
export const shiftLength = shift.reduce((sum, { ms }) => sum + ms, 0);
/** @param {OfficeState} state */
const home = (state) =>
  habitAt(state.time) === 'run' ? running(0).spot : seatAt;

/** @param {OfficeState} state */
function working(state, clock) {
  let t = max(0, clock);
  for (const step of shift) {
    if (t >= step.ms) {
      t -= step.ms;
      continue;
    }
    const from = step.from ?? state.work?.from ?? seatAt,
      to = step.to ?? (step.leap ? home(state) : from);
    const p = t / step.ms;
    const spot = between(from, to, step.leap ? smooth(p) : p);
    if (step.leap) spot.y += step.leap * sin(PI * p);
    spot.yaw = step.yaw ?? (apart(from, to) > 1 ? towards(from, to) : restYaw);
    return { mood: step.mood, age: t, next: step.ms - t, spot, desk: true };
  }
}

// A nap or a show on the couch: hop over, settle down, and hop back.
const hopOver = 1150,
  stay = 50000;
export const loungeLength = hopOver * 2 + stay;
function hopping(from, to, t, height = 34) {
  const p = t / hopOver;
  const spot = between(from, to, smooth(p));
  spot.y += height * sin(PI * p);
  spot.yaw = towards(from, to);
  return { mood: 'run', age: t, next: hopOver - t, spot };
}
/** @param {OfficeState} state */
function lounging(state, clock, now) {
  const { from } = /** @type {Stay} */ (state.lounge);
  if (clock < hopOver) return hopping(from, couchAt, max(0, clock));
  if (clock >= hopOver + stay)
    return hopping(couchAt, seatAt, clock - hopOver - stay);
  // As on the chair, start a fresh nap or show after an interruption.
  const rested =
    state.push?.base === 'lounge'
      ? now - state.push.start - lasts(state.push.steps)
      : clock - hopOver;
  const doing = resting(state, rested, now);
  const left = hopOver + stay - clock;
  return {
    ...doing,
    next: min(doing.next ?? left, left),
    spot: { ...couchAt },
  };
}
/** @param {OfficeState} state */
function awayClock(state, base, now) {
  const { push } = state;
  return push?.base === base
    ? push.clock + max(0, now - push.start - lasts(push.steps))
    : now - state[base].start;
}

// Each inspection has an arrival, a demand, time to investigate, and a
// return trip. A visitor can also put him straight at a station.
/** @param {OfficeState} state */
export function startVisit(state, target, now, yaw = restYaw, dropped = false) {
  const key = typeof target === 'string' ? target : undefined;
  const bask = key === 'window' && sunlight(state.time);
  const { spot, mood } = bask
    ? { spot: sunSpot, mood: 'sunbathe' }
    : key
      ? station(key)
      : target.spot
        ? target
        : { spot: target, mood: 'groom' };
  const stay = bask ? 24000 : 10800;
  if (mood === 'pouch') state.fedAt = now;
  if (key) state.exploredAt = now;
  const from = dropped ? spot : (hammyAt(state, now).spot ?? seatAt);
  const arrive = dropped || state.reduceMotion ? 0 : hopOver;
  state.push = state.work = state.lounge = undefined;
  state.visit = {
    key,
    spot,
    mood,
    yaw,
    from,
    start: now,
    arrive,
    stay,
    duration: arrive + stay + (state.reduceMotion ? 0 : hopOver),
  };
}
/** @param {OfficeState} state */
function visiting(state, clock) {
  const { key, spot, mood, yaw, from, arrive, done, stay } =
    /** @type {Visit} */ (state.visit);
  // Heading smoothing samples the recent past. An instant drop has no
  // approach to sample, so hold the first pose even for those samples.
  clock = max(0, clock);
  if (clock < arrive) return hopping(from, spot, clock, 68);
  const t = clock - arrive;
  if (t >= stay) return hopping(spot, home(state), t - stay, 68);
  const waiting = key && !done;
  const inspect = (pose, since, until, direction = yaw) => ({
    mood: pose,
    age: t - since,
    next: until - t,
    spot: key === 'chair' ? undefined : { ...spot, yaw: direction },
    station: done ? undefined : key,
  });
  if (mood === 'sunbathe') {
    // Six slow breaths, then one stretch before heading home.
    const end = stay - 2400;
    return t < end
      ? inspect('sunbathe', 0, end, yaw - 0.28)
      : inspect('stretch', end, stay, yaw - 0.28);
  }
  if (!key) {
    // A treat is followed by a stunned pause and a thorough wash.
    if (mood === 'pouch') {
      if (t < snack) return inspect('pouch', 0, snack);
      if (t < 8400) return inspect('stare', snack, 8400);
      return inspect('scrub', 8400, stay);
    }
    if (t < 3600) return inspect(mood, 0, 3600);
    if (t < 6000) return inspect('dig', 3600, 6000);
    if (t < 8400) return inspect('scratch', 6000, 8400);
    return inspect('scrub', 8400, stay);
  }
  if (waiting && t < 3600) return inspect('boss', 0, 3600);
  if (t >= 8400) return inspect(waiting ? 'glare' : 'stretch', 8400, stay);

  // He watches what the visitor did, without toggling their controls.
  let action = mood;
  if (key === 'tv' && state.channel === 'off') action = 'glare';
  if (key === 'music' && !state.playing) action = 'glare';
  if (key === 'fan' && state.cooling.running === 'fan') action = 'dance';
  if (action === 'sniff' && t >= 5500 && t < 7400)
    return inspect('forage', 5500, 7400, facing.forage);
  const direction =
    action === 'type'
      ? typing[0]
      : action === 'watch'
        ? towards(spot, { x: 193, z: 18 })
        : yaw;
  const searching = action === 'sniff';
  return inspect(
    action,
    searching && t >= 7400 ? 7400 : waiting ? 3600 : 0,
    searching && t < 5500 ? 5500 : 8400,
    direction,
  );
}

/**
 * Where the pushed mouse is and how much he has typed, for the desk.
 * @param {OfficeState} state
 */
export function deskWork(state, now) {
  const doing = hammyAt(state, now);
  if (!doing.desk) return null;
  let typed = 0,
    t = workClock(state, now);
  for (const { mood, ms } of shift) {
    if (mood === 'type') typed += min(max(0, t), ms);
    t -= ms;
  }
  const shoved = doing.mood === 'shove' ? sin((turn * doing.age) / 1300) : 0;
  return {
    keys: round(typed / 85),
    typing: doing.mood === 'type',
    mouse:
      doing.mood === 'shove'
        ? 5 * (0.5 - 0.5 * cos((turn * doing.age) / 1300))
        : 0,
    pointer: [0.5 + 0.35 * shoved, 0.5 + 0.3 * sin(doing.age / 610)],
  };
}
/** @param {OfficeState} state */
const workClock = (state, now) => awayClock(state, 'work', now);
const lasts = (steps) => steps.reduce((sum, { ms }) => sum + ms, 0);

// What each push does to him, as [mood, how long] in milliseconds.
const seated = {
  nap: {
    // It takes more than a nudge to wake a hamster in the morning.
    nudge: [['stir', 1500]],
    spin: [
      ['startled', 1500],
      ['dizzy', 2000],
      ['cross', 3400],
      ['sigh', 1800],
    ],
  },
  watch: {
    nudge: [
      ['startled', 1100],
      ['cross', 3400],
    ],
    spin: [
      ['startled', 1500],
      ['dizzy', 2000],
      ['cross', 3400],
    ],
  },
};
const flight = [
  ['braced', touchdown],
  ['dizzy', 3300],
  ['cross', 3400],
  ['groom', 2400],
];
function reaction(base, kind, napping) {
  if (kind === 'pet' || kind === 'thanks') return [['happy', 1920]];
  if (base === 'visit')
    return kind === 'fluff'
      ? [
          ['startled', 1100],
          ['cross', 3400],
        ]
      : [['glare', 1700]];
  if (base === 'lounge') {
    // The chair is too far away to bother him much. Shaking the couch does.
    if (kind === 'fluff')
      return [
        ['startled', 1500],
        ['cross', 3400],
        ...(napping ? [['sigh', 1800]] : []),
      ];
    if (kind === 'flight')
      return [
        ['startled', touchdown],
        ['cross', 3400],
      ];
    if (napping) return [['stir', 1500]];
    return kind === 'poke' ? seated.watch.nudge : [['glare', 1700]];
  }
  if (base === 'nap' || base === 'watch')
    return kind === 'flight'
      ? [...flight, ...(base === 'nap' ? [['sigh', 1800]] : [])]
      : seated[base][kind];
  if (kind === 'spin') return [['cross', 3400]];
  if (base === 'work') return [['glare', 1700]];
  return [['startled', 1500]];
}

/** Move around the rug instead of through the chair in the middle. */
function detour(from, to, p) {
  const polar = ({ x, z }) => [
    atan2(z - rug.z, x - rug.x),
    hypot(x - rug.x, z - rug.z),
  ];
  const [a, r] = polar(from),
    [b, s] = polar(to);
  const way = atan2(sin(b - a), cos(b - a));
  // Leave the rug last and return to it first, clear of the desk.
  const [round, out] = [p / 0.7, (p - 0.6) / 0.4];
  const angle = s > r ? min(1, round) : max(0, 1 - (1 - p) / 0.7),
    reach = s > r ? max(0, out) : min(1, p / 0.4);
  return {
    ...onRug(a + way * angle, mix(r, s, reach)),
    y: mix(from.y, to.y, p),
  };
}
const journey = (base, from, to) => {
  const path = base === 'run' ? detour : between;
  let far = 0;
  for (let i = 0; i < 12; i++)
    far += apart(path(from, to, i / 12), path(from, to, (i + 1) / 12));
  return { path, far };
};
const move = (base, from, to, speed, floor = 260) => {
  const { path, far } = journey(base, from, to);
  return { mood: 'run', ms: max(floor, far / speed), from, to, path };
};

/**
 * Work out his whole reaction when the chair is pushed or he is touched.
 * @param {OfficeState} state
 */
export function pushed(state, kind, now) {
  const doing = hammyAt(state, now);
  const { base } = doing;
  const { mood, age, from, spot } = doing;
  const push = {
    kind,
    start: now,
    base,
    clock: doing.clock,
    spot,
    from: plushPose(mood, age, from, doing.curve),
  };
  const steps = [];
  let place = spot;
  if (spot && hideouts[base] && kind === 'flight' && !state.reduceMotion) {
    // Take cover until the chair is down, peek out, then complain.
    const { cover, peek } = hideouts[base];
    const bolt = move(base, spot, cover, 0.13);
    steps.push(
      bolt,
      {
        mood: 'braced',
        ms: max(300, touchdown + 350 - bolt.ms),
        from: cover,
        hidden: true,
      },
      {
        ...move(base, cover, peek, 0.036, 350),
        mood: 'startled',
        hidden: true,
        yaw: restYaw,
      },
      { mood: 'startled', ms: 900, from: peek, hidden: true },
      { mood: 'cross', ms: 3400, from: peek, hidden: true },
    );
    place = peek;
  } else if (spot && hideouts[base] && kind === 'flight')
    steps.push({ mood: 'braced', ms: touchdown }, { mood: 'cross', ms: 3400 });
  else
    for (const [mood, ms] of reaction(
      base === 'visit' && !spot ? 'watch' : base,
      kind,
      habitAt(state.time) === 'nap',
    ))
      steps.push({ mood, ms, from: spot });
  // Walk back to where he left off.
  if (spot && !state.reduceMotion) {
    const left = {
      run: running,
      work: (t) => working(state, t),
      visit: (t) => visiting(state, t),
      lounge: (t) => lounging(state, t, now),
    }[base](push.clock).spot;
    if (apart(place, left) > 2) steps.push(move(base, place, left, 0.07));
  }
  return { ...push, steps };
}

/** @param {OfficeState} state */
function reacting({ push, reduceMotion }, now) {
  let t = now - push.start;
  if (t < 0)
    return { mood: 'startled', age: 0, spot: push.spot, base: push.base };
  for (const step of push.steps) {
    if (t >= step.ms) {
      t -= step.ms;
      continue;
    }
    const { mood, ms, from, to, path, yaw, hidden } = step;
    let spot = from ?? push.spot;
    if (to) {
      const at = (p) => path(from, to, p);
      const p = t / ms;
      spot = { ...at(p), yaw: yaw ?? towards(at(p), at(p + 0.01)) };
    } else if (
      spot &&
      !reduceMotion &&
      push.base === 'run' &&
      push.kind !== 'flight'
    ) {
      // A pet or nudge pauses the lap. Face the visitor, then turn back
      // before the clock resumes, even when facing nearly away from them.
      const progress = smooth(min(1, t / 260, (ms - t) / 260));
      spot = { ...spot, yaw: spot.yaw + delta(spot.yaw, restYaw) * progress };
    } else if (spot)
      spot = {
        ...spot,
        yaw:
          push.base === 'lounge'
            ? couchAt.yaw
            : push.base === 'visit'
              ? spot.yaw
              : restYaw,
      };
    return {
      mood,
      age: t,
      next: ms - t,
      spot,
      base: push.base,
      clock: push.clock,
      // He slips under the desk or behind the monitor at the very end of his dash.
      hidden: hidden || (to && push.kind === 'flight' && t / ms > 0.8),
      desk: push.base === 'work',
    };
  }
}

/** @param {OfficeState} state */
function idle(state, now) {
  const { push, work, lounge, visit } = state;
  const ended = push && push.start + lasts(push.steps);
  let since = state.since ?? 0;
  if (work) {
    const clock = workClock(state, now);
    if (clock < shiftLength)
      return { ...working(state, clock), base: 'work', clock };
    since = now - (clock - shiftLength);
  }
  if (visit) {
    const clock = awayClock(state, 'visit', now);
    if (clock < visit.duration)
      return { ...visiting(state, clock), base: 'visit', clock };
    since = now - (clock - visit.duration);
  }
  if (lounge) {
    const clock = awayClock(state, 'lounge', now);
    if (clock < loungeLength)
      return { ...lounging(state, clock, now), base: 'lounge', clock };
    since = now - (clock - loungeLength);
  }
  const base = habitAt(state.time);
  const away = work || lounge || visit;
  const clock =
    push?.base === base && !away ? push.clock + now - ended : now - since;
  const rested = push && !away ? now - ended : clock;
  if (base === 'run') {
    if (state.reduceMotion)
      return { mood: 'sniff', age: 0, spot: running(0).spot, base, clock };
    return { ...running(clock), base, clock };
  }
  return { ...resting(state, rested, now), base, clock };
}
// Short memories belong to this room session. Sample them at the start
// of a break so a timeout never cuts a gesture in half.
/** @param {OfficeState} state */
export function disposition(state, now) {
  const kindness = state.pettedAt ?? -Infinity;
  const upset = state.botheredAt ?? -Infinity;
  const work = state.workedAt ?? -Infinity;
  return {
    hungry: now - (state.fedAt ?? -Infinity) > 90000,
    relaxed: kindness > max(upset, work) && now - kindness < 60000,
    irritated: upset > kindness && now - upset < 30000,
    curious: now - (state.exploredAt ?? -Infinity) > 75000,
    tired: habitAt(state.time) === 'nap' || now - work < 85000,
  };
}

/**
 * Asleep or watching TV, on the chair or the couch
 * @param {OfficeState} state
 */
function resting(state, rested, now) {
  const nap = habitAt(state.time) === 'nap';
  const period = nap ? 40800 : 35200;
  const t = state.reduceMotion ? 0 : rested % period;
  if (state.reduceMotion && nap) return { mood: 'asleep', age: 0 };
  const feeling = disposition(state, now - t);
  if (nap) {
    if (t < 14800) return { mood: 'asleep', age: t, next: 14800 - t };
    if (t < 16000) return { mood: 'dream', age: t - 14800, next: 16000 - t };
    if (t < 17800) return { mood: 'asleep', age: t - 16000, next: 17800 - t };
    if (t < 19000) return { mood: 'stir', age: t - 17800, next: 19000 - t };
    if (t < 28000) {
      const alternate =
        (Math.floor(rested / period) + Number(Boolean(state.lounge))) % 2;
      return {
        mood: alternate ? 'loaf' : 'curl',
        age: t - 19000,
        next: 28000 - t,
      };
    }
    if (t < 30400) return { mood: 'stretch', age: t - 28000, next: 30400 - t };
    if (t < 32800) return { mood: 'groom', age: t - 30400, next: 32800 - t };
    if (t < 36000) return { mood: 'nest', age: t - 32800, next: 36000 - t };
    return {
      mood: feeling.hungry ? 'pouch' : 'pancake',
      age: t - 36000,
      next: period - t,
    };
  }
  // He notices every change of channel, and minds when the TV goes off.
  const changed = now - (state.channelSince ?? -Infinity);
  if (state.channel === 'off')
    return { mood: 'glare', age: min(changed, rested) };
  if (changed < 1300 && changed < rested)
    return { mood: 'wow', age: changed, next: 1300 - changed };
  if (state.reduceMotion) return { mood: 'watch', age: 0 };
  if (feeling.relaxed && t < 7200)
    return { mood: 'pancake', age: t, next: 7200 - t };
  if (feeling.irritated && t < 3200)
    return { mood: 'stare', age: t, next: 3200 - t };
  if (t < 15200)
    return { mood: 'watch', age: min(t, changed - 1300), next: 15200 - t };
  if (t < 17600)
    return {
      mood: state.channel === 'game' ? 'dance' : 'wow',
      age: t - 15200,
      next: 17600 - t,
    };
  if (t < 20800)
    return {
      mood: feeling.hungry ? 'beg' : 'stare',
      age: t - 17600,
      next: 20800 - t,
    };
  if (t < 25600)
    return {
      mood: feeling.hungry ? 'pouch' : 'preen',
      age: t - 20800,
      next: 25600 - t,
    };
  if (t < 28000) return { mood: 'scrub', age: t - 25600, next: 28000 - t };
  if (t < 30400) return { mood: 'scratch', age: t - 28000, next: 30400 - t };
  if (t < 32800) return { mood: 'preen', age: t - 30400, next: 32800 - t };
  return { mood: 'stretch', age: t - 32800, next: period - t };
}
/** @param {OfficeState} state */
const current = (state, now) =>
  (state.push && reacting(state, now)) || idle(state, now);

// One telling moment of each mood for a room without animation.
export const portrait = {
  dream: 510,
  nest: 1200,
  preen: 1800,
  recover: 360,
  beg: 600,
  pancake: 920,
  pivot: 70,
  pivotFull: 70,
  pouch: 2350,
  carrySeeds: 140,
  stash: 740,
  forage: 520,
  scrub: 700,
  scratch: 540,
  dig: 120,
  walk: 170,
  sprint: 100,
  sunbathe: 1800,
  happy: 240,
  carried: 180,
  boss: 300,
  stretch: 1200,
  dance: 160,
  startled: 900,
  braced: 900,
  dizzy: 300,
  cross: 110,
  groom: 300,
  sigh: 1050,
  stir: 90,
  wow: 900,
  sniff: 0,
};

/**
 * His mood, how long it has lasted and when the next one starts. `spot` is where
 * he stands when he is off the chair.
 * @param {OfficeState} state
 */
export function hammyAt(state, now) {
  if (state.held)
    return {
      mood: 'carried',
      age: state.reduceMotion ? portrait.carried : now - state.held.start,
      spot: state.held.spot,
      hidden: true,
    };
  const doing = current(state, now);
  const { mood, spot } = doing;
  if (state.reduceMotion)
    return { ...doing, age: portrait[mood] ?? 0, from: undefined };
  if (doing.age < 420) {
    const then = now - (doing.elapsed ?? doing.age) - 1;
    if (state.push && then < state.push.start && now >= state.push.start)
      doing.from = state.push.from;
    else if (then > 0) {
      const before = current(state, then);
      if (before.mood !== mood)
        doing.from = plushPose(
          before.mood,
          before.age,
          undefined,
          before.curve,
        );
    }
  }
  const flight =
    state.push?.kind === 'flight' &&
    now < state.push.start + lasts(state.push.steps) + 180;
  if (spot && (doing.base !== 'run' || flight)) {
    // Average the last moments, so he turns around instead of snapping.
    let u = 0,
      d = 0;
    for (const back of [0, 45, 90, 135, 180]) {
      const yaw = (back ? current(state, now - back).spot : spot)?.yaw;
      if (yaw === undefined) continue;
      u += sin(yaw);
      d += cos(yaw);
    }
    doing.spot = { ...spot, yaw: atan2(u, d) };
  }
  return doing;
}

/**
 * Whether nothing is bothering him, so he could go somewhere.
 * @param {OfficeState} state
 */
export function isFree(state, now) {
  return (
    !state.work &&
    !state.lounge &&
    !state.held &&
    !state.visit &&
    !state.reduceMotion &&
    (!state.push || now >= state.push.start + lasts(state.push.steps)) &&
    // Automatic rounds can wait until he has put both seeds away.
    !(/** @type {any} */ (idle(state, now)).gathering)
  );
}
/**
 * Start a shift at the desk from wherever he is.
 * @param {OfficeState} state
 */
export function startWork(state, now, atKeys = false) {
  const from = atKeys ? shift[0].to : (hammyAt(state, now).spot ?? seatAt);
  state.push = state.visit = state.lounge = undefined;
  state.work = { start: atKeys ? now - shift[0].ms : now, from };
}
/**
 * Hop over to the couch for a while.
 * @param {OfficeState} state
 */
export function startLounging(state, now) {
  const { spot } = hammyAt(state, now);
  state.push = undefined;
  state.lounge = { start: now, from: spot ?? seatAt };
}
/**
 * Whether his time away is over, including any time lost to visitors.
 * @param {OfficeState} state
 */
export const workDone = (state, now) =>
  Boolean(
    state.visit && awayClock(state, 'visit', now) >= state.visit.duration,
  ) ||
  Boolean(state.work && workClock(state, now) >= shiftLength) ||
  Boolean(state.lounge && awayClock(state, 'lounge', now) >= loungeLength);
