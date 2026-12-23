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
| Noon to 5 pm | Video meeting | Team chat | Hammy’s show |
| 5 pm to 5 am | Video player | Illustrated articles | Game with the Steam Deck on |

Clouds pass behind the palms, and fireflies appear at sunset. The desk lamp illuminates drifting dust. Turn the lamp off to extinguish the beam and particles. The TV and both desk monitors run short pixel animations, from the scrolling news ticker to a sailboat crossing the bay. Sleeping and powered-off displays stay still. Enable **Reduce motion** in Settings or your system preferences for a still scene with a live clock.

## Objects and sound

Tap the TV or controller pegboard to cycle through News, Reality Show, Series and Movie. Powering on the Steam Deck adds Game after Movie. In the afternoon the last step switches the TV off. The TV briefly confirms the power change. The PS4 and gamepad still jump straight to a game, which opens [the race](#the-racing-game). Changing the sky from dusk to night at 8 pm preserves your channel and power choices.

The morning coffee steams until the mug is empty. Tap to sip or refill it. Select the laptop bag to open and close it. Tap the chair, or Hammy while he sits on it, once for a nudge, twice for a spin or three times in quick succession for a four-second flight.

### The racing game

Select the PS4 or the gamepad to play on a close-up of the TV. [Watch it](evidence/office/race.gif). Traffic fills one or two of three lanes, so one always stays open. The longer you last, the higher the score and the faster the road. Hitting a car ends the game. **Best** lasts until the page closes.

| Input | Steering |
| --- | --- |
| Keyboard | ← and →, or A and D. One press moves one lane. |
| Touch or mouse | Tap the left or right half of the screen, or the arrow buttons |

Nothing moves until you choose **Start**, including with reduced motion. The race pauses when the window loses focus. Escape, **Close game** or another object in the room closes it. The TV shows the same race, or a demo until you start. The Steam Deck keeps its own game.

`race.js` holds the rules, `arcade.js` the controls and `gaming.js` the drawing.

### Hammy and the chair

Hammy is a grumpy tricolor hamster and the office’s tech manager. He has a big round body, a small face, one brown and one black eye patch, a short black tail and a badge on a teal lanyard. His day follows the lighting in both views, and a push always ends with him back at whatever he was doing. [Watch him](evidence/office/hammy.gif).

| Time | Hammy | Nudge | Spin | Flight |
| --- | --- | --- | --- | --- |
| 5 am to noon | Sleeps on his back, tummy up | Twitches and sleeps on | Wakes up dizzy, complains, flops back | Holds on, lands dizzy, complains, washes, flops back |
| Noon to 5 pm | Watches TV with a seed | Jumps, then complains | Dizzy, then complains | Holds on, lands dizzy, complains, washes |
| 5 pm to 5 am | Runs around the rug, stops to sniff and wash | Freezes upright, runs on | Stops, stamps and squeaks | Hides behind the laptop bag, peeks out, complains |
| At work | Types and pushes the mouse on the desk | Glares, types on | Stamps on the keys | Hides behind the monitor, peeks out, complains |

In the afternoon he looks up when the TV changes channel and glares at you while it is off. When he is away from the chair he has his own control, **Say hi to Hammy**, and the chair moves without him.

Work happens at random and at any time of day. The first shift can start 20 seconds after the page opens, and later ones come a minute or more apart. For about 17 seconds he stamps across the keyboard and shoves the mouse with his whole body. The screens wake, the main monitor shows his code and ticket board, and its pointer follows the mouse.

When he is cross he puffs his cheeks, stamps and squeaks, then turns his nose up. Smoke and embers mark the launch, and dust marks the landing. Muting the room silences the chair and his squeaks. With reduced motion, he changes expression but nothing moves. He stays in one place on the rug in the evening and never goes to work.

`hamster/model.js` defines his body once, `hamster/mood.js` holds his poses and `hamster/routine.js` works out what he is doing and where. Both views and the tests read the same routine. The 3D room draws the model directly. After changing his body or a pose, run `pnpm sprites` to render the 2D sprite sheet and login portrait again. A unit test fails if either is out of date.

He is an original character. Keep him that way: do not add characters, names, sounds or artwork that belong to someone else, including fan art of them. His design is reserved. See the [notices](../../NOTICE.md#designs-made-by-code).

### Music

Select the headphones to play or pause **After Hours**. **Mute sound** silences music, effects and the startup chord. The choice is remembered on the device. Select **Unmute sound** before starting a track. Terminal speech has its own control and plays only after you open the companion. If your browser cannot start audio, you can retry and read the full reply.
