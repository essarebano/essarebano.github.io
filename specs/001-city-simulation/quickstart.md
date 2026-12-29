# Quickstart: check that the city works

How to prove each part once it is built. Nothing here exists yet. Set up the repository with the [workflow](../../docs/WORKFLOW.md#set-up) first.

## Milestone 0: the city in text

```sh
pnpm city --seed 7 --years 60
pnpm city --runs 100 --years 60
node --test tests/city/*.test.mjs
```

- The first prints a readable history. Someone who did not write the code can say why the population changed.
- The second meets SC-002: at least 30 of 100 cities grow by a quarter and later lose a tenth of their peak, and no more than 5 nearly empty.
- The tests check the [rules that always hold](data-model.md#checks-that-always-hold), and compare a fixed history in Chromium, Firefox and WebKit.

## Milestone 1: the city in the picture

```sh
node --test tests/desktop/*.test.mjs
pnpm test tests/e2e/wallpaper.spec.ts tests/e2e/city.spec.ts tests/e2e/budget.spec.ts
pnpm start
```

1. The wallpaper tests pass without changed expectations.
2. Open `/city/`. The city moves, and the date and population are visible.
3. Press 3 and wait ten years. At least one tower rose, and one building looks worn or empty.
4. Press Space. Everything stops. Look around with the arrow keys.
5. Turn on reduced motion and reload. A still picture shows, and every number is there.
6. Turn off WebGL. The 2D view shows the same city at the same date.

## Milestone 2: weather, catastrophes and reasons

1. Open city A, whose drains are kept, and city B, whose drains are not. Both are test cities with the same storm.
2. B loses at least twice as many homes, and its low streets stay under water longer.
3. Select the population after the storm. The causes add up to the change.
4. Ten months later, damaged lots are still visible.

## Milestone 3: issues and choices

1. Open the test city with the housing choice.
2. Take each answer in turn, then wait instead. Compare all four after ten years with `pnpm city --compare`.
3. All four differ, and no answer wins on every measure.
4. Finish one choice with only a keyboard, and once with a screen reader.

## Milestone 4: stories

1. Follow a household for 20 years at Years.
2. Its story mentions what happened to the city, in the right order.
3. Read the chronicles of three cities side by side. They tell different histories.
4. `node --test tests/city/stories.test.mjs` counts repeats over 500 cities.

## Milestone 5: come back and share

1. Reload. The date, population and chronicle are the same.
2. Open the link in another browser. The first year is the same.
3. Damage the save in the browser’s storage and reload. The page says so and offers a new city.

## By hand, on real devices

Use the owner’s laptop, tablet and phone. Record the device, browser and result. Watch five people for ten minutes each (SC-006), and write down where they got lost.
