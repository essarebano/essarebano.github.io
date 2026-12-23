# The Office

The interactive homepage at `/`. Its code is in [apps/web/src/office](../../apps/web/src/office/), with the 3D scene in `solid/`. The browser checks are in [office.spec.ts](../../tests/e2e/office.spec.ts), [objects.spec.ts](../../tests/e2e/objects.spec.ts) and [clock.spec.ts](../../tests/e2e/clock.spec.ts).

## Starting the computer

The Office is the interactive homepage. Double-click or double-tap the main monitor to zoom in, or select **Start computer**. A double-click also starts a sleeping computer, while a single click only wakes its screen. With the keyboard, focus the monitor and press Enter. The steaming sweet potato marks startup. The zoom takes 0.9 seconds and startup 0.4. Skip startup and reduced motion take you straight to login. Choose **Continue as guest** to open the desktop.

Login is a visual transition. It needs no account and collects no credentials. It shows the desktop’s landscape in the light of the room, including a previewed time of day, and a window with the logo and the main button.

After the first visit, starting the computer opens the desktop at once. The device remembers this in `portfolio.office.guest.v1`. Clearing site data, or a browser that blocks storage, brings back the first trip.

The first start also fetches the desktop’s scripts, styles and landscape, so the desktop opens from the browser’s cache. The build lists those files in an inert `<template id="desktop-files">` on the homepage. Visitors who never start the computer do not download them.

Login adds one history entry and keeps the address at `/`. **Back to office**, Escape and the browser’s Back all return through it, and a second Back leaves the site. The desktop then takes login’s place, so Back from the desktop shows the office.

## Looking around

The room comes as a low-poly 3D diorama and an interactive 2D Canvas version. Use the **2D** or **3D** button in the header to switch. The choice is remembered on the device. Browsers without WebGL 2, or that lose their graphics context, use 2D. In both, drag from anywhere to look around. The room holds its angle until you double-tap an empty area.

| Look around | Buttons | Keys |
| --- | --- | --- |
| Toward the desk | **Look left** | ← |
| Toward the TV | **Look right** | → |
| Back to the start | **Reset view** | Home |

The 3D room turns and the 2D room slides. The keys pause while Room settings or the race is open. A phone held upright shows a closer view that fills over half the screen height. Drag sideways to see the rest, and a longer drag turns the room. Moving keyboard focus to an object brings it into view.

**Reduce motion** stops the animations and the turning drag. The buttons and keys still work and move at once, and a phone can still drag to the sides. To animate the room anyway, open **Room settings** and turn on **Animations**.

The desk screens sleep after 30 seconds of inactivity. Select a screen, the keyboard or the mouse to wake them together. A manually switched-off portrait monitor stays off until you turn it back on. Select the laptop or Mac mini to connect it to the screens, or use the KVM to switch between them.

## Time of day

The visitor’s local time sets the sky, window light, workstation and TV. Tap the window to cycle through lighting previews. **Room settings** in the header has the same previews and returns to local time. It stays open while you try them. The wall clock and calendar always follow real local time. Select either for a closer look at the moving hands or the month, date and weekday.

| Local time | Main monitor | Portrait monitor | TV |
| --- | --- | --- | --- |
| 5 am to noon | Website and developer tools | Code editor | News |
| Noon to 5 pm | Video meeting | Team chat | Off until the first tap |
| 5 pm to 5 am | Video player | Illustrated articles | Game with the Steam Deck on |

Clouds pass behind the palms, and fireflies appear at sunset. The desk lamp illuminates drifting dust. Turn the lamp off to extinguish the beam and particles. The TV and both desk monitors run short pixel animations, from the scrolling news ticker to a sailboat crossing the bay. Sleeping and powered-off displays stay still. Enable **Reduce motion** in Settings or your system preferences for a still scene with a live clock.

## Objects and sound

A first visit points out four objects with a brief glint, which settles into still stars until the first tap, click or key. Reduced motion starts with the stars. The device remembers this in `portfolio.office.marked.v1`.

An outline shows which object the pointer or keyboard is on. A label names it and says what it does. The answer appears beside the object for three seconds. Every object has one name, kept in `objects.js` for its label, message, note and accessible name. `beside.js` keeps messages on screen and off the main controls.

Two objects lead to the portfolio. Selecting one opens a note with a link, so nothing leaves the office on a single tap.

| Object | Page |
| --- | --- |
| Robot figurine | Projects |
| Laptop bag | Profile |

Notes include these two, the corkboard, the wall clock and the calendar. They stay open until you close them with ✕, Escape or a tap elsewhere. Opening one from the keyboard moves focus into it, and closing it returns focus.

Tap the TV or controller pegboard to cycle through News, Reality Show, Series and Movie. Powering on the Steam Deck adds Game after Movie. The PS4 and gamepad still jump straight to a game, which opens [the race](#the-racing-game). Changing the sky from dusk to night at 8 pm preserves your channel and power choices.

The morning coffee steams until the mug is empty. Tap to sip or refill it. Select the laptop bag to open it. A note shows its contents and the way to the Profile, and the bag closes when the note does. Tap the chair or plush once for a nudge, twice for a spin or three times in quick succession for a four-second flight.

### The racing game

Select the PS4 or the gamepad to play on a close-up of the TV. [Watch it](evidence/office/race.gif). Traffic fills one or two of three lanes, so one always stays open. The longer you last, the higher the score and the faster the road. Hitting a car ends the game. **Best** lasts until the page closes.

| Input | Steering |
| --- | --- |
| Keyboard | ← and →, or A and D. One press moves one lane. |
| Touch or mouse | Tap the left or right half of the screen, or the arrow buttons |

Nothing moves until you choose **Start**, including with reduced motion. The race pauses when the window loses focus. Escape, **Close game** or another object in the room closes it. The TV shows the same race, or a demo until you start. The Steam Deck keeps its own game.

`race.js` holds the rules, `arcade.js` the controls and `gaming.js` the drawing.

### Dedenne and the chair

Dedenne sleeps on the seat and turns with the chair in both views.

| Push | Reaction |
| --- | --- |
| Nudge | Startled, then blinks |
| Spin | Startled, briefly dizzy, then blinks |
| Flight | Braces on the armrests, lands dizzy, then blinks |

Every reaction ends with a sigh and sleep. Smoke and embers mark the launch, and dust marks the landing. The chair respects the sound and motion settings. With reduced motion, Dedenne changes expression but nothing moves.

`dedenne/model.js` defines the plush once and `dedenne/mood.js` holds its poses and timing. The 3D room draws the model directly. After changing either file, run `pnpm sprites` to render the 2D sprite sheet again. A unit test fails if the sheet is out of date.

### Music

The room starts silent. Select **Unmute sound** to turn on effects and the startup chord, which lasts under two seconds. Select the headphones to play or pause **After Hours**. While the room is muted, their label says that playing turns sound on. **Mute sound** silences everything. The last choice is remembered on the device. Terminal speech has its own control and plays only after you open the companion. If your browser cannot start audio, you can retry and read the full reply.
