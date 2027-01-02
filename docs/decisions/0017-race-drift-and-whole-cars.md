# ADR 0017: Hammy drifts, and cars have a front

Status: Proposed on 2 January 2027, with the change that adds drifting and whole car models to Skyway HEX.

## Context

[ADR 0016](0016-race-nitro-and-lanes.md) gave the driver something to do between bends. Two things were still missing:

- A bend only pushed Hammy outward. The answers were to steer against it or to shift down, and neither was fun.
- The models of [ADR 0015](0015-race-models-and-handling.md) were made to be seen from behind. They had a rear and two flat sides, but no front. Their parts were painted from back to front in a fixed order, so a car could not turn by more than a few degrees. The mirror drew plain rectangles.

## Decision

### Drifting

- Holding the handbrake in a bend starts a drift. It pays when the driver lets go. If the bend ends first, it pays nothing and takes a fifth of the speed. So each bend asks one question: how long do you dare?
- Three steps of 20, 50 and 100 points and of 10%, 20% and 35% of a nitro charge. The gear multiplies the points, as for everything else.
- In a drift the push of the bend turns around and carries the car inward. Steering gets 40% heavier and no lane pulls the car to its middle.
- A drift with sparks counts as taking a sharp bend well, at any speed. A tap on the handbrake does not. Otherwise the slowest gears would rule the best place to drift.
- It is a button to hold, with keys next to Space and under the right hand. The triggers of a controller used to shift, like the shoulder buttons, and now hold the handbrake. A click without a pointer toggles it, because assistive technology cannot hold a button.
- On tall screens the button replaces the nitro gauge. The Nitro button and the lamps below the hearts already show the charges.
- The rules stay at version 3, because no release has had them yet.

### Whole cars

- `mesh.js` draws one vehicle at a time and remembers for each pixel how close it is. Parts hide each other at any angle, whatever their order. The dark edge comes from the finished shape, so each model is built once and not twice.
- A body is a row of cross-sections from the rear to the nose. That gives hoods, windscreens and hips a slope without storing a mesh file.
- No WebGL. The race draws in memory on one canvas, and Three.js alone would be several times the size of the page.
- A car shows its front where it makes sense: on the title, when it changes paint, in the spin after the last crash and in the mirror. Traffic still goes one way, because this is one side of an expressway.
- The title darkens only its upper part, and the goals moved beside the paint button, so that they do not cover the car. In a window of 480 × 320 the line above it still touches Hammy’s ears.

## Results

- Simulated drivers with reaction times of 200 to 500 ms each drove 24 races per plan in sixth gear. They averaged 152,000 to 205,000 points when they let go in time and 140,000 to 171,000 without drifting. That is 9% to 22% more. Races lasted about as long as before. Drivers who drift and never slow down for the signs earned another 3% to 12%, so shifting down is now the safe answer to a sharp bend and not the best-paid one. Nobody has measured real visitors.
- A picture takes a median of 3.3 ms in the chase view and 2.6 to 3.9 ms in the overhead view, against 2.1 to 2.3 and 1.5 to 2.4 ms before. This was measured in Node without a browser. A screen with 60 pictures a second leaves 16.7 ms for each.
- The race page takes 64.1 KiB, so its limit goes from 58 to 65 KiB.

## Consequences

- A new vehicle needs a front, a rear and sides. The turntable in the art catalog shows all of them.
- Far cars leave out details that would not fill a pixel, and have box wheels. Keep that, because most vehicles on the road are far away.
- A parked patrol car stands at a slight angle, so that it still fits its lane.
- A real phone, Safari, Firefox and a real controller still need a check, and so do the sounds.
