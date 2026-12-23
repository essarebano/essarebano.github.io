# The Office

The interactive homepage at `/`. Its code is in [apps/web/src/office](../../apps/web/src/office/), with the 3D scene in `solid/`. The browser checks are in [office.spec.ts](../../tests/e2e/office.spec.ts) and [clock.spec.ts](../../tests/e2e/clock.spec.ts).

## Starting the computer

Double-click or double-tap the main monitor to zoom in, or select **Start computer**. With the keyboard, focus the monitor and press Enter. The steaming sweet potato marks startup. Skip startup and reduced motion take you straight to Guest login. Choose **Log In** to open the portfolio.

Guest login is a visual transition and collects no credentials.

## Looking around

The room comes as a low-poly 3D diorama and an interactive 2D Canvas version. Use the **2D** or **3D** button in the header to switch. The choice is remembered on the device. Browsers without WebGL 2, or that lose their graphics context, use 2D. In both, drag from anywhere to look around. The room holds its angle until you double-tap an empty area. **Reduce motion** locks the camera and stops the animations. To animate the room anyway, open **Room settings** and turn on **Animations**.

The desk screens sleep after 30 seconds of inactivity. Select a screen, the keyboard or the mouse to wake them together. A manually switched-off portrait monitor stays off until you turn it back on. Select the laptop or Mac mini to connect it to the screens, or use the KVM to switch between them.

## Time of day

The visitor’s local time sets the sky, window light, workstation and TV. Tap the window to cycle through lighting previews. Use **Room settings** in the header to return to local time. The wall clock and calendar always follow real local time. Select either for a closer look at the moving hands or the month, date and weekday.

| Local time | Main monitor | Portrait monitor | TV |
| --- | --- | --- | --- |
| 5 am to noon | Website and developer tools | Code editor | News |
| Noon to 5 pm | Video meeting | Team chat | Off until the first tap |
| 5 pm to 5 am | Video player | Illustrated articles | Game with the Steam Deck on |

Clouds pass behind the palms, and fireflies appear at sunset. The desk lamp illuminates drifting dust. Turn the lamp off to extinguish the beam and particles. The TV and both desk monitors run short pixel animations, from the scrolling news ticker to a sailboat crossing the bay. Sleeping and powered-off displays stay still. Enable **Reduce motion** in Settings or your system preferences for a still scene with a live clock.

## Objects and sound

Tap the TV or controller pegboard to cycle through News, Reality Show, Series and Movie. Powering on the Steam Deck adds Game after Movie. The TV briefly confirms the power change. The PS4 and gamepad still jump straight to a game, which opens [the race](#the-racing-game). Changing the sky from dusk to night at 8 pm preserves your channel and power choices.

The morning coffee steams until the mug is empty. Tap to sip or refill it. Select the laptop bag to open and close it. Tap the chair or plush once for a nudge, twice for a spin or three times in quick succession for a four-second flight.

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

Dedenne is a Pokémon character. This plush is an unofficial fan depiction, and the project’s license does not cover it. See the [notices](../../NOTICE.md#dedenne).

### Music

Select the headphones to play or pause **After Hours**. **Mute sound** silences music, effects and the startup chord. The choice is remembered on the device. Select **Unmute sound** before starting a track. Terminal speech has its own control and plays only after you open the companion. If your browser cannot start audio, you can retry and read the full reply.
