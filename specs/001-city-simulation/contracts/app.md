# Contract: the City app

## Window

| What | Value |
| --- | --- |
| ID, which is also its link | `city`, so `/desktop.html#app=city` |
| Title | Project LM. The app’s own heading spells out Lungsod ng Maharlika. The ID stays `city`, so that links survive a new name. |
| First size and smallest size | 900 × 600 and 330 × 300 |
| On a phone | The whole screen, like the other apps |

| State | What it does |
| --- | --- |
| Open | Runs, and the wallpaper rests on its current picture |
| Minimized, or the tab is hidden | Pauses and draws nothing. The wallpaper moves again. |
| Closed | Saves, then releases the graphics, timers and listeners |
| Fails to load or to draw | Shows the desktop’s usual error with **Try again**. Other windows go on. |

## Shared link

`#app=city&city=4821` opens city 4821 from its start, and asks first if another city is saved. Only a whole number from 1 to 999,999 counts. Anything else follows the [desktop’s rule for unknown links](../../../docs/portfolio-os/ARCHITECTURE.md#links) and is never shown. Today that rule compares with a fixed list, so [links.ts](../../../apps/web/src/desktop/links.ts) needs a small, tested addition.

## Zoom

| Step | In view | People | Detail |
| --- | --- | --- | --- |
| City | All ten districts | Flows of dots | Blocks of buildings, main roads, smoke, water, crowds and marks for events |
| District | One or two | Small figures | Every building, vehicles, stalls |
| Street | A few blocks | Whole people who can be selected | Umbrellas, banners, signs and lines about people |

Zoom moves without gaps, and detail fades in between. Only the part in view gets people. Their number has a limit, about 400 as on the wallpaper today.

## Controls

| Action | Keyboard, while the picture has the focus | Touch and mouse |
| --- | --- | --- |
| Move | Arrows | Drag |
| Zoom | + and − | Pinch, wheel, buttons |
| Pause or go on | Space | Button |
| Live, Quick, Years | 1, 2, 3 | Buttons |
| Go to the latest event | N | Its note |
| Select | Tab through what is in view, then Enter | Tap |
| Close a panel | Escape | Button |

Single keys work only while the picture has the focus, so they don’t disturb the desktop, other apps or a screen reader.

Panels: **Conditions** for the dials, **Start something** for events, **Residents** for numbers and reasons, **Chronicle**, and **How this city thinks**. The controls come from `@portfolio/ui`.

## Text beside the picture

The canvas is hidden from assistive technology. The same facts are in the window: date and hour, conditions, population, events with their stage and place, and what people do about them, such as “Flood in the Riverbank. Half are leaving for the school, a third stay with their homes.” Large events are announced once. Small ones are not announced. During an outbreak, each district is listed as safe, struggling or lost, with its numbers.

Color never carries this alone. On the map, lost districts also go dark and struggling ones have a pattern.

## Records in the browser

| Name | Holds |
| --- | --- |
| `portfolio.city.save.v1` | The city, saved each shown day, on a change and when the app closes or hides |
| `portfolio.city.options.v1` | Speed, length of a day, held hour, view and motion |

Every read is checked before use. The app has its own **Delete this city**, and the desktop’s reset clears both.

## Limits

| What | Limit |
| --- | --- |
| The desktop before the app opens | No change to its 200 KiB budget |
| What the app adds up to its first moving picture, compressed | 300 KiB. Part of it is three.js, which the 3D wallpaper has often loaded already. To be confirmed in Milestone 1. |
| Story texts, loaded after that | 60 KiB for each part |
| Pictures a second | 30, then 20 with fewer shadows and people, then the simple map |
| Content policy | The same as the rest of the site |
