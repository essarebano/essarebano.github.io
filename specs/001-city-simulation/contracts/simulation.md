# Contract: `@portfolio/city`

The model, without a page, a picture or a clock. It runs in Node and in the browser. Signatures show the shape, not the final code.

```ts
export function createCity(options: { seed: number }): City;
export function openCity(save: unknown): City | { problem: 'damaged' | 'older' };

interface City {
  /** Moves half an hour ahead and returns what is new. */
  next(): readonly Record[];
  /** Holds a setting at a step, from the next half hour on. */
  set(setting: SettingName, step: string): boolean;
  /** Returns every setting to the city. */
  release(): void;
  /**
   * Starts an event in a place where it can happen. With a warning, it builds
   * up for a day first. Kinds that nobody can foresee ignore the warning.
   */
  start(
    kind: EventKind,
    options?: { near?: DistrictId; warned?: boolean },
  ): EventId | undefined;
  /** A read-only view of the present. */
  readonly now: CityView;
  /** What people do about an event, by district and group. */
  reactions(event: EventId): readonly Reaction[];
  /** The causes behind a number, largest first. They add up to it. */
  why(question: Question): Reasons;
  follow(household: string): void;
  chronicle(): readonly Chapter[];
  /** Returns to the day before the apocalypse. */
  goBack(): boolean;
  save(): Save;
}
```

Milestone 0 builds `createCity`, `next`, `set`, `release`, `start`, `now`, `reactions` and `why`. The others wait for the milestone that uses them.

## Rules

- **Pure.** No `Date`, `Math.random`, storage, network, timers or page. Lint rejects them.
- **Exact.** No `Math.sin`, `cos`, `tan`, `exp`, `log`, `pow` or `**`. Lint rejects them.
- **Read-only.** A view can’t change the city. Only `next`, `set`, `release`, `start` and `goBack` do. An unknown name or step changes nothing and returns false.
- **Steps.** `next` runs in this order: settings, weather, water and air, traffic, events, outbreaks, reactions, damage, records. After the last step of a shown day: people, rent and buildings, problems, stories.
- **Random numbers.** Each system has its own stream from the seed and its name, so a new kind of event does not change the weather.
- **Speed.** A step takes less than 0.5 ms on the CI machine. A save after 100 years stays under 500 KB.

## Command line

| Command | Prints |
| --- | --- |
| `pnpm city --seed 7 --days 3` | Every event as it unfolds, with what people do |
| `pnpm city --seed 7 --years 60` | The year, population, problems and large events |
| `pnpm city --runs 100 --years 60` | How far the populations spread |
| `--set weather=storm`, `--start rally@avenue`, `--warned` | Used with any of them, from the first step |

This is how the model is tuned and judged before it has a picture.

## What the picture gets

`CityView` holds the date and hour, conditions, districts, buildings, events with their stages, reaction shares and problems. The app turns it into shapes and people. It eases from one half hour to the next, so nothing jumps.
