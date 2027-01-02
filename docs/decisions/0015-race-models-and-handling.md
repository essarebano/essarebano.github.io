# ADR 0015: Race vehicles are 3D models and the wheel centers itself

Status: Proposed on 1 January 2027, with the change that reworks how Skyway HEX looks and drives.

## Context

The race felt off. Three causes stood out when it was driven and measured:

- The wheel kept its angle when a key came up. A 40 ms tap ended up sliding the car across every lane, unless a second key press brought the wheel back. A bot with the reaction time of a person lasted about 8 seconds.
- Every vehicle was drawn from straight behind, and again by hand from above. It stood flat on the road, and the two views did not match.
- Traffic did not move, so the car seemed to weave between parked cars. All rivals used the models of ordinary traffic, and each one did the same thing once per leg.
- One crash ended a run, so a slip of the finger threw away everything a visitor had built up.
- A review with simulated drivers of four skill levels found that staying in first gear scored best for all of them. It lasted so much longer than any braver gear that nothing was worth a risk. The road also stopped getting harder after about two minutes, and a run ended with nothing but a number.

## Decision

- The wheel returns to the center when nobody holds it. Small angles do little, a slow car crosses the road slowly, and a centered car settles into the nearest lane. A bend pushes with the square of the speed, so only high gears run wide. This replaces the rule that the wheel holds its angle.
- The left thumb steers and the right one shifts, each with buttons of at least 53 by 56 px on a phone. Before, each gear was about 20 px of a lever, and in landscape one thumb had to steer and shift. Only at 480 px wide are the arrows 46 px. The key keeps a place of its own, so nothing moves when the race starts.
- Holding the left or right half of the road steers too, because a thumb there does not cover the wheel or the gears.
- A vehicle is a list of plain solids in `vehicles.js`. Both cameras project the same list. There is no WebGL, in line with [ADR 0013](0013-race-in-ticks.md).
- The art names the colors of a clear noon, and `tone.js` turns them into the color at this hour and distance.
- Each rival has a model and something to drop. Litter only slows the car, so the rule that one lane always stays open still holds for everything that can end a run.
- Rivals fight in different ways, and events such as jams, road works, checkpoints and police chases come between them. They are cards in a shuffled deck, drawn from the seed. So everybody meets all of them, in a different order each time.
- A run has three hearts. A crash costs one and nothing can hit Hammy for a moment after. This replaces the rule that a crash ends the run.
- Each gear multiplies points, from 1 to 2.8. The multiplier follows the speed the car has reached, so nobody gains by shifting up just before an award.
- Every other leg has a signed sharp bend that pays in gear 3 or lower. It and a checkpoint pay by the gear a driver slows down from. Without them, staying in sixth gear beat every plan that used the gearbox. For the same reason each gear keeps a top speed of its own. Before, gears 3 to 6 all ended at 240 km/h, and only the sixth was paid for it.
- The lane behind a ramp stays open at the next row. Jumping used to cost more races than it earned.
- The road keeps getting faster until level 27 or so, and hearts get rarer. Top speed is then 240 km/h, also with nitro, because above that the next gap can close too fast for anyone. That holds until level 40. From there it rises again and the road wins, as in old arcade games. So every run ends, and a bold one scores more than a timid one.
- A rival shows its red stripe for 0.4 seconds before it moves. Without that, a hard brake at top speed left 0.28 seconds from the stripe to the crash, which is less than most people need to react.
- A checkpoint and a bend both ask for third gear, so there is one rule to learn. The limit of a checkpoint rises with that gear, and nitro ends for whoever has slowed down. Before, nitro caused most of the misses.
- What they ask for stands in the picture. The line below the road is shared with rivals, who hid it from every second driver.
- Each of the first three laps brings new events to the next one, so there is a reason to see them.
- Thirty goals give each run something to try besides the score. They are one number next to the best score on the device, and nothing nags about them.
- A map shows the next stopover and events. It is drawn in the picture like the mirror, so it needs no space on the page.
- A light knock is a scrape, and a close pass earns points. The rules are now version 2, so best scores start again.

## Results

- A short press of 160 to 200 ms moves the car about one lane.
- A careful driver lost no heart in 100 minutes at top speed. So every row, fight and event can be passed.
- Simulated drivers of four skill levels, with reaction times from 200 to 500 ms, each drove 18 runs per plan. On average sixth gear scored more than fourth, and fourth more than first. Slowing down for the signs beat staying in sixth gear by 5% to 31%. Median runs took 113 to 415 seconds, and nine in ten ended within 449. Nobody has measured real visitors.
- A simulated driver who needs 0.8 seconds to react, and 0.25 for each gear, makes at least 98% of the bends and 86% of the checkpoints at levels 2, 10, 28 and 40.
- Looking for ramps raised the average score by 4% and 7%.
- From the red stripe to contact, no rival left less than 0.66 seconds in 3,024 fights at nine levels and in all gears.
- Drawing a picture takes a median of 2.2 ms in the chase view and 1.3 ms in the overhead view, up from 0.7 and 0.4 ms. This was measured in Node without a browser. A display at 60 Hz allows 16.7 ms.
- The race page downloads more, so its limit goes from 40 to 54 KiB. [Testing](../portfolio-os/TESTING.md#homepage-download-budget) has the last measurement.

## Consequences

- A change to a vehicle shows in both views at once. A third view needs a way to project the solids, and no new art.
- The steering constants in `race.js` and the wheel's return in `arcade.js` belong together. Change one and measure a tap, a short press and a long one again.
- A real phone, Safari and Firefox still need a check, and so do the sounds.
