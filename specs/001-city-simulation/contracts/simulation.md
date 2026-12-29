# Contract: `@portfolio/city`

The model, without a page, a picture or a clock. It runs in Node and in the browser. Signatures show the shape, not the final code.

```ts
export function createCity(options: { seed: number }): City;
export function openCity(save: unknown): City | { problem: 'damaged' | 'older' };

interface City {
  /** Moves one month ahead and returns what happened. */
  next(): readonly Record[];
  /** Answers the open choice. Anything else changes nothing and returns false. */
  answer(choice: string, answer: string): boolean;
  /** A read-only picture of the present. */
  readonly now: CityView;
  /** The causes behind a number, largest first. They add up to it. */
  why(question: Question): Reasons;
  follow(household: string): void;
  chronicle(): readonly Chapter[];
  save(): Save;
}
```

## Rules

- **Pure.** No `Date`, `Math.random`, storage, network, timers or page. Lint rejects them.
- **Exact.** No `Math.sin`, `cos`, `tan`, `exp`, `log`, `pow` or `**`. Lint rejects them.
- **Read-only.** A view can’t change the city. Only `next`, `answer` and `follow` do, and `follow` never changes the city’s history.
- **Steps.** `next` runs in this order: weather, hazards, services, homes and jobs, rent, people, issues, choice, stories. Each reads what the earlier ones wrote.
- **Random numbers.** Each system has its own stream from the seed and its name.
- **Speed.** A month takes less than 1 ms on the CI machine, and a city of 100 years saves in less than 500 KB.

## Command line

`pnpm city --seed 7 --years 60` prints the year, stage, population, issues and records, and chapters at the end. `--runs 100` prints how far the populations spread. This is how the model is tuned and judged before it has a picture.

## What the picture gets

`CityView` holds the date, season, weather, stage, districts, lots, the sample for the street and the open choice. The page turns it into shapes. A shown day reads the month it stands for, and the picture eases from one month to the next.
