# Live wallpaper

The desktop shows pixel art of Makati from a high floor of an office building. The owner asked for it on 23 December 2026 to replace the coastal landscape. Since 25 December 2026 a [still picture](#still-pictures) of the same view stands behind the office login. Ayala Avenue runs across the middle, with a park and food stalls on one side and towers on the other. EDSA, the MRT station, the bus terminal and the mall are on the right. Behind them, a gated village faces a dense settlement across the avenue. The scene gathers real places into one view. The towers only resemble known ones and carry no names, and the train is raised so that it can be seen, although the real Ayala station is underground. The canvas is decorative and hidden from assistive technology.

![The 3D city wallpaper by day, with towers, a busy avenue, the MRT station, a park and a settlement](evidence/wallpaper/shapes-after.png)

## Styles

The Style setting switches between 3D, the default, and 2D. Both draw the same moment of the same city from one list of simple shapes. The desktop never waits for 3D. A device without a graphics card or a lost graphics context brings back the 2D picture. A browser that never reports its shaders as ready gets the 3D picture after eight seconds anyway. The 3D camera drifts slightly. The view looks north, so the sun rises on the right and sets on the left.

The owner asked for a smoother picture and correct low-poly shapes on 23 December 2026. Both views draw 30 pictures a second at an even pace. A device that falls behind first loses the shadows of people and vehicles, then drops to 20 pictures. If it still struggles right after the start, it gets the 2D view, which can drop to 20 and 12. The graphics card places every shape, skips what is out of view and keeps the shadows of the city until the sun moves. The 3D canvas shows directly, below the 2D one, which only covers it while one scene dissolves into another.

The gradient starts from Aqua Splash, PANTONE 14-4812, Pantone’s Color of the Year 2027. The code uses `#85ced1`, a widely listed match, because Pantone does not publish a hex value openly. The colors follow the same day and night cycle, local time or held hour, so only those two settings show with it. Moving between styles keeps the time of day in the cycle.

## Time and settings

A day lasts five minutes unless Settings makes it longer. Sunrise, morning, afternoon, sunset and evening each take a fifth of it. The light theme starts in the morning and the dark theme in the evening. Changing the theme sweeps the sky the short way to that time. With the Auto theme, that also happens at 5 AM and 5 PM.

The browser remembers these choices. A change dissolves into the new scene over 0.9 seconds. The choices are in `portfolio.wallpaper.options.v1` and the style is in `portfolio.wallpaper.view.v1`. See [persistence](ARCHITECTURE.md#persistence).

| Wallpaper setting | Choices, with the default first |
| --- | --- |
| Style | 3D pixel art, 2D pixel art or a plain pastel gradient |
| Time of day | Day and night cycle, the visitor’s local time, or one held part of the day. The city keeps moving at a held hour, without small encounters. Random events change every five minutes. The theme only moves the cycle. |
| Length of a day | 5, 10, 20 or 60 minutes, for the cycle only |
| Weather | Changing, clear, rain, or rain and flood |
| Event | Random, none or one event. In the cycle, a chosen event starts right away and comes back, with a rest between races and between repairs. |
| Streets | Busy or calm |
| Christmas decorations | In season, always or never |

## Wind and light

A gust travels east through the park. The flag, loose leaves and laundry follow it. In 3D the treetops bend with it while their cached shadows stay centered. Clouds cast moving shade that fades in rain and darkness. At night neighboring office windows light up or dim together. Short streaks beneath vehicle lamps follow the traffic on wet pavement and shrink as the puddles dry.

Both views use the wallpaper clock, so pausing the city also pauses these effects. The 2D view keeps its trees fixed and calculates shade by column and window light by group.

## Life on the street

| Hour | On the street |
| --- | --- |
| Sunrise | Sweepers, the first joggers, taho vendors and the coffee stall |
| Morning | Rush hour, students, office workers, picnics and builders at the crane |
| Afternoon | Umbrellas under the noon sun, the juice stand, shoppers, and joggers and picnics again once it cools |
| Sunset | Rush hour, students and office workers going home, barbecue and street food |
| Evening | Lit windows, billboards, headlights, busy sidewalks, basketball and videoke in the settlement |

A big event comes about every other day. Small encounters, such as a loose dog or a jeepney that breaks down, fill the days between. Each visit gets different people, vehicles and events.

| Event | What happens |
| --- | --- |
| Roadworks, three days | An overloaded truck cracks a slab and a bus breaks it. A crew closes the lane, drivers merge and a new slab stays behind. |
| Concert | Crews build a stage on the lawn in the morning. The show fills the evening. |
| Marathon | The start arch goes up in the afternoon. The race starts at midnight and closes the near lanes until after sunrise. |
| Fiesta | A parade with a band, dancers and giants closes the near lanes in the afternoon. |
| Car-Free Sunday | People walk, run and cycle on the avenue from 6:00 to 10:00. |
| Rain | Umbrellas and raincoats come out, some people run with a bag overhead, and puddles stay until they dry. |
| Heavy rain, about half of the showers | Water covers the avenue and closes the EDSA underpass until it drains. |
| Christmas season | Lanterns, a tree and carolers show from September to 10 January by the visitor’s clock. |

Traffic keeps to the right and never overlaps within a lane. Motorcycles squeeze between the lanes and wait at the front. In heavy traffic the lights only blink. Four enforcers let one lane at a time pour through the crossing, which Filipinos call *buhos*, and then let people cross. Some people push a dog in a baby stroller. A guard always patrols the lawn, so nobody flies a kite.

### The flood

The flood tells a story, which the owner chose on 23 December 2026. The underpass fills first. Once the water is deep, all traffic on EDSA stops in a long line on each side and enforcers put up barriers. The first car in line drives in anyway, floats and turns slowly while its driver waves from the roof under an umbrella. A truck backs up to the water, lays its hoses and pumps. On the avenue, traffic crawls, two people get out and push a car with a drowned engine, some walk barefoot with their shoes in one hand, and a few carry a friend. Riders wait under the railway. Children float on old tires beside the settlement while a grown-up watches. When the water is gone, the driver climbs back in and everyone leaves the way they came.

## Shapes

The shapes are few but right: `box`, `slope` for anything that narrows or leans, `bar` between two points, and round `tube` and `ball`. Wheels are round and stand on the road. People have a round head, shoulders wider than the waist, and legs and arms that swing from the hip and the shoulder. They turn step by step, and vehicles steer into the next lane.

## Arrivals and departures

People go where the city lets them. Each platform of the MRT has its own stairs, so passengers of the right track leave on the right and nobody walks over the tracks. From the street, the escalators in the mall lead up to the walkway. The way from one door to another goes around walls. A child walks with an adult, and the crane never swings its load over EDSA.

Nobody and nothing pops into view. The owner asked for this on 23 December 2026. People come out of a train, a bus, an office, the mall, a house or the edge of the picture, walk to where they are going and leave the same way. They bring what they need. A family carries a rolled blanket to a picnic, spreads it, sits down and eats, then packs before it leaves. Vendors push their carts in and open the awning. Crews place each cone and build each stage piece by piece, and their digger and mixer drive in through traffic. Lanes empty before an event takes them. A scene asks for a person with `person()` and draws that person’s things only once it returns true. `ease()` opens, unrolls and folds things over a few seconds. The first picture after a load shows everyone in place.

## Motion and power

With reduced motion, from the device or from **Settings → Motion**, the wallpaper shows one still picture for each theme, or for the chosen time and event. **Always animate** moves it even when the device asks for less motion. See [window motion](DESIGN.md#window-motion). The wallpaper also stops while the page is hidden or a full-size window covers it. See [Styles](#styles) for its pace.

## Still pictures

`still/` holds four pictures of the 2D view, for morning, day, sunset and night, between 33 and 45 KB each. The office shows one behind login, and the desktop shows it until the live 3D view is ready, so a visitor never sees an empty background. A visitor from the office arrives at the hour of the room. Any other visit starts at the visitor’s own time of day, unless the theme says otherwise.

Run `pnpm stills` after changing the city or its colors. A unit test draws them again and fails when they no longer match.

## Files

| File in `apps/web/src/desktop/` | Role |
| --- | --- |
| `Wallpaper.tsx` | Picks the 2D or 3D view and shows a still picture until it is ready |
| `wallpaper/player.ts` | Draws each picture, runs the clock, answers new settings and adapts the pace to the device |
| `Gradient.tsx`, `wallpaper/gradient.ts` | The pastel gradient and its colors for each hour |
| `still/` | One small picture for each part of the day |
| `wallpaper/options.ts` | The choices in Settings and their defaults |
| `wallpaper/calendar.ts` | Hours, events, weather, what the visitor chose and what it means for the street |
| `wallpaper/life.ts` | Traffic, enforcers and people in motion, without pictures |
| `wallpaper/crowd.ts`, `routes.ts` | Everyone on foot, the ways they take and the doors, trains and buses they use |
| `wallpaper/resident.ts` | The village car that stops at the gate and parks at home |
| `wallpaper/list.ts` | The shared list of shapes, lights and leaves |
| `wallpaper/makati.ts`, `homes.ts` | The city, the village and the settlement |
| `wallpaper/world.ts`, `events.ts`, `props.ts`, `people.ts`, `vehicles.ts` | Everything that moves or changes |
| `wallpaper/water.ts` | Rain, puddles, the flood and everyone who deals with it |
| `wallpaper/air.ts` | Wind shared by the flag, laundry and leaves. The 3D leaf shader follows the same timing. |
| `wallpaper/palette.ts`, `sky.ts` | Colors for each hour and the sky |
| `wallpaper/flat.ts`, `solid.ts` | The 2D picture and the 3D picture. Only `solid.ts` loads three.js. |

The wallpaper belongs to the desktop host. The window runtime knows nothing about it.

## Testing

Run `node --test tests/desktop/*.test.mjs` and `pnpm test tests/e2e/wallpaper.spec.ts tests/e2e/budget.spec.ts` after a change. The tests draw 3D in software, so check its speed on a real device. The budget test limits the code that 3D adds to 150 KiB, compressed with gzip.
