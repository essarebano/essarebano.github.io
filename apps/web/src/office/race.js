import { rules as current } from './rules.js';
import {
  arrive,
  behind,
  challenge,
  fixed,
  fleet,
  length,
  lineOf,
  nameOf,
  paints,
  reach,
  row,
  sine,
  throwTime,
  view,
} from './traffic.js';
export { bikes, rivals, sine } from './traffic.js';

// The racing game, apart from drawing and input. Distances run from 0 at the
// player's bumper. Traffic comes into view at the distance `view`.
//
// A race is plain data that moves in equal ticks. The same seed and the same
// steering angle and gear at every tick always give the same race, on any
// display and in any browser. To keep it so, use no clock, no Math.random and
// none of the functions that browsers may round differently, such as Math.sin.
export const ticksPerSecond = 120;
export const tick = 1 / ticksPerSecond;

const flight = 0.44; // Distance from takeoff to landing.
// Positive curvature bends right. The introductory straight gives the
// driver time to get a grip before the first turn.
export function bend(distance) {
  const d = Math.max(0, distance - 1.8);
  return sine(d * 1.55) * 0.8 + sine(d * 0.74) * 0.2;
}

/** How much closer Hammy gets to the moving traffic while he travels. */
function closing(race, travel, seconds) {
  const { speed: flow, least } = race.rules.traffic;
  return Math.max(travel * least, travel - (flow / 180) * seconds);
}

// Points never make the road harder, so that an award can change alone.
function difficulty({ rules, distance, arrivals }) {
  const { full, ...each } = rules.difficulty;
  return Math.min(
    1,
    (distance * each.distance + arrivals * each.arrival) / full,
  );
}
/** The speed that the automatic throttle aims for. Lower gears pull harder,
 * and a downshift slows the car progressively instead of snapping to a speed. */
export function cruise(race, gear = race.gear) {
  const { gears, rush, later } = race.rules;
  const more = Math.max(0, (race.arrivals - later.legs) * later.rush);
  const aim =
    gears[gear - 1] + rush * difficulty(race) + Math.min(later.most, more);
  const beyond = Math.max(0, race.arrivals - later.end) * later.faster;
  const top = later.top - later.spread * (6 - gear);
  return (Math.min(top, aim) + beyond) / 180;
}
/** The gear whose speed the car has reached, so that shifting up just before
 * an award earns nothing more. */
function reached(race) {
  let { gear } = race;
  while (gear > 1 && race.pace < cruise(race, gear) * 0.97) gear--;
  return gear;
}
/** What points are multiplied by now, apart from nitro. */
const geared = (race) => race.rules.gearPoints[reached(race) - 1];
/** What the next row of traffic depends on. */
const ahead = (race) => ({
  lap: lapOf(race),
  limit: limitOf(race),
  // Hammy may still shift up before he gets there.
  top: cruise(race, 6),
});
/** Where the road turns most to one side on a leg, from its start. It is never
 * near the line, so the sign and the stopover stay apart. */
function tightest(leg, side) {
  const turn = (z) => side * bend(leg * legLength + z);
  let at = 0.4;
  for (let z = at; z < legLength - 0.8; z += 0.1)
    if (turn(z) > turn(at)) at = z;
  return at;
}
/** The speed limit of a checkpoint that joins the road now. */
const limitOf = (race) => {
  const { gear, spare } = race.rules.checkpoint;
  return Math.ceil((cruise(race, gear) * 180 + spare) / 10) * 10;
};
/** Whether he drives slowly enough for a checkpoint, and for a sharp bend slowly
 * enough or in a drift that already throws sparks. A bend names a gear, so nitro makes no difference
 * there. */
const readyFor = (race, { what, limit, side }) =>
  what === 'bend'
    ? (race.drift === side && sparks(race) > 0) ||
      (race.gear <= race.rules.bends.gear &&
        race.pace <= cruise(race, race.rules.bends.gear) * 1.03)
    : speed(race) * 180 <= limit;
/** The next bend or checkpoint, from the moment that traffic comes into view. */
const nextLimit = (race) =>
  race.notices
    .filter(
      ({ what, z }) =>
        (what === 'bend' || what === 'checkpoint') && z > 0 && z < view,
    )
    .sort((a, b) => a.z - b.z)[0];
/** What it asks for. No other news hides it. */
export function demand(race) {
  const next = nextLimit(race);
  return (
    next && {
      text:
        next.what === 'bend'
          ? 'GEAR ' + race.rules.bends.gear
          : 'MAX ' + next.limit,
      met: readyFor(race, next),
    }
  );
}

export function shift(race, gear) {
  if (race.over || !Number.isInteger(gear)) return;
  const next = Math.max(1, Math.min(6, gear));
  // The exhaust pops with each gear up.
  if (next > race.gear) race.popped = race.seconds;
  race.gear = next;
}

/** Burns one charge of nitro. Another one adds to it.
 * @returns whether there was one */
export function ignite(race) {
  const { tank, boost } = race.rules;
  if (race.over || race.tank < tank.charge) return false;
  race.tank -= tank.charge;
  race.boost += boost.seconds;
  return true;
}
/** Whether the road bends enough for a drift right now. */
export const bendy = ({ distance, rules }) =>
  Math.abs(bend(distance)) > rules.drift.start;
/** Pulls the handbrake or lets go of it. */
export function brake(race, on) {
  if (!race.over) race.brake = on;
}
/** The color of the sparks: 0 for none yet, up to 3. */
export const sparks = ({ drift, heat, rules }) =>
  drift ? rules.drift.heat.filter((least) => heat >= least).length : 0;
const fill = (race, amount) =>
  (race.tank = Math.min(race.rules.tank.most, race.tank + amount));

export const height = (race) => 4 * race.air * (1 - race.air);

export const scoreOf = (race) => Math.floor(race.earned) + race.bonus;

// At the start, the car and camera are one lane farther right. The
// shoulder tapers after the automatic merge into the outer lane.
export function merge(race) {
  if (!race.launch) return 0;
  const t = Math.min(1, Math.max(0, (race.distance - 0.06) / 0.32));
  return 1 - t * t * (3 - 2 * t);
}

/** @param {{ seed?: number, launch?: boolean, rules?: typeof current }} [options] */
export const newRace = ({
  seed = 1,
  launch = false,
  rules = current,
} = {}) => ({
  rules,
  seed,
  chances: { traffic: seed | 0, rivals: ~seed },
  ticks: 0,
  seconds: 0,
  launch,
  // What the driver does. Change these only between ticks.
  angle: 0,
  gear: 1,
  brake: false,
  popped: -1,
  pace: 0,
  x: launch ? 1 : 0,
  velocity: 0,
  // How fast the car really moves aside, with the bend and the lane.
  glide: 0,
  // Which way the wheel turns and from which lane, then the lane it leads to
  // and the time left to get there.
  way: 0,
  from: 0,
  goal: null,
  settling: 0,
  // Which way Hammy drifts, how far the tail is out, the heat in the tires and
  // for how long the bend has been over.
  drift: 0,
  slide: 0,
  heat: 0,
  late: 0,
  // Nitro in the tank, the time left of what burns, and how long Hammy has
  // been in a slipstream.
  tank: rules.tank.start,
  boost: 0,
  tow: 0,
  bump: 0,
  air: 0,
  distance: 0,
  arrivals: 0,
  // Points for the distance and for everything else, and what they are
  // multiplied by now.
  earned: 0,
  bonus: 0,
  worth: 1,
  // Close passes in a row, and the time left to add another.
  streak: 0,
  streakLeft: 0,
  // How long Hammy still feels the last knock.
  shaken: 0,
  // The latest arrival, pass or knock, and when it was.
  news: null,
  fleet: [],
  items: [],
  rows: 0,
  // The row that brings a missing heart back.
  heartRow: 9,
  // Ordinary rows until the next rival or event, the cards it comes from, the
  // rows left in a jam and the lane that was open last.
  calm: rules.encounter.first,
  deck: [],
  jam: 0,
  gap: 0,
  // Where a jump from the last ramp ends.
  landing: null,
  // The first row is already on its way when the race starts.
  nextRow: 0.88 - view,
  spawned: 0,
  cars: [],
  // A rival that is about to come from behind, and one that will come back.
  coming: null,
  rematch: null,
  // What lies ahead, and how far away.
  notices: [],
  // Hearts left, how long nothing can hit Hammy, and when this leg began.
  lives: rules.lives.start,
  safe: 0,
  legSince: 0,
  over: false,
});

/** Nitro is no faster than the top speed, where it would close the last gap. */
export const speed = ({ pace, bump, boost, rules }) =>
  bump > 0
    ? pace * rules.pothole.speed
    : boost > 0
      ? Math.max(
          pace,
          Math.min(pace * rules.boost.speed, rules.later.top / 180),
        )
      : pace;
/** Whole degrees, so that a recording of the race stays small and exact. */
export function steer(race, degrees) {
  if (race.over || !Number.isFinite(degrees)) return;
  // Adding zero turns -0 into 0, as saving a race would.
  race.angle = Math.round(Math.max(-90, Math.min(90, degrees))) + 0;
}

export function route(race) {
  const leg = Math.floor(race.distance / legLength);
  // Compress each leg to 15 arcade kilometres. Bonuses never move the sign.
  const remaining = (leg + 1) * legLength - race.distance;
  const km = Math.min(150, Math.ceil((remaining * 150) / legLength)) / 10;
  return { km, next: legAt((leg + 1.5) * legLength).name };
}

const sight = 1.7; // How far ahead Hammy hears about what is coming.
/** Says what lies ahead.
 * @param {{ what?: string, side?: number, limit?: number }} notice */
export const noticed = ({ what, side, limit }) =>
  what === 'jam'
    ? 'Traffic jam! Find the gaps'
    : what === 'works'
      ? 'Road works! Keep ' + (side === 1 ? 'left' : 'right')
      : what === 'fiesta'
        ? 'Jeepney fiesta! Stay in the gap'
        : what === 'crossing'
          ? 'Carabao crossing! Go around'
          : what === 'bend'
            ? 'Sharp bend! Gear 3 or drift'
            : 'Checkpoint! Stay under ' + limit + ' km/h';
const verbs = { brake: 'brake', straddle: 'take', swipe: 'swipe' };
// The police are many, and a rival is one.
const does = (rival, verb) =>
  ' ' +
  verb +
  (rival === 'Police' ? '' : 's') +
  (verb === 'swipe' ? ' at ' : ' ');
/** Nothing else is news for a moment. */
const justHit = ({ news, seconds }) =>
  news?.type === 'hit' && seconds < news.at + 0.7;
const capital = (text) => text[0].toUpperCase() + text.slice(1);
/** What the line below the road says, if anything. Lane warnings come first. */
export function raceMessage(race) {
  const { news } = race;
  // A lost heart comes before anything else, for a moment.
  if (justHit(race))
    return race.lives > 1
      ? 'Ouch! ' + race.lives + ' hearts left'
      : 'Ouch! Last heart';
  const blocker = race.cars.find(
    (car) => car.rival && (car.z > -length || car.chasing) && car.patience > 0,
  );
  const name = blocker && capital(nameOf(blocker.rival));
  const line = blocker && ' · ' + lineOf(blocker.rival);
  if (blocker && blocker.target !== null)
    return (
      name +
      does(
        blocker.rival,
        (!blocker.plan.length && verbs[blocker.end]) || 'block',
      ) +
      (Number.isInteger(blocker.target)
        ? ['left', 'center', 'right'][blocker.target + 1]
        : 'two lanes') +
      '!' +
      line
    );
  if (blocker?.chasing && blocker.z < 0 && !demand(race))
    return blocker.end
      ? name +
          (blocker.rival === 'Police' ? ' are' : ' is') +
          ' right behind you!' +
          line
      : race.cars.some(({ rival }) => rival === 'VIP')
        ? 'Wang-wang! Let the VIP through'
        : 'Police chase! Let them through';
  // Long ones are said once. The others tell him what to do until the end.
  const [notice] = race.notices
    .filter(
      ({ z, what, heard }) =>
        z < sight && !((what === 'jam' || what === 'fiesta') && heard > 2.5),
    )
    // The next one first, and then whatever he is in the middle of.
    .sort((a, b) => Number(a.z <= 0) - Number(b.z <= 0) || a.z - b.z);
  if (notice?.z > 0) return noticed(notice);
  const shown = news?.type === 'arrival' ? 1.15 : 0.7;
  if (news && race.seconds < news.at + shown) {
    const { type, leg, points, streak, drop, tier } = news;
    const rival = news.rival && nameOf(news.rival);
    if (type === 'litter')
      return (rival ? rival + '’s ' + drop : 'A ' + drop) + '! Slowing down';
    if (type === 'bolt')
      return points
        ? 'Tank full! +' + points
        : 'Nitro! ' +
            Math.floor(race.tank / race.rules.tank.charge) +
            ' ready to fire';
    if (type === 'heart') return 'A heart! ' + race.lives + ' now';
    if (type === 'cleared') return 'Checkpoint cleared! +' + points;
    if (type === 'bend') return 'Clean bend! +' + points;
    if (type === 'drift')
      return (
        ['Drift', 'Great drift', 'Perfect drift'][tier - 1] + '! +' + points
      );
    if (type === 'slip') return 'Let go before the bend ends!';
    if (type === 'wide') return 'Too fast for the bend!';
    if (type === 'speeding') return 'Too fast! Here come the police';
    if (type === 'scrape') return 'Scraped! Steady now';
    if (type === 'close')
      return (
        (news.jumped ? 'Flew over! +' : 'Close one! +') +
        points +
        (streak > 1 ? ' · ' + streak + ' in a row' : '')
      );
    if (type === 'overtake') return capital(rival) + ' overtakes you!';
    if (type === 'hold') return 'Kept ' + rival + ' behind! +' + points;
    return type === 'pass'
      ? (news.dust ? 'Nitro past ' : 'Passed ') + rival + '! +' + points
      : placeOf(leg) +
          ' +' +
          points +
          (leg % legs.length
            ? ' · Level ' + (leg + 1)
            : ' · Lap ' + (lapOf(race) + 1));
  }
  if (notice) return noticed(notice);
  if (race.bump) return 'Pothole! Slowing down';
  if (race.air) return 'Jump!';
  if (blocker) return name + line;
  if (race.boost)
    return 'Nitro! Points ×' + race.rules.boost.worth + ' while it burns';
  return race.launch && race.seconds < 1 ? 'Go!' : '';
}

// Angle commands lateral speed. Small angles do little, for fine corrections,
// and a slow car crosses the road slowly. Integrating the first-order response
// exactly preserves momentum through a reversal.
const response = 0.065;
const settled = 0.120327085090011; // 1 - exp(-tick / response)
function turn(race, travel) {
  const input = Math.max(0, Math.abs(race.angle) - 5) / 85;
  // Blend steering in as the car leaves the lay-by. The wheel can turn
  // at rest without sliding a stationary car across the road.
  const pace = speed(race);
  const { pull: turned, heavy } = race.rules.drift;
  const out = Math.abs(race.slide);
  const most = 7.6 * Math.min(1, 0.5 + 0.55 * pace) * (1 - heavy * out);
  const target =
    Math.sign(race.angle) *
    most *
    input *
    (0.55 + 0.45 * input) *
    (1 - merge(race));
  const { lane } = race.rules;
  const way = input ? Math.sign(race.angle) : 0;
  if (way && way !== race.way)
    Object.assign(race, { way, from: Math.round(race.x) + 0, goal: null });
  else if (!way && race.way) {
    // Hammy has let go. Where he would roll to says which lane he meant.
    const moved = (race.x + race.velocity * response - race.from) * race.way;
    if (moved > lane.least) {
      const lanes = moved < lane.far ? 1 : 2;
      race.goal = Math.max(-1, Math.min(1, race.from + race.way * lanes)) + 0;
      race.settling = lane.seconds;
    }
    race.way = 0;
  }
  race.settling = Math.max(0, race.settling - tick);
  if (!race.settling) race.goal = null;
  const change = (target - race.velocity) * settled;
  // A bend pushes outward with the square of the speed.
  const curve = bend(race.distance);
  const push =
    curve *
    travel *
    Math.min(1, pace) *
    (race.slide * curve > 0 ? 1 - turned * out : 1);
  // Strongest a quarter of a lane off, and nothing on the line between two.
  const off = Math.round(race.x) - race.x;
  const pull = race.goal === null ? 0 : (race.goal - race.x) * lane.pull;
  const settle = input
    ? 0
    : race.goal !== null
      ? Math.max(-lane.most, Math.min(lane.most, pull)) * (most / 7.6)
      : 8 *
        off *
        (1 - 2 * Math.abs(off)) *
        race.rules.assist *
        (1 - out) *
        Math.min(1, pace);
  const before = race.x;
  race.x += (target + settle) * tick - change * response - push;
  race.velocity += change;
  if (Math.abs(race.x) >= 1) {
    race.x = Math.sign(race.x);
    if (race.velocity * race.x > 0) race.velocity = 0;
  }
  race.glide = (race.x - before) / tick;
}

/** Starts, heats up and ends a drift.
 * @param {(points: number) => number} award
 * @returns {RaceEvent | undefined} */
function slide(race, travel, award) {
  const { drift: limits, points, tank } = race.rules;
  const curve = bend(race.distance);
  const tier = sparks(race);
  /** @type {RaceEvent | undefined} */
  let event;
  if (!race.drift) {
    const ready =
      race.brake &&
      !race.air &&
      !race.bump &&
      race.pace > limits.least &&
      !merge(race);
    if (ready && bendy(race)) {
      race.drift = Math.sign(curve);
      event = { type: 'slide' };
    }
  } else if (!race.brake) {
    drop(race);
    // The car catches itself in the nearest lane.
    if (!race.way) {
      race.goal = Math.round(race.x) + 0;
      race.settling = race.rules.lane.seconds;
    }
    if (tier) {
      fill(race, tank.drift[tier - 1]);
      // It keeps close passes going, and is none itself.
      if (race.streak) race.streakLeft = race.rules.streak.seconds;
      event = { type: 'drift', tier, points: award(points.drift[tier - 1]) };
    }
  } else if (curve * race.drift > limits.end) {
    if (!race.air) race.heat += Math.abs(curve) * travel;
  } else if ((race.late += tick) > limits.grace) {
    drop(race);
    race.pace *= limits.slip;
    event = { type: 'slip' };
  }
  race.slide += (race.drift - race.slide) * 0.04;
  if (!race.drift && Math.abs(race.slide) < 0.001) race.slide = 0;
  return event;
}
/** Ends a drift without a reward. */
const drop = (race) => Object.assign(race, { drift: 0, heat: 0, late: 0 });

/**
 * What just happened, for sounds, messages and points. `car` is its number.
 * @typedef {object} RaceEvent
 * @property {'bolt' | 'ramp' | 'pothole' | 'block' | 'pass' | 'close' | 'scrape' | 'overtake' | 'hold' | 'throw' | 'horn' | 'siren' | 'notice' | 'cleared' | 'speeding' | 'bend' | 'wide' | 'slide' | 'drift' | 'slip' | 'litter' | 'arrival' | 'coin' | 'heart' | 'hit' | 'crash'} type
 * @property {number} [car]
 * @property {string} [rival]
 * @property {number} [leg]
 * @property {number} [points]
 * @property {number} [streak]
 * @property {boolean} [jumped] over the car, and not past it
 * @property {boolean} [dust] whether nitro left this rival behind
 * @property {number} [tier] the color of the sparks when a drift ended
 * @property {string} [drop]
 * @property {string} [what] what a notice is about
 * @property {number} [side] where the road works are, or the way of a bend
 * @property {number} [limit] the speed limit at a checkpoint
 */

/**
 * Moves the race forward by one tick, in place.
 * @returns {RaceEvent[]}
 */
export function advance(race) {
  /** @type {RaceEvent[]} */
  const events = [];
  if (race.over) return events;
  const { rules } = race;
  const award = (points) => {
    const won = Math.round(points * race.worth);
    race.bonus += won;
    return won;
  };
  const level = difficulty(race);
  const pull =
    race.launch && race.seconds < 1.25 ? 0.16 : (80 - 8 * race.gear) / 180;
  // Nobody gets through a traffic jam at full speed, not even with nitro.
  const jammed = race.notices.some(({ what, z }) => what === 'jam' && z < 0.6);
  const most = rules.jam.speed / 180 / (race.boost ? rules.boost.speed : 1);
  const aim = Math.min(cruise(race), jammed ? most : 2);
  race.pace += Math.max(-0.48 * tick, Math.min(pull * tick, aim - race.pace));
  const travel = speed(race) * tick;
  race.seconds = ++race.ticks / ticksPerSecond;
  race.distance += travel;
  race.worth = geared(race) * (race.boost ? rules.boost.worth : 1);
  race.earned += travel * rules.points.distance * race.worth;
  race.boost = Math.max(0, race.boost - tick);
  const gain = closing(race, travel, tick);
  race.air = Math.max(0, race.air - gain / flight);
  race.bump = Math.max(0, race.bump - tick);
  race.shaken = Math.max(0, race.shaken - tick);
  race.safe = Math.max(0, race.safe - tick);
  race.streakLeft = Math.max(0, race.streakLeft - tick);
  if (!race.streakLeft) race.streak = 0;
  const slid = slide(race, travel, award);
  if (slid) events.push(slid);
  turn(race, travel);
  for (const item of race.items) {
    // What lies on the road stays there. It flies along with its rival first.
    item.z -= lies(item) ? travel : gain;
    if (item.flying) item.flying = Math.max(0, item.flying - tick / throwTime);
    // What he drives when he sees the sign is what the sign pays.
    if (item.gate && item.z < view)
      item.most = Math.max(item.most ?? 1, geared(race));
    if (item.z > 0) continue;
    if (item.gate) {
      const { bend, limit, most } = item;
      const slow = readyFor(race, {
        what: bend && 'bend',
        limit,
        side: bend,
      });
      const pay = bend ? rules.points.bend : rules.points.checkpoint;
      const points = slow ? Math.round(pay * most) : 0;
      race.bonus += points;
      if (bend) events.push({ type: slow ? 'bend' : 'wide', points });
      else {
        if (!slow) race.rematch = { rival: 'Police' };
        events.push({ type: slow ? 'cleared' : 'speeding', points });
      }
      continue;
    }
    const width = item.drop === 'cone' ? 0.3 : 0.48;
    if (race.air || Math.abs(item.lane - race.x) >= width) continue;
    if (item.drop) {
      drop(race);
      race.boost = race.streak = 0;
      race.bump = Math.max(race.bump, rules.litter.seconds);
      events.push({ type: 'litter', drop: item.drop, rival: item.rival });
    } else if (item.coin) {
      events.push({ type: 'coin', points: award(rules.points.coin) });
    } else if (item.heart) {
      race.lives = Math.min(rules.lives.start, race.lives + 1);
      events.push({ type: 'heart' });
    } else {
      const full = !item.ramp && race.tank === rules.tank.most;
      if (item.ramp) race.air = 1;
      else fill(race, rules.tank.charge);
      events.push({
        type: item.ramp ? 'ramp' : 'bolt',
        ...(full && { points: award(rules.points.full) }),
      });
    }
  }
  race.items = race.items.filter((item) => item.z > 0);
  for (const car of race.cars) {
    const before = car.z;
    if (car.rival) challenge(car, race, gain, level, events);
    else car.z -= lies(car) ? travel : gain;
    const { id, kind, rival } = car;
    if (kind === 'pothole') {
      if (before > 0 && car.z <= 0 && !race.air && touches(race, car)) {
        drop(race);
        race.boost = 0;
        race.bump = rules.pothole.seconds;
        race.streak = 0;
        events.push({ type: 'pothole', car: id });
      }
    }
    if (fixed.has(kind)) continue;
    // A late dodge, or a finger of room, makes a close pass.
    const room = Math.abs(car.lane - race.x) - reach(kind);
    if (!race.safe && !car.scraped && Math.abs(car.z) < 0.27)
      if (race.air || car.z > length ? room < 0 : room < 0.2) {
        car.close = true;
        car.jumped = race.air > 0;
      }
    if (before < -length || car.z >= -length) continue;
    events.push({
      type: 'pass',
      car: id,
      rival,
      points:
        rival && award(rules.points.rival + (car.dust ? rules.points.dust : 0)),
      ...(car.dust && { dust: true }),
    });
    if (car.returns) race.rematch = { rival, end: car.end };
    if (!car.close || car.scraped) continue;
    const streak = (race.streak = Math.min(rules.streak.most, race.streak + 1));
    race.streakLeft = rules.streak.seconds;
    const { jumped } = car;
    fill(race, jumped ? rules.tank.jump : rules.tank.close);
    const { close, jump, flyover } = rules.points;
    const points = award(
      close * streak + (jumped ? (rival ? flyover : jump) : 0),
    );
    events.push({ type: 'close', car: id, points, streak, jumped });
  }
  // Keep overtaken cars until they leave the rearview mirror.
  race.cars = race.cars.filter(({ z, chasing }) =>
    chasing ? z > behind - 0.5 && z < view : z > -1.25,
  );
  // Close behind a car the air is calm, and the tank fills up.
  const towed =
    !race.air &&
    race.cars.some(
      ({ kind, lane, z }) =>
        !fixed.has(kind) &&
        z > 0.2 &&
        z < 0.9 &&
        Math.abs(lane - race.x) < 0.35,
    );
  race.tow = towed ? race.tow + tick : 0;
  if (towed) fill(race, rules.tank.tow * gain);
  arrive(race, gain, events);
  for (const notice of race.notices) {
    const { what, side, limit } = notice;
    notice.z -= what === 'jam' || what === 'fiesta' ? gain : travel;
    if (notice.z > sight) continue;
    // The first events of a race are this close from the start.
    if (!notice.heard) events.push({ type: 'notice', what, side, limit });
    notice.heard = (notice.heard ?? 0) + tick;
  }
  race.notices = race.notices.filter(({ z, long }) => z > -long);
  race.nextRow -= gain;
  while (race.nextRow <= 0) race.cars.push(...row(race, level, ahead(race)));
  const hit = height(race) < 0.45 && race.cars.find((car) => knock(race, car));
  if (hit && --race.lives) {
    race.safe = rules.lives.safe;
    drop(race);
    race.pace *= rules.lives.speed;
    race.boost = race.streak = 0;
    events.push({ type: 'hit', car: hit.id, rival: hit.rival });
  } else if (hit) {
    race.over = true;
    drop(race);
    events.push({ type: 'crash', car: hit.id, rival: hit.rival });
  } else if (Math.floor(race.distance / legLength) > race.arrivals) {
    const { seconds, points: each, most } = rules.haste;
    const early = seconds - (race.seconds - race.legSince);
    race.legSince = race.seconds;
    const points = award(
      rules.points.arrival + Math.max(0, Math.min(most, early * each)),
    );
    events.push({ type: 'arrival', leg: ++race.arrivals, points });
    if (race.arrivals % rules.bends.every) {
      // On the next leg, so the sign is up in time. First one way, then the
      // other.
      const leg = race.arrivals + 1;
      const side = race.arrivals % (2 * rules.bends.every) === 1 ? 1 : -1;
      const z = tightest(leg, side) + leg * legLength - race.distance;
      race.items.push({ gate: true, bend: side, lane: 0, z });
      race.notices.push({ what: 'bend', z, long: 0, side });
    }
  }
  for (const event of events)
    if (
      !justHit(race) &&
      (reported.has(event.type) || (event.type === 'pass' && event.rival))
    )
      race.news = { ...event, at: race.seconds };
  return events;

  /** Whether this car ends the run. Clipping its corner or its side pushes
   * Hammy off and slows him down instead, once. */
  function knock(race, car) {
    if (car.kind === 'pothole' || Math.abs(car.z) >= length) return false;
    if (race.safe || !touches(race, car)) return false;
    const { scrape } = rules;
    const room = reach(car.kind);
    const aside = race.x - car.lane;
    if (!car.scraped) {
      if (race.shaken || room - Math.abs(aside) > scrape.overlap) return true;
      car.scraped = true;
      race.shaken = scrape.seconds;
      drop(race);
      race.pace *= scrape.speed;
      race.boost = race.streak = 0;
      race.goal = null;
      events.push({ type: 'scrape', car: car.id });
    }
    const way = aside < 0 ? -1 : 1;
    race.x = Math.max(-1, Math.min(1, car.lane + way * room));
    race.velocity = way * Math.max(1.5, way * race.velocity);
    return false;
  }
}
const reported = new Set([
  'bolt',
  'arrival',
  'close',
  'scrape',
  'litter',
  'overtake',
  'hold',
  'cleared',
  'speeding',
  'bend',
  'wide',
  'drift',
  'slip',
  'hit',
  'heart',
]);
/** Whether something stays where it is. Litter does once it has landed. */
const lies = ({ kind, gate, drop, flying }) =>
  fixed.has(kind) || gate || (drop && !flying);
const touches = (race, car) => Math.abs(car.lane - race.x) < reach(car.kind);

/**
 * Turns the uneven time between pictures into whole ticks. A slow device slows
 * the race down instead of making it jump ahead.
 */
export function createClock() {
  let owed = 0;
  return {
    /** How many ticks are due after this many seconds. */
    due(elapsed) {
      owed += Math.min(0.05, elapsed);
      const ticks = Math.floor(owed / tick + 1e-6);
      owed = Math.max(0, owed - ticks * tick);
      return ticks;
    },
    /** The time since the last tick. */
    rest: () => owed,
  };
}
/** The race a moment after its last tick. Displays that are not in step with
 * the ticks draw this, so that the road still moves evenly. */
export function glimpse(race, seconds) {
  if (race.over || seconds < 1e-6) return race;
  const travel = speed(race) * seconds;
  const gain = closing(race, travel, seconds);
  const nearer = (thing) => ({
    ...thing,
    z:
      thing.z -
      (thing.step !== undefined
        ? (thing.step * seconds) / tick
        : lies(thing)
          ? travel
          : gain),
  });
  return {
    ...race,
    seconds: race.seconds + seconds,
    distance: race.distance + travel,
    x: Math.max(-1, Math.min(1, race.x + race.glide * seconds)),
    cars: race.cars.map(nearer),
    items: race.items.map(nearer),
  };
}

/** What the TV shows while nobody plays. The middle lane stays clear. */
export function demoRace(t) {
  const cars = [0, 1, 2, 3, 4].map((i) => {
    const run = (t * 0.4) / 3.6 + i / 5;
    const count = Math.floor(run) * 5 + i;
    return {
      lane: count % 2 ? 1 : -1,
      z: view - (run % 1) * 3.6,
      paint: count % paints,
      kind: fleet[count % fleet.length],
    };
  });
  return { ...newRace(), demo: true, seconds: t, distance: t * 0.55, cars };
}

// Twelve roadside lots per leg. The view ahead and the mirror sample the
// same route, independently of speed and traffic generation.
export const lotLength = 0.34;
export const legLength = 12 * lotLength;
// The route, in order. Drawing looks each place up by its id.
const legs = [
  { id: 'city', name: 'City' },
  { id: 'farm', name: 'Rice fields' },
  { id: 'town', name: 'Town' },
  { id: 'beach', name: 'Beach' },
  { id: 'mountain', name: 'Highlands' },
];
/** The name of a place on the route, from its number. */
export const placeOf = (leg) => legs[leg % legs.length].name;
/** How many times Hammy has been through all the places. */
export const lapOf = ({ arrivals }) => Math.floor(arrivals / legs.length);
export const legCount = legs.length;
const legAt = (distance) =>
  legs[Math.floor(Math.max(0, distance) / legLength) % legs.length];
export const district = (distance) => legAt(distance).id;
/** For the sign where a leg begins. */
export const placeName = (distance) => legAt(distance).name.toUpperCase();

export function daylight(period, seconds) {
  const start = { morning: 0, day: 1, sunset: 2, night: 3 }[period] ?? 1;
  const phase = (start + seconds / 30) % 4;
  // Hold each palette for 20 seconds and blend during the final ten.
  const from = Math.floor(phase);
  const mix = Math.max(0, (phase - from) * 3 - 2);
  return { from, to: (from + 1) % 4, mix };
}
