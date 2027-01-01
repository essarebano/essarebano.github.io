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

- The race moves in ticks of 1/120 second, draws its chances from a seed and returns events. Steering arrives in whole degrees. Its numbers live in one versioned table. 30, 60 and 120 Hz displays show whole ticks. Others draw a glimpse between two ticks that never reaches the race.
- Cameras are entries in a table, and everything about the view is passed to the drawing separately.
- The race loads in one piece when it opens, with its own page, and hands the TV a function to draw with.
- The room holds still while Hammy drives.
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

- Any change to the numbers in `rules.js`, or to the order in which `race.js` draws its chances, gives old seeds a different race. Raise the version with it.
- The TV in the room no longer moves during a drive.
- Translucent colors and gradients in the race must stay within what `framebuffer.js` supports: whole pixels, and gradients that run down the picture.
- An engine, WebGL, a worker and sprite caches were left out. None is needed at 348 × 192 pixels.
- A real phone, Safari and Firefox still need a check.
