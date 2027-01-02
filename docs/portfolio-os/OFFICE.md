# The Office

The interactive homepage at `/`. Its code is in [apps/web/src/office](../../apps/web/src/office/), with the 3D scene in `solid/`. The browser checks are in [office.spec.ts](../../tests/e2e/office.spec.ts), [objects.spec.ts](../../tests/e2e/objects.spec.ts), [lounge.spec.ts](../../tests/e2e/lounge.spec.ts) and [clock.spec.ts](../../tests/e2e/clock.spec.ts).

## Name, role and ways to the work

The header says “Essa” and “Software Engineer”, the wording that the owner chose on 25 December 2026. **Profile**, **Projects** and **Start computer** are together, in the header on a large screen and along the bottom on a small one. They come before the objects in the tab order. The professional pages, page titles and search data keep the full name from [portfolio.md](../../content/portfolio.md).

They are in the page from the first paint and stay in the same place when the room arrives. `data-loading` on `#room` hides everything that needs the script until `main.js` is done. Until then, and without JavaScript, **Start computer** is a plain link to the desktop. `entrance.js` then makes it the button that starts the zoom.

## Tips for a first visit

Hammy gives three tips, one at a time: touch something, look around, start the computer. They sit in a corner, take no focus and block nothing. Doing the thing completes its tip, in any order, and closing them once ends them all. Starting the computer ends them too. **Room settings → Show tips** brings them back. Someone who has already continued as a guest never sees them unasked. The device remembers this in `portfolio.office.guided.v1`. The words follow the input and **Reduce motion**. `guide.js` holds them.

## Starting the computer

Double-click or double-tap the main monitor to zoom in, or select **Start computer**. A double-click also starts a sleeping computer, while a single click only wakes its screen. With the keyboard, focus the monitor and press Enter. The steaming sweet potato marks startup. The zoom takes 0.9 seconds and startup 0.4. Skip startup and reduced motion take you straight to login. Choose **Continue as guest** to open the desktop.

Login is a visual transition. It needs no account and collects no credentials. It shows the desktop’s view of Makati in the light of the room, including a previewed time of day, and a window with the logo and the main button.

After the first visit, starting the computer opens the desktop at once. The device remembers this in `portfolio.office.guest.v1`. Clearing site data, or a browser that blocks storage, brings back the first trip.

The first start also fetches the desktop’s scripts and styles, so the desktop opens from the browser’s cache. The build lists those files in an inert `<template id="desktop-files">` on the homepage. Visitors who never start the computer do not download them.

The desktop opens at the hour that the room showed, on the same [still picture](WALLPAPER.md#still-pictures), and the office dissolves into it in browsers that support that. `dissolve.ts` turns the effect on for this one step only, because browsers report an error when the next page takes no part. The room leaves its hour in `portfolio.arrival.v1` in session storage, and the desktop reads it once.

Login adds one history entry and keeps the address at `/`. **Back to office**, Escape and the browser’s Back all return through it, and a second Back leaves the site. The desktop then takes login’s place, so Back from the desktop shows the office.

## Looking around

The room comes as a low-poly 3D diorama and an interactive 2D Canvas version. Use the **2D** or **3D** button in the header to switch. The choice is remembered on the device. Browsers without WebGL 2, or that lose their graphics context, use 2D. In both, drag anywhere except on Hammy to look around. The room holds its angle until you double-tap an empty area, which returns to the front.

### Rotating the room

| Turn | Buttons | Keys |
| --- | --- | --- |
| Left | **Rotate left** | ← |
| Right | **Rotate right** | → |
| Back to the start | **Reset view** | Home |

In 3D each press is a quarter turn, and a drag can go all the way round. The walls nearest you sink out of the way. The 2D room is drawn from two sides, and the buttons flip between them. Switching between 2D and 3D keeps the side you were on. The keys pause while Room settings or the hobby cabinet is open. [Watch it turn](evidence/office/rotate.webp).

A phone held upright shows a closer view that fills over half the screen height. Drag sideways to see the rest, and a longer drag turns the 3D room. The buttons do the same: the first press slides to the edge of the room and the next one turns it.

| View | In sight |
| --- | --- |
| Desk and TV | The opening view |
| Desk and couch | Window wall and lounge |
| Hobby cabinet and couch | The wall opposite the desk |
| TV and hobby cabinet | The wall opposite the window |

Keyboard focus on an object out of sight brings its side of the room round and, on a phone, slides to it. A note closes when a button turns its object out of sight.

**Reduce motion** stops the animations and the turning drag. The buttons and keys still work and move at once, and a phone can still drag to the sides. To animate the room anyway, open **Room settings** and turn on **Animations**.

### Drawing the pixels

Both rooms are drawn small, at one pixel to a unit, and then enlarged. When the screen is close to a whole number of pixels for each art pixel, the room is framed to match it exactly. Otherwise 3D blends only the edges between art pixels, and 2D enlarges by a whole number and lets the browser reduce the result. Do not stretch the small image straight to the page, because its pixels come out in uneven sizes. A browser check covers this.

Keep strips and lines in the 3D room at least one unit wide. Thinner ones drop out between pixels.

On a device that draws most frames late, outside views, screens and Hammy move at half or a third of their usual pace. Drags and taps do not. See [Devices](DEVICES.md).

`layout.js` holds the size of the room and where the far side’s furniture stands. Both views, Hammy and the tests read it.

The desk screens sleep after 30 seconds of inactivity. Select a screen, the keyboard or the mouse to wake them together. A manually switched-off portrait monitor stays off until you turn it back on. Select the laptop or Mac mini to connect it to the screens, or use the KVM to switch between them.

## Time of day

The visitor’s local time sets the sky, window light, workstation and TV. Tap the window to cycle through lighting previews. **Room settings** in the header has the same previews and returns to local time. It stays open while you try them. The wall clock and calendar always follow real local time. Select either for a closer look at the moving hands or the month, date and weekday.

| Local time | Main monitor | Portrait monitor | TV |
| --- | --- | --- | --- |
| 5 am to noon | Website and developer tools | Code editor | News |
| Noon to 5 pm | Video meeting | Team chat | Hammy’s show |
| 5 pm to 5 am | Video player | Illustrated articles | Game with the Steam Deck on |

Clouds pass behind the palms, and fireflies appear at sunset. The light bar on the main monitor illuminates drifting dust, and turning it off extinguishes the beam and particles. The standing lamp by the couch lights the lounge. Each has its own switch in the room and in **Room settings**. The TV and both desk monitors run short pixel animations, from the scrolling news ticker to a sailboat crossing the bay. Sleeping and powered-off displays stay still. Enable **Reduce motion** in Settings or your system preferences for a still scene with a live clock.

## Objects and sound

A first visit points out four objects with a brief glint, which settles into still stars until the first tap, click or key. Reduced motion starts with the stars. The device remembers this in `portfolio.office.marked.v1`.

An outline shows which object the pointer or keyboard is on. A label names it and says what it does. The answer appears beside the object for three seconds. Every object has one name, kept in `objects.js` for its label, message, note and accessible name. `beside.js` keeps messages on screen and off the main controls.

Two objects lead to the portfolio. Selecting one opens a note with a link, so nothing leaves the office on a single tap.

| Object | Page |
| --- | --- |
| Robot figurine | Projects |
| Laptop bag | Profile |

Notes include these two, the corkboard, the wall clock and the calendar. They stay open until you close them with ✕, Escape or a tap elsewhere, or until a button turns or slides their object out of sight. Opening one from the keyboard moves focus into it, and closing it returns focus.

Tap the TV or controller pegboard to cycle through News, Reality Show, Series and Movie. Powering on the Steam Deck adds Game after Movie. In the afternoon the last step switches the TV off. The PS4 and gamepad turn on [the race](#the-racing-game) instead. While the console is on, the TV belongs to it, and the pegboard still changes the channel and turns it off. Changing the sky from dusk to night at 8 pm preserves your channel and power choices.

The morning coffee steams until the mug is empty. Tap to sip or refill it. Tap the chair itself once for a nudge, twice for a spin or three times in quick succession for a four-second flight.

Everything on the desk has a fixed place: screens at the back, keyboard and mouse in front of the main monitor, headphones on their stand and the mug on a coaster.

### The lounge and hobby cabinet

The green couch faces the TV, with a plant at one end and the standing lamp at the other. Select the couch to fluff its pillows. A cane side table stands within reach, and a framed handwoven cloth hangs above. Its pattern is made up, with no particular community’s design in it. The cabinet and the door stand on the wall opposite the desk. Select the door to swing it open and shut, which sways the dark grey denim work jacket on its hanger.

Everything for going out has its place between them: a bench with the laptop bag on top and shoes and slippers below, and pegs for an umbrella, keys and a cap. Select the bag to open it. A note shows its contents and the way to the Profile, and the bag closes when the note does. The corkboard hangs on the TV wall, right of the clock, which keeps the wall by the desk clear.

Select the cabinet for a closer look at its four shelves: books, playing cards, game cartridges and collectible cards. Pick a shelf or go through all twelve items with the buttons or ← and →. Escape closes it. Every title and picture is made up for this room. Keep it that way: do not add real books, games, cards or brands. `collection.js` holds the items and `cabinet.js` the close-up.

### The aircon and fan

The window aircon and the electric fan share an outlet with a timer that powers one at a time. Both are off when the page opens.

| Select | Result |
| --- | --- |
| Aircon | Starts it on the timer. After 20 seconds the timer hands over to the fan, then back, until you switch it off. |
| Fan | Runs the fan alone. While the timer is on, hands over to the fan at once. |
| Timer | Starts or stops the cycle |
| Whichever is running | Switches everything off |

Visible air drifts from whichever is running and circulates around the room. The louvers swing, the fan turns its head and a low hum plays when sound is on. With reduced motion nothing moves, but the switches and timer still work. `cooling.js` holds the rules, and `shiftOver` sets the length of a turn.

### The racing game

Tap the PS4 or the gamepad to turn the console on. The TV then shows a demo of **Skyway HEX**. Double-tap the PS4, the gamepad or the TV to zoom through the screen into the race, where you drive Hammy’s convertible. With the keyboard, Enter turns the console on and Enter again plays. The race has its own page at `/race.html`, which you can also open from a link. The camera starts in the room’s view. Use **2D** for an overhead view or **3D** for a chase view that moves with you and pans with the bends. Switch at any time without losing your place. The rearview mirror at the top center shows cars and trucks falling behind you. Vehicles you pass on your right stay on your right in the mirror, where you see their headlights and grilles. Hammy’s reactions appear at the top left.

The green sign counts down 15 in-game kilometres to the next landmark. A sign across the road and a checkered line mark the place. Each leg earns 408 distance points and a 100-point arrival bonus, plus 20 points for every second under ten, up to 120. Your gear multiplies all of it, and so does nitro. Only distance changes your location. Distance and arrivals also set the traffic density and speed. Points do not. The five legs make a lap of 75 in-game kilometres, and then repeat. City towers and Makati and Pasay signs give way to rice paddies, then a town with an old church, the beach and a mountain pass. Look for fruit vendors, bus shelters and people lining up to ride. The scenery stays outside the driving lanes.

Each leg has its own weather. The first is clear, and later ones may bring rain with puddles and lightning, or mist. Trains cross the city, bunting hangs over the town, birds and a plane cross the sky, and fireflies come out at night.

You start with three hearts, shown below Hammy. Driving into a car costs one heart, half your speed and the nitro that burns. Nothing can hit you for the next 2.2 seconds, while Hammy blinks. The third crash ends the run. A heart on the road gives one back. It appears only while one is missing, half as often on the second lap and never after that.

The map on the right shows the road ahead, as it bends. It reaches a little further than one leg.

| On the map | Meaning |
| --- | --- |
| Red arrow | Hammy |
| Green dot | The next stopover |
| J, W, P, F, C or B | A traffic jam, road works, a police checkpoint, a jeepney fiesta, a carabao crossing or a sharp bend, as soon as it is on the road |
| Gold dot | A rival, also behind you. Police are blue. |
| Number below | Kilometres to the nearest of these. The square has its color. |

Traffic drives along at 24 km/h, and Hammy closes in on it at the difference. Cars come into view near the horizon.

Every few rows of traffic, something happens. The race shuffles the six rivals with the events below, and plays all of them before it shuffles again. Jams and road works come up twice. With each of the first two laps less time passes between them, and new ones join.

| Event | What happens | What to do |
| --- | --- | --- |
| Traffic jam | Rows of slow cars with their brake lights on. Your top speed drops to 84 km/h, also with nitro. | Follow the coins from gap to gap. |
| Road works | A crew mends potholes behind barriers and cones, with a roller | Keep to the side that the line below the road names. |
| Checkpoint | A blue banner, barriers and a police car | Cross it below the limit in the line below the road for 300 points, times the gear you slow down from. The limit starts at 130 km/h and rises with the traffic, so third gear always stays below it. Burning nitro counts as speed. If you are faster, a police car comes after you. |
| Police chase | A getaway car and a police car come up from behind | Stay out of their way. They go around you. |
| Jeepney fiesta, from lap 2 | Two lanes full of jeepneys | Stay in the gap. It moves over once, and the coins show where. |
| Motorcade, from lap 3 | A VIP with police in front and behind | Let them through. |
| Carabao crossing | From the fourth lap, two carabaos at a time with egrets on their backs | Go around the first two, then the next two. The gap moves over by one lane. |

A gold marker with a name singles out a rival. Each has a vehicle that no other traffic has, and its own pace, line and way to fight. Some wait ahead and some come up from behind, honk and overtake. Stay in front of one that wants past for 50 points. Each one you leave behind pays 100.

A rival ahead first drops things, swerves, pretends to change lanes or drives where you drive. Then it makes one last move, and a red stripe on the road shows where:

- **Block:** it takes your lane.
- **Straddle:** it takes two lanes, and the stripe is wider.
- **Brake:** it takes your lane and slows down hard.
- **Swipe:** it pushes into the middle lane from the side.

Some answer your dodge once. In later legs more of them do. The stripe shows for 0.4 seconds before the move starts, so there is at least 0.6 seconds to see it and leave. The next row of traffic waits. A rival that gets away may come back.

| Rival | Look for | Drops |
| --- | --- | --- |
| Joy | A motorcycle taxi. The passenger faces back with an arm raised. | Three coconuts, thrown |
| Toto | A green tricycle with loudspeakers, bunting and a mango basket | Two lots of mangoes |
| Kamote | A purple motorcycle and a spiked helmet | Two sweet potatoes |
| Bert | A bus with a rooster and luggage on the roof | A suitcase |
| Nico | A taxi with a wing and violet lights below | Oil |
| Zigzag | A striped SUV with horns and roof lamps | Its spare tire |

Nitro also gets you out of a fight. Fire it beside a rival that has not shown its red stripe yet, and you leave it behind for 200 points on top.

Every other throw aims at the lane you are in. Running over litter slows you for half a second and cancels nitro. Dodge it or jump it.

The sky starts in the Office’s selected time of day. Morning, day, sunset and night each last 30 seconds, including a ten-second transition to the next period. Night brings a crescent moon, lit windows, streetlights and headlights. Far things fade into the color of the sky. Pausing freezes the race clock. Switching cameras keeps the same time and location.

Steer into bends to counter the outward drift. Look for jeepneys, tricycles, buses, trucks, taxis, motorcycles, sedans, pickups and SUVs. A pothole cuts nitro and slows you for three quarters of a second. You can dodge it or pass over it in the air. Reduced motion suppresses the jolt, showers and particle effects.

Nitro waits in a tank with three charges, shown below the hearts and on the dashboard. A race starts with one. Press Space or the **Nitro** button to fire one. It adds 25% speed for 1.6 seconds and multiplies points by 1.5 on top of your gear. A second charge adds to the first. Brave driving fills the tank:

| Do this | Charge |
| --- | --- |
| Collect a blue lightning bolt | A whole one, or 50 points if the tank is full |
| Jump over a car | Half of one |
| Pass a car closely | A fifth of one |
| Drive in the slipstream right behind a car | Up to two fifths for each car, and more behind a rival |

White lines of air show that you are in a slipstream.

Hold **Drift** in a bend to throw the tail out. Hammy leaves rubber and smoke, and a bar below the car fills. It gets through three colors, and the sparks behind him follow. Let go to collect:

| Sparks | Points, times your gear | Nitro |
| --- | --- | --- |
| Blue | 20 | A tenth of a charge |
| Gold | 50 | A fifth |
| Pink | 100 | Over a third |

Let go before the bend ends. Otherwise the drift pays nothing and costs a fifth of your speed. The bar blinks when that is close. The button lights up wherever a bend is tight enough. In a drift the car pulls toward the inside instead of being pushed out, so it is a way to take a bend in a high gear. It steers more heavily meanwhile, and the car does not settle into a lane by itself. Litter, a pothole, a scrape or a crash ends it without pay. In the air the bar does not fill. Pausing lets go too.

Aim for the striped orange ramps to jump traffic. You can steer in the air. Flying over a car counts as a close pass and pays 250 points on top, or 500 for a rival. The lane you land in stays open at the next row of traffic. Coins lead through the gaps and pay 10 points each.

Clipping the corner or the side of a car only scrapes it. That costs speed, nitro and your streak. A second knock within two and a half seconds costs a heart.

Pass within a fifth of a lane of a car, or leave its lane at the last moment, for a close pass. It earns 40 points, and each one within five seconds of the last earns 40 more, up to 320. A small bar on the left shows how much of the five seconds is left.

Higher gears leave less time to react, so they multiply points. The number below the hearts shows by how much. It follows your speed, so shifting up just before an award earns nothing more.

A good driver shifts. Every other leg has a sharp bend, with yellow arrows on the outside. Take it in gear 3 or lower, or in a drift that already throws sparks, for 300 points. Like a checkpoint, it pays by the highest gear you drove since the sign came up, so stay fast and slow down late. A gold badge below the hearts says what the next one asks for, and turns green once you are slow enough. Nothing else takes its place.

| Gear | 1 | 2 | 3 | 4 | 5 | 6 |
| --- | --- | --- | --- | --- | --- | --- |
| Speed at the start, in km/h | 80 | 98 | 116 | 134 | 151 | 168 |
| Points | ×1 | ×1.3 | ×1.6 | ×2 | ×2.4 | ×2.8 |

There are three medals: bronze at 15,000 points, silver at 50,000 and gold at 100,000. There are also 31 goals, from collecting ten coins to starting an eighth lap. The title and Game Over list the next three, or two on a phone. A race can reach any of those three, and two in all. After three races without one, a fourth opens up. They stay reached when the rules change. Goals also bring new paint for the car, after 3, 7, 12, 18 and 25 of them. Choose it with the button at the bottom left of the title and Game Over. Your best score stays in view while you drive. Passing it, or reaching a goal, shows on a gold plate over the mirror.

Traffic speeds up, rows get closer and more rows block two lanes over the first seven legs. After that, each leg adds 6 km/h, up to 120. Sixth gear never goes faster than 240 km/h, with or without nitro, and each gear below it stops 12 km/h earlier. From the fourth lap no row leaves two lanes open, and fights follow each other closely. After 40 legs the road keeps getting 3 km/h faster with each one, until nobody can keep up. One lane always stays open. Steering responds immediately and builds sideways speed over a few frames. Small angles do little, for fine corrections, and a slow car crosses the road slowly. The model borrows the idea of [tire force buildup](https://en.wikipedia.org/wiki/Relaxation_length). The 65 ms response time is tuned for lane changes in this game.

| Input | Steering |
| --- | --- |
| Keyboard | Hold ← or →, A or D to turn. A short press moves one lane and a longer one two. Tap to fine-tune. Home centers the wheel at once. |
| The two arrows, with a finger or mouse | Hold one. Slide to the other without letting go. |
| Road, with a finger or mouse | Hold the left or right half of the road. |
| Wheel, with a finger or mouse | Hold the rim and turn it. The gold stripe shows the angle. |
| Game controller | Push the left stick, a little for a little. The arrows on the pad work too. |

| Input | Drift, for as long as you hold it |
| --- | --- |
| Keyboard | X, C or K |
| Finger or mouse | The **Drift** button |
| Game controller | Either trigger, or the right button |
| Assistive technology | Activate **Drift** once to hold it, and again to let go. |

The wheel returns to the center when you let go, as in a real car. Letting go also finishes the change of lanes. A press of 0.1 to 0.22 seconds ends in the middle of the next lane in every gear, and one of a third of a second or more in the one after it. A shorter tap leaves the car where it is, for close passes. With the wheel centered, the car settles slowly into the nearest lane. In a high gear a sharp bend pushes harder than that, so steer against it or shift down. A five-degree [dead zone](https://docs.unity3d.com/Packages/com.unity.inputsystem@1.7/manual/Processors.html#axis-deadzone) on either side helps you hold a straight line.

The speedometer reads km/h. The nitro gauge shows how full the tank is. On a tall screen the **Drift** button has its place, because the Nitro button shows the charges too. The arrow of the side you steer to blinks amber.

The left thumb steers and the right one shifts. In portrait the dashboard sits at the bottom of the screen. On a screen wider than tall it surrounds the road, with the wheel on the left and the gears on the right. Nothing on it moves when the race starts, pauses or ends. Once the engine runs, the **Nitro** button takes the place of the key, over the gears. On a wide screen it shares that place with **Drift**. On a tall screen the picture grows upward, so that the mirror, the map and the signs hang in the sky and not over the road.

Turn the **Start** key to launch in first gear. It turns past On to Start, shakes while the engine turns over and springs back when it catches. The needles sweep meanwhile. This takes 0.8 seconds before the first race only. On the title the car shows its front, after one turn around. New paint turns it around once more. On small screens the title leaves out its second line, so that nothing covers Hammy’s face. As the engine starts, it swings back to the road. After the last crash it spins to face you. With reduced motion it stands still. Hammy eases out of the lay-by into the right lane. Steering takes effect gradually during the merge. Press **Faster** or **Slower**, tap a number on the strip, press 1 to 6, or use ↑ and ↓ or W and S. The throttle is automatic. Shift down before a tight bend or up on an open stretch. The [gear ratio guide](https://www.howacarworks.com/basics/how-manual-gearboxes-work) explains why the lower gears pull harder. For this game each gear has a target cruising speed. Traffic difficulty adds up to 16 km/h to each target. The body of the car leans, dips and bounces on its springs, and the exhaust pops with each gear up. With sound on, the engine’s note follows the revs.

With a game controller in the browser’s standard layout, the shoulder buttons shift, the lower and left buttons fire nitro, the triggers and the right one hold the drift and the upper one switches the camera. The menu button starts, pauses and resumes. It rumbles when you fire nitro, crash or reach the next sparks, unless motion is reduced. Browsers show a page no controller until you press a button on it. It does nothing while another window has the focus. For 0.6 seconds after a race, neither Space nor the nitro buttons start the next one, so that you see your result.

The radio power button plays or pauses **After Hours**. Turning it on also enables Office sound. Use **−** and **+** to change the music volume from 1 to 10. The radio and the Office headphones play the same track, and share their volume and the mute button on this device. The volume buttons leave sound effects alone.

The line below the road shows the controls for the first 20 seconds. Until you have a best score it also gives nine short tips, while there is no other news.

A lost heart comes before any other news, and then the lane a rival is about to block. Screen readers hear only warnings, events, hearts, arrivals, pauses and the result. It stays on one line so that the wheel never moves under your hand.

Use **Pause** at the top right and **Resume** in the center. The last crash stays in view for a moment. Then **Game Over** shows your medal, how far you came, what it takes to beat your best and the next goal. **Play again** starts a new run at once, in second gear. The race pauses when the window loses focus. Escape pauses too, and a second Escape goes back to the office, as the cross at the top left and the browser’s Back do. Browsers that keep the last page bring the office back as you left it. In others it starts fresh. The title, Pause and Game Over screens have a sound button. Your best score and your goals stay on this device. A change to the rules resets the score. The Steam Deck keeps its own game.

#### How the race is built

The race is a page of its own, and the office only leads there. `game.js` turns the console on and loads `demo.js`, which draws the demo on the TV. Until that arrives the TV falls back to the Steam Deck’s game. `entrance.js` zooms into the TV and fetches the page meanwhile. It hands over the time of day, and whether music was playing. The radio then comes on with the engine, because browsers start sound only after a tap. The mute switch and the volume are saved, so both pages share them.

| File | Holds |
| --- | --- |
| `rules.js` | The numbers for points, pace and difficulty, with a version. A race keeps the rules it started with. |
| `race.js` | What happens in a race. No drawing, no page and no clock. |
| `traffic.js` | What comes down the road: rows, rivals and how they fight, and the events |
| `apps/web/race.html`, `race-page.js` | The page, where it starts and the way back |
| `arcade.js`, `race.css` | Input, the dashboard, messages and sounds, and the height of the picture |
| `gamepad.js` | The game controller |
| `goals.js` | The goals, and what counts towards them |
| `radio.js` | The car radio and the sound button |
| `skyway.js` | The cameras, the road and the weather |
| `highway.js` | One picture: the road, everything on it in order, the mirror, the hearts and Hammy’s portrait |
| `gps.js` | The map |
| `vehicles.js` | The 3D models of Hammy’s car, the traffic and the rivals, and what rivals drop |
| `mesh.js` | What the models are made of: bodies, lamps, grilles and wheels, drawn from any side |
| `roadside.js`, `dash.js` | The art: scenery and light, wheel and gauges |
| `tone.js` | The colors at this hour and distance, and a fast fill for the models |
| `framebuffer.js` | Draws with `pixel.js` into memory, then copies one finished picture to the canvas |

A race is plain data. `advance(race)` moves it by one tick, 1/120 of a second, and returns what happened, such as `pass`, `block`, `hit` or `crash`. `RaceEvent` in `race.js` lists every kind. Sounds and announcements follow those events. The same seed, steering angle and gear at every tick always give the same race, whatever the display. So a test can replay one to the last digit, and `JSON.stringify(race)` saves one. Inside `race.js` and `traffic.js`, use no `Math.random`, no time and no `Math.sin`. Browsers may round `Math.sin` differently, so `traffic.js` has its own `sine`.

What the visitor looks through is not part of the race. `raceView(race, period, look)` takes the camera, reduced motion, the paint, the height, how far the car has turned on show and the crash effect separately, so switching the camera cannot change the result.

- **A camera** is an entry in `cameras` in `skyway.js`, which maps distance to the picture and back. A view from a new angle needs its own way to project the models in `vehicles.js`.
- **A vehicle** is a function in `models` in `vehicles.js`, and a rival one in `rivalModels`. Give it a front, a rear and both sides, because mirrors and the catalog turn it around. Parts can come in any order, since the closer one wins in each pixel. Name the colors of a clear noon, because `tone.js` adds the light. The [art catalog](../decisions/0011-art-catalog.md) shows each one.
- **Points** change in `rules.js`. Raise its `version` with them, and with any change in `race.js` that gives an old seed a different race.
- **A new kind of news** is pushed in `advance`, then gets a sound in `arcade.js`.
- **A goal** is an entry at the end of the list in `goals.js`, with a test that says when it is reached.
- **A new event on the road** is a function in `happenings` in `traffic.js`. One lane must stay open and a person must have time to reach it. Give it a sign in `gps.js` and add it to `events` in `workshop/pieces.js`, which puts it in the art catalog.
- **A new way to fight** is an entry in a rival’s `moves` or `ends` in `traffic.js`.
- **A new input** is set between ticks, like `steer`, `shift`, `ignite` and `brake`, in whole numbers.
- **A new paint** is an entry at the end of `coats` in `vehicles.js`. The list is in the order of the goals it takes.
- **More sky**: `rise` adds rows above the usual 192. The road keeps its rows, so 0 is the upper edge of the usual picture and the sky has negative ones. The instruments count from the real upper edge.

[ADR 0013](../decisions/0013-race-in-ticks.md), [ADR 0014](../decisions/0014-race-page.md), [ADR 0015](../decisions/0015-race-models-and-handling.md), [ADR 0016](../decisions/0016-race-nitro-and-lanes.md) and [ADR 0017](../decisions/0017-race-drift-and-whole-cars.md) have the reasons and measurements.

### Hammy and the chair

Hammy is a grumpy tricolor hamster and the office’s tech manager. He has a round body, puffy cheeks, a short muzzle, one brown and one black eye patch, a short black tail and a badge on a teal lanyard. His day follows the lighting in both views, and a push always ends with him back at whatever he was doing. [Watch him](evidence/readme/hammy.webp).

| Time | Hammy | Nudge | Spin | Flight |
| --- | --- | --- | --- | --- |
| 5 am to noon | Sleeps on his back, curls up or rests on his paws | Twitches and sleeps on | Wakes up dizzy, complains, flops back | Holds on, lands dizzy, complains, washes, flops back |
| Noon to 5 pm | Watches TV with a seed | Jumps, then complains | Dizzy, then complains | Holds on, lands dizzy, complains, washes |
| 5 pm to 5 am | Walks, runs and sprints around the rug, stopping to dig, sniff and wash | Freezes upright, runs on | Stops, stamps and squeaks | Hides under the desk, peeks out, complains |
| At work | Types and pushes the mouse on the desk | Glares, types on | Stamps on the keys | Hides behind the monitor, peeks out, complains |

In the morning and afternoon he sometimes moves to the couch for a little under a minute, to nap or watch TV. He jumps and complains when you fluff the pillows under him.

In the afternoon he looks up when the TV changes channel and glares at you while it is off. During longer breaks he twitches in his sleep, stretches, washes or dances along with a game.

In the evening Hammy follows a scent with his nose close to the rug. He fills his cheeks, takes shorter steps under the extra weight and pushes the seeds out one at a time at his hiding spot. Automatic office rounds wait until he finishes. You can still pet or move him at any time. [Blue Cross](https://www.bluecross.org.uk/advice/hamster/wellbeing-and-care/hamster-care) describes this use of cheek pouches to carry food back to a hoard.

On the next lap he revisits the same hiding place to dig. Between runs he listens, catches his breath and sometimes flattens himself on the rug. A morning nap includes a twitch of his ear and paw. Before starting another nap he gathers paper into a nest.

The office remembers recent pets, treats, interruptions, inspections and desk shifts until you reload. An afternoon scratch can lead to a rest on his belly. Feeding him replaces his next request for seeds with a quiet pause and a wash. These short memories only affect voluntary breaks. They never disable the controls.

Hammy walks on all fours, trots in diagonal pairs and bounds with his hind feet together. He rises onto his hind feet to sniff. His last stop on a lap is a stretch.

In Storybook, **Hammy → The hamster → Stride by stride** displays the 3D model and sprite at the same point in a stride. Choose a gait, then use the slider or frame buttons to check which paws touch the floor. Playback starts paused with reduced motion. **Office → The room → Sunbath** lets you replay his break in both views and compare the light at different times of day.

The walk takes its timing from [Hampton et al. (2011)](https://pmc.ncbi.nlm.nih.gov/articles/PMC3035808/) and the [underfoot footage](https://commons.wikimedia.org/wiki/File:Gait-of-healthy-Hamster.ogv). At 16 cm/s the healthy controls averaged about half a second per stride, with roughly three quarters spent on the ground. Their front paws tracked more narrowly than their hind paws. Hammy uses that rhythm and spacing in a stylized walk. The gait clock follows the distance traveled as he speeds up and slows down. Each paw rotates around the rug centre during contact. Short pivots at each end of a pause give him time to turn before rising. The 3D mesh interpolates between poses on straight paths and bends. It samples each landing and lift-off so interpolation keeps the paw planted until it leaves the ground. The 2D sheet has separate walking tracks for each bend, twelve directions and twelve frames per walking stride, including when he carries seeds.

The [first](https://commons.wikimedia.org/wiki/File:Dwarf_hamsters_running_on_disc.ogv) and [second](https://commons.wikimedia.org/wiki/File:Dwarf_hamsters_running_on_disc_2.ogv) overhead running clips informed the compact outline. The [cage footage](https://commons.wikimedia.org/wiki/File:Djungarian_hamster_in_a_cage.webm) shows shorter movements on bedding. These are visual references. In `hamster/model.js`, each paw’s reach and lift move the leg and the fur around its shoulder or hip together. The elbows fold back, the knees come forward and the toes tuck under. The chest and back respond to the steps. Sideways weight shifts remain for turning and following a scent.

**Room settings → Give seeds** brings Hammy into view. He takes a seed in both paws, packs it into one cheek and repeats on the other side. He pauses with a blank stare before washing each ear. **Call Hammy** starts with the stare and a double twitch of his nose. Put him on the floor to watch him groom, dig and scratch his cheek with a hind foot.

**Tap or click Hammy** for a scratch, even on the chair. He leans into it with little hearts and goes back to what he was doing. **Drag him** to the floor or an object. The label shows where he will land. Escape cancels a drag. **Room settings → Call Hammy** brings him back into reach. With keyboard focus on Hammy, Enter pets him and ↑ or ↓ sends him to another object in view.

**Room settings → Sunbathe** brings the window into view and seats Hammy in its light. At night the button says **Morning sunbath** and previews morning. You can also drag him to the window or the patch of sunlight on the rug. He folds his paws, closes his eyes, breathes slowly and stretches before going back. A plain tap on the window still changes the hour.

Hammy also makes rounds on his own. He raises a paw and gives you a job, then checks the object and waits. Try dropping him by the coffee, following his order and watching his face. Drop him on the keyboard for a shift, or on the couch to fluff the pillows. Moving him does not open pages or change switches. With reduced motion, you can place him yourself and his expressions are still pictures. `hamster/rounds.js` lists the stops and orders.

Work happens at random and at any time of day. The first automatic shift can start 20 seconds after the page opens, and later ones come a minute or more apart. For about 17 seconds he stamps across the keyboard and shoves the mouse with his whole body. The screens wake, the main monitor shows his code and ticket board, and its pointer follows the mouse.

When he is cross he puffs his cheeks, stamps and squeaks, then turns his nose up. Smoke and embers mark the launch, and dust marks the landing. Muting the room silences the chair and his squeaks. With reduced motion, he changes expression but nothing moves. He stays in one place on the rug in the evening and never goes to work.

`hamster/model.js` defines his body once, `hamster/mood.js` holds his poses and `hamster/routine.js` works out what he is doing and where. Both views and the tests read the same routine. The 3D room draws the model directly. After changing his body or a pose, run `pnpm sprites` to render the 2D sprite sheet and login portrait again. A unit test fails if either is out of date.

He is an original character. Keep him that way: do not add characters, names, sounds or artwork that belong to someone else, including fan art of them. His design is reserved. See the [notices](../../NOTICE.md#designs-made-by-code).

### Music

The room starts silent. Select **Unmute sound** to turn on effects and the startup chord, which lasts under two seconds. Select the headphones on their stand to play or pause **After Hours**. While the room is muted, their label says that playing turns sound on. **Mute sound** silences everything. The last choice is remembered on the device. Terminal speech has its own control and plays only after you open the companion. If your browser cannot start audio, you can retry and read the full reply.

On an iPad or iPhone, every office sound asks for the playback audio session, so silent mode does not hide it. This can interrupt audio from another app, and **Mute sound** releases it. Leaving the page or letting the device sleep pauses sound. The headphones then show as paused, and the next tap or key press brings back the music and the hum in a new audio context. The old one is not reused, because WebKit can report it as running while it stays silent ([bug 263627](https://bugs.webkit.org/show_bug.cgi?id=263627)). Hammy’s voice in Terminal does the same.

## Files

Most objects are drawn twice, once for each view. A change to how one looks usually needs both. The files at the top of the folder draw the 2D room and hold what the two views share. The files in `solid/` draw the 3D room.

| File in `apps/web/src/office/` | Role |
| --- | --- |
| `main.js`, `style.css` | The page. It creates each part below, says what selecting an object does, and handles the settings and shortcuts. |
| `daylight.js`, `stars.js` | The clock and the time of day, and the sky behind the room |
| `controls.js`, `pointer.js` | The focusable button over each object, and what a mouse or finger does |
| `entrance.js` | The way through the monitor to login and the desktop, and back |
| `appliances.js`, `computer.js`, `music.js` | What switches on and off: lamps, cooling, TV and door, the desk screens, and sound |
| `state.js`, `page.js` | Everything the room shows and what the parts of the page share, with types that `pnpm typecheck` checks, and the lookups of page elements |
| `scene.js`, `solid/scene.js` | The 2D room and the 3D room. `scene.js` opens the 3D one, or draws in 2D without WebGL 2. |
| `layout.js`, `view.js` | The floor plan, then framing, dragging and frame pace for both views |
| `pixel.js`, `solid/parts.js` | The drawing tools of each view |
| `trace.js`, `solid/outline.js` | The outline around the object that the pointer or keyboard is on |
| `room.js`, `solid/interior.js` | The floor, walls, window and what is outside |
| `desk.js`, `solid/workstation.js` | The desk and what stands on it. The 3D file also has the TV stand. |
| `decor.js`, `calendar.js` | The corkboard, clock, shelf and pegboard, and the date on the paper calendar |
| `lounge.js`, `solid/lounge.js` | The couch, plant, table, lamp, cabinet, bench, door, aircon and fan |
| `screens.js`, `gaming.js` | What the monitors show, and the TV stand, consoles and TV programs |
| `chair.js`, `solid/seat.js`, `push.js` | The chair, its launch, and the pushes that build up to it |
| `effects.js`, `solid/burst.js` | Smoke, dust and the signs over Hammy’s head |
| `sunlight.js`, `solid/lighting.js` | The beam through the window, and the 3D lights for each time of day |
| `cooling.js` | The rules of the aircon, fan and timer |
| `game.js`, `demo.js` | The PS4, and what it shows on the TV |
| `motion.js`, `base.css` | What the office and the race share: the motion choice and the basic styles |
| `race-page.js`, `arcade.js`, `gamepad.js`, `goals.js`, `radio.js`, `race.css`, `race.js`, `traffic.js`, `rules.js`, `dash.js`, `highway.js`, `gps.js`, `vehicles.js`, `mesh.js`, `skyway.js`, `roadside.js`, `tone.js`, `framebuffer.js` | The racing game. See [how it is built](#how-the-race-is-built). |
| `collection.js`, `cabinet.js` | The items in the hobby cabinet and its close-up |
| `objects.js`, `messages.js` | The name of each object, and its label and answer |
| `details.js`, `pins.js`, `scenery.js` | The notes beside an object, and the notes and snapshots on the corkboard |
| `beside.js` | Finds a free place beside an object |
| `guide.js`, `markers.js` | The tips for a first visit and the stars that point out objects |
| `icons.js`, `audio.js` | The button icons, and the music and sounds |
| `hamster/model.js`, `solid/plush.js` | Hammy’s body, and how the 3D room draws it |
| `hamster/mood.js`, `hamster/routine.js`, `hamster/rounds.js` | His poses, his day, and his stops and orders |
| `hamster/company.js`, `hamster/drag.js` | Where he goes and how he answers a visitor, and petting and dragging him |

A unit test fails when a script is missing from this table.
