# ADR 0013: The race runs in ticks and draws in memory

Status: Proposed on 1 January 2027, with the change that prepares Skyway HEX for its second phase.

## Context

The next phase adds cars with their own handling, drift, a cockpit view, points for more events, saves and results that a server can check. The first version could not carry that:

- Each picture moved the race by the time since the last one. With the same seed and steering, 28 of 300 races ended differently at 30, 60 and 120 pictures a second.
- The camera, reduced motion and crash effect were stored in the race. Sounds were guessed by comparing it before and after.
- Points set the difficulty, so changing an award would have changed the traffic.
- The TV pulled the road and every vehicle into the homepage, which was 2 KiB below its limit.
- The room behind the race was redrawn six times a second, and once more for the clock. In a browser without a graphics card, slowed to a quarter of its speed, the race showed about 6 pictures a second. With the room hidden it showed 60.

## Decision

- The race moves in ticks of 1/120 second, draws its chances from a seed and returns events. Steering arrives in whole degrees. Points, speed and difficulty live in one versioned table. Steering response, traffic spacing and the rivals' moves are still constants in `race.js`, and join the table once cars or modes need their own. 30, 60 and 120 Hz displays show whole ticks. Others draw a glimpse between two ticks that never reaches the race.
- Cameras are entries in a table, and everything about the view is passed to the drawing separately.
- The race loads in one piece when it opens, and hands the TV a function to draw with.
- The room holds still while Hammy drives. [ADR 0014](0014-race-page.md) replaces this point and the one above with a page for the race.
- The art still uses `pixel.js`, but draws into an array. A picture was about 5,000 canvas commands and is now one. It differs from before by at most a few shades in gradients, and tests can draw it without a browser.

## Results

Measured in headless Chromium at 393 × 760, without a graphics card and with the processor slowed four times. A phone has one, so its numbers will differ.

| Time between pictures | Before | After |
| --- | ---: | ---: |
| Median, 3D room | 150 ms | 16.7 ms |
| 95th percentile, 3D room | 216.7 ms | 16.8 ms |
| Median, 2D room | 166.6 ms | 16.7 ms |
| 95th percentile, 2D room | 250.1 ms | 16.7 ms |

## Consequences

- Any change in `rules.js`, or in `race.js` that alters what happens, gives old seeds a different race. Raise the version with it. The constant `settled` belongs to one tick length and one steering response, so a car that steers differently needs its own.
- Translucent colors and gradients in the race must stay within what `framebuffer.js` supports: whole pixels, and gradients that run down the picture.
- An engine, WebGL, a worker and sprite caches were left out. None is needed at 348 × 192 pixels.
- A real phone, Safari and Firefox still need a check.
