import { chance } from './list.ts';
import { hourAt, parts } from './palette.ts';

/** How long each of the five parts of the day lasts. A day is five minutes. */
export const partSeconds = 60;

export type Event =
  'ordinary' | 'concert' | 'marathon' | 'roadwork' | 'fiesta' | 'carfree';
export type Encounter = 'dog' | 'balloon' | 'selfie' | 'breakdown';

export interface Plan {
  event: Event;
  /** Days since the event began. Roadworks go on for several. */
  stage: number;
  /** Yesterday's event. A marathon is still running at sunrise. */
  before: Event;
  /** The pavement shows a new slab after the first repair. */
  patched: boolean;
  rain?: { from: number; to: number };
  /** Small surprises, by the hour they begin */
  encounters: { kind: Encounter; at: number }[];
}

export interface Moment {
  day: number;
  /** From 0 at sunrise to 5 at the next sunrise */
  progress: number;
  /** From 5 to 29, so an evening runs past 24 without starting over */
  hour: number;
  /** The same hour on a 24-hour clock */
  clock: number;
  plan: Plan;
}

const length: Record<Event, number> = {
  ordinary: 1,
  concert: 1,
  marathon: 1,
  fiesta: 1,
  // Ayala Avenue is for people on Sunday morning.
  carfree: 1,
  // It breaks on the first day. Crews dig on the second and let it cure on the
  // third. The lane opens again at 5:00 the morning after.
  roadwork: 3,
};
const showers = [
  { from: 7.4, to: 10.5 },
  { from: 13, to: 16 },
  { from: 16.9, to: 19.6 },
];
const slots = [
  [7.6, 10.5],
  [12.6, 15],
  [16.8, 17.8],
  [19.5, 22.5],
];

export const quiet: Plan = {
  event: 'ordinary',
  stage: 0,
  before: 'ordinary',
  patched: false,
  encounters: [],
};

/**
 * Plans one visit. Big events come about every other day and never twice in a
 * row. The same seed always gives the same days.
 */
export function createCalendar(seed: number) {
  const plans: Plan[] = [quiet];
  let roll = seed;
  const next = () => chance(++roll * 1.37);
  let bag: Event[] = [];
  let latest: Event = 'ordinary';

  function draw(): Event {
    if (!bag.length) {
      bag = ['concert', 'marathon', 'roadwork', 'fiesta', 'carfree'];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      if (bag.at(-1) === latest) bag.reverse();
    }
    latest = bag.pop()!;
    return latest;
  }

  function surprises(event: Event, rain: Plan['rain']) {
    const kinds: Encounter[] = ['dog', 'balloon', 'selfie'];
    // A stalled jeepney needs every lane open.
    if (event === 'ordinary') kinds.push('breakdown');
    return slots.flatMap(([from, to], slot) => {
      const at = from + (to - from) * next();
      const pick = Math.floor(next() * kinds.length);
      const wet = rain && at > rain.from - 0.5 && at < rain.to + 1;
      const crowded = event !== 'ordinary' && slot > 1;
      if (wet || crowded || next() < 0.15) return [];
      const [kind] = kinds.splice(pick, 1);
      return kind ? [{ kind, at }] : [];
    });
  }

  return (day: number): Plan => {
    if (day <= 0) return quiet;
    while (plans.length <= day) {
      const before = plans.at(-1)!;
      const event =
        before.event !== 'ordinary' || next() < 0.35 ? 'ordinary' : draw();
      for (let stage = 0; stage < length[event]; stage++) {
        const yesterday = plans.at(-1)!;
        const dry = event !== 'ordinary' && event !== 'roadwork';
        // Repairs begin with a dry day, and a race ends the next morning.
        const wet =
          !dry && !(event === 'roadwork' && stage === 0) && next() < 0.35;
        const shower = wet ? showers[Math.floor(next() * 3)] : undefined;
        const rain =
          yesterday.event === 'marathon' && shower === showers[0]
            ? undefined
            : shower;
        plans.push({
          event,
          stage,
          before: yesterday.event,
          patched:
            yesterday.patched ||
            (yesterday.event === 'roadwork' && event !== 'roadwork'),
          rain,
          encounters: surprises(event, rain),
        });
      }
    }
    return plans[day];
  };
}
export type Calendar = ReturnType<typeof createCalendar>;

/** Total progress counts parts from the first sunrise and keeps growing. */
export function momentAt(calendar: Calendar, total: number): Moment {
  const day = Math.floor(total / parts.length);
  const progress = total - day * parts.length;
  const clock = hourAt(progress);
  return {
    day,
    progress,
    hour: clock < 5 ? clock + 24 : clock,
    clock,
    plan: calendar(day),
  };
}

/** The place of an hour from 5 to 29 within the five parts */
export function progressAt(hour: number) {
  const part = parts.findIndex(({ to }) => hour < to);
  if (part < 0) return parts.length;
  const { from, to } = parts[part];
  return part + (hour - from) / (to - from);
}

/** Seconds on screen since an hour of the same day. Negative before it. */
export const since = ({ progress }: Moment, hour: number) =>
  (progress - progressAt(hour)) * partSeconds;

export const clamp = (value: number) => Math.min(1, Math.max(0, value));
/** Rises from 0 to 1 between two hours. */
export const ramp = (hour: number, from: number, to: number) =>
  clamp((hour - from) / (to - from));

/** Hours from the day of the race, up to 53 on the morning after. */
export function raceHour({ plan, hour }: Moment) {
  if (plan.event === 'marathon') return hour;
  if (plan.before === 'marathon' && hour < 8) return hour + 24;
}

/** 0 in dry weather and 1 in a downpour */
export function rainfall(moment: Moment) {
  const { rain } = moment.plan;
  if (!rain) return 0;
  return clamp(
    Math.min(since(moment, rain.from) / 5, -since(moment, rain.to) / 5),
  );
}
/** How hard the sun beats down around noon, from 0 to 1 */
export function heat(moment: Moment) {
  const { hour } = moment;
  return (
    clamp(Math.min(hour - 10.2, 15.6 - hour)) *
    (1 - clamp(rainfall(moment) * 3))
  );
}
/** Water gathers on the avenue while it rains and drains slowly after. */
export function flood(moment: Moment) {
  const { rain } = moment.plan;
  if (!rain) return 0;
  return clamp(
    Math.min(
      (since(moment, rain.from) - 9) / 14,
      1 - since(moment, rain.to) / 16,
    ),
  );
}

/** The part of the near lane that the road crew closes, along X */
export const repair = { from: 252, to: 348, hole: 300 };
/** Traffic lanes on Ayala Avenue, from the far curb to the near one */
export const farLanes = [0, 1];
export const nearLanes = [2, 3];

/** Cars stay off Ayala Avenue until 10:00 on Sunday. They leave at 5:00. */
export const isCarFree = ({ plan, hour }: Moment) =>
  plan.event === 'carfree' && hour >= 5 && hour < 10;

/** The parade needs this long to pass from one side to the other. */
export const paradeSeconds = 82;

/** What today's plan means for everyone on the street */
export function rulesFor(moment: Moment) {
  const { plan, hour } = moment;
  const race = raceHour(moment);
  const wet = rainfall(moment);
  const parade = since(moment, 15);
  const closed =
    (race !== undefined && race > 19.6 && race < 31.2) ||
    (plan.event === 'fiesta' && hour > 12.4 && parade < paradeSeconds);
  const digging = plan.event === 'roadwork' && (plan.stage > 0 || hour >= 22);
  const race0 = race ?? 0;
  const carfree = isCarFree(moment);
  const lawn = plan.event === 'concert' || plan.event === 'fiesta';
  return {
    closed: carfree ? [...farLanes, ...nearLanes] : closed ? nearLanes : [],
    carfree,
    /** Nobody can cross a race or a parade on foot. */
    barred:
      (race0 > 21.6 && race0 < 31.2) ||
      (plan.event === 'fiesta' && parade > 0 && parade < paradeSeconds),
    /** Drivers in lane 3 have to merge before this stretch. */
    block: digging ? repair : undefined,
    pace: 1 - flood(moment) * 0.55 - wet * 0.15,
    joggers: 1 - clamp(wet * 1.5),
    picnics: plan.event === 'concert' ? 0 : 1 - clamp(wet * 2),
    crowd: lawn ? 1.3 : 1 - wet * 0.35,
    /** Runners on the avenue: a thick start, then a long tail until sunrise */
    runners:
      race === undefined || race < 24
        ? 0
        : race < 26
          ? 1
          : // The last ones need time to finish before cars return.
            race < 29.7
            ? 1 - (race - 26) * 0.24
            : 0,
  };
}
export type Rules = ReturnType<typeof rulesFor>;

/** Pasko starts with the first “ber” month and lasts past Three Kings. */
export const isChristmas = (date: Date) =>
  date.getMonth() >= 8 || (date.getMonth() === 0 && date.getDate() <= 10);
