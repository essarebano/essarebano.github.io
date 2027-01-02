# ADR 0016: Hammy lands in lanes, and the driver fires the nitro

Status: Proposed on 2 January 2027, with the change that reworks how Skyway HEX handles and what there is to do.

## Context

[ADR 0015](0015-race-models-and-handling.md) gave the race its models, rivals and events. Driving and measuring it again showed what was still weak:

- Where a lane change ended depended on how long the key was down, to within a few hundredths of a second. In first gear, presses of 100 to 140 ms and of 240 to 300 ms left the car between two lanes. In sixth, 220 ms moved it 1.3 lanes and 260 ms moved it 1.9.
- Nitro fired by itself when Hammy touched a bolt. Nobody chose when, and its gauge read 0% for most of a race. Rivals matched his speed, so nitro did nothing in a fight.
- The best place for the right thumb held the key, which said On all race long.
- On a phone of 390 × 844, 115 px above the picture stayed empty, while the mirror, the map and the signs covered the horizon.
- The car showed no tires and nothing of it moved, so it seemed to float.
- The race opens from a PS4, and could not be played with a controller.

## Decision

- Letting go of the wheel finishes the lane change. The race notes the lane in which a turn began. If Hammy would roll at least 0.28 lanes, he goes on to the next lane, and from 1.6 lanes on to the one after it. This lasts 0.45 seconds at most, so a fast bend still pushes him wide. Shorter taps are left alone, because close passes need them.
- Nitro is a tank of three charges. A bolt fills one. Close passes, jumps and the slipstream fill the rest, so risk pays for speed and speed for more risk. A charge lasts as long and adds as much speed as a bolt did.
- Burning nitro multiplies points by 1.5. Without that there was little reason to fire it. What a checkpoint or a bend pays still follows the gear alone.
- The slipstream fills the tank by the road that Hammy gains on the car ahead, and not by time. Otherwise first gear would fill it fastest.
- Fired beside a rival that has not shown its red stripe, nitro ends the fight. The stripe stays a promise that the move comes.
- Nitro no longer ends by itself before a checkpoint. That was a cure for bolts that fired on their own.
- The Nitro button takes the place of the key while the engine runs. It gets the focus too, so Space and Enter work at once, and Space means nitro unless somebody has moved to another button with Tab.
- The picture has 192 rows and up to 112 more of sky. The page measures what the dashboard leaves and asks for that many. The road keeps its rows, so nothing in the two cameras changes.
- The car is drawn in two parts, the wheels on the road and the body above them. The body’s movement is only a matter of drawing.
- Paint is a reward for goals and changes nothing else. Cars that drive differently would need a balance of their own.
- Controllers work through the browser’s own interface, in its standard layout only.
- The rules are now version 3, so best scores start again. Silver goes from 40,000 to 50,000 and gold from 80,000 to 100,000, because nitro earns more.

## Results

- Every press from 110 to 220 ms in gears 1, 3 and 6 ends within 0.05 lanes of the next lane. 330 ms and more crosses two.
- Simulated drivers with reaction times of 200 to 500 ms each drove 24 races per plan. In sixth gear they averaged 142,000 to 176,000 points with nitro and 110,000 to 143,000 without. That is 11% to 43% more.
- Sixth gear still beat fourth, and fourth beat first, at every reaction time. Slowing down for the signs still paid, by 10% to 20%.
- Nine in ten of their races ended within 464 seconds. Nobody has measured real visitors.
- A picture takes a median of 2.1 to 2.3 ms in the chase view, also with 106 more rows, and 1.5 to 2.3 ms in the overhead view. This was measured in Node without a browser.
- The race page takes 57.3 KiB, so its limit goes from 54 to 58 KiB.

## Consequences

- A test with a saved press or race from version 2 gives another result.
- Anything new in the picture belongs either to the road or to the instruments. `highway.js` draws them in turn, because they count rows from different places.
- A real phone, Safari, Firefox and a real controller still need a check, and so do the sounds.
