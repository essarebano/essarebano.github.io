# Quickstart: check that the city works

How to prove each part once it is built. Nothing here exists yet. Set up the repository with the [workflow](../../docs/WORKFLOW.md#set-up) first.

## Milestone 0: the city in text

```sh
pnpm city --seed 7 --days 3
pnpm city --seed 7 --days 1 --set weather=storm --set water=deep
pnpm city --seed 7 --days 1 --start rally@avenue
pnpm city --runs 100 --years 60
node --test tests/city/*.test.mjs
```

- The first reads like a diary. Each event says where, why and what people do, and the shares of each reaction add up to 100.
- The second and third differ clearly from the first, and name “your setting” as a cause.
- The fourth meets SC-006: at least 30 of 100 cities grow by a quarter and later lose a tenth of their peak, and no more than 5 nearly empty.
- The tests check the [rules that always hold](data-model.md#checks-that-always-hold), and SC-004 for a flood with and without a warning.

Then the owner reads three cities and answers one question: would you want to see this?

## Milestone 1: the map

```sh
node --test tests/desktop/*.test.mjs
pnpm test tests/e2e/wallpaper.spec.ts tests/e2e/city.spec.ts tests/e2e/budget.spec.ts
pnpm start
```

1. The wallpaper tests pass without changed expectations.
2. Open the desktop. Nothing of the city is downloaded yet. Open **City**. It is complete and moving.
3. Zoom from the whole city to a street in three districts. Detail appears without jumps.
4. Drag another window over it. Both stay smooth, and the wallpaper rests.
5. Minimize, wait, and open it again. It goes on from the same moment.
6. Close it. No timer, listener or graphics context is left, also after ten times.
7. Turn off WebGL. The simple map shows the same city at the same hour.
8. Repeat 3 and 4 on the owner’s laptop, tablet and phone, and record the images a second. Compare with a bare test page, then [decide](plan.md#when-to-move-out).

## Milestone 2: events, reactions and dials

1. Open the app and touch nothing. Within a minute, something starts in view.
2. Follow three notes to their events. At each, name four different things that people do.
3. Select five people. Their lines fit what they are doing.
4. Move each dial from its lowest to its highest step. Something changes within ten seconds.
5. Start a rally in a storm. It breaks up.
6. Choose **Let the city decide**. The dials return, and what happened stays.
7. Show five people a silent recording of a flood, a rally and a stalled bus (SC-002).

## Milestone 3: disasters

1. Run the same flood with and without a warning in two windows of the test page. Compare who left and what was lost.
2. Ten shown days later, damage is still visible, and some is under repair.
3. Start a sickness. It spreads along the roads and trains, people change what they do, and it fades.
4. Record lightning, sirens and explosions of light at every speed, and check for more than three flashes a second.

## Milestone 4: the zombie outbreak

```sh
pnpm city --seed 7 --days 6 --start zombies
pnpm city --runs 100 --days 8 --start zombies
pnpm city --runs 100 --days 8 --start zombies --warned
```

1. The first reads like a story with a slow start. Everyone who turns met someone who was ill or turned.
2. The second shows each ending at least 15 times. In the third, the city falls at most half as often (SC-012).
3. Run 500 cities for 60 years with the apocalypse off. It never comes.
4. In the app, start it and zoom out. Five people can point to the lost and the safe districts within ten seconds (SC-013).
5. Select ten people who are well. Each line fits what they are doing.
6. Turn on a loud event nearby. The turned move toward it.
7. Reach each ending once. Go on after one, and go back to the day before after another.
8. Compare every picture and line with the [rules](contracts/content.md#the-zombie-outbreak).

## Milestone 5: years

1. Watch ten years at **Years**. The light stays steady. One district fills, and another empties.
2. Select the population. The causes add up.
3. Set **Residents** to shrinking, and check that “your setting” is among the causes.

## Milestone 6: stories, saves and links

1. Follow a household for 20 years. Its story mentions what happened to the city, in the right order.
2. Read the chronicles of three cities side by side. They tell different histories.
3. Reload. The date, population and chronicle are the same.
4. Open the link in another browser and make the same changes. The first year is the same.
5. Damage the save in the browser’s storage and reload. The app says so and offers a new city.
