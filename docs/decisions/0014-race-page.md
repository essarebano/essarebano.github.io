# ADR 0014: The race has its own page

Status: Accepted on 1 January 2027 by the owner, after a prototype.

## Context

[ADR 0013](0013-race-in-ticks.md) made the race fast by holding the room still behind it. The race was still a window over the office:

- The browser kept blending the room, its labels and the window. That took most of the 16.7 ms between two pictures on a slow device, so the next phase had no time left for drifting, a cockpit or rivals in contact.
- The window had to leave room for the buttons of the office. At 1280 × 720 the road was 440 pixels wide.
- Nobody could share a link to the race.

Three ways to play the same race were measured in headless Chromium at 393 × 760, without a graphics card and with the processor slowed four times:

| | Window over the office | Full screen in the office page | Own page |
| --- | ---: | ---: | ---: |
| Work for each picture | 16 to 18 ms | 12 ms | 8 to 9 ms |
| Memory of the whole browser | 450 to 470 MB | 440 to 460 MB | 330 MB |

The first two columns come from the prototype and the last from the finished page. A phone has a graphics card, so its numbers will differ.

## Decision

- The race is `/race.html`. It shares no state with the office, only its art, sound and saved settings.
- The console comes first. One tap on the PS4 turns it on and the TV shows a demo. Two go through the TV, the way the main monitor leads to the computer. A keyboard needs no timed double press.
- The office fetches the page during the 0.9 second zoom. It hands over the time of day and whether music was playing in session storage, which is read once. Sound, volume and the best score are saved on the device.
- The way back is the browser’s own. Back, Escape and the cross use the same step in history, so the browser can bring the office back from memory.
- The best score counts only for the version of the rules it was driven under.
- On a screen wider than tall, the dashboard stands beside the road. At 1280 × 720 the road is now 860 pixels wide.

## Consequences

- The office no longer needs code for freezing the room, loading the controls or keeping a window clear of its buttons.
- A browser that cannot keep the office in memory starts it again on the way back, at the visitor’s own time of day.
- Browsers leave full screen whenever a page changes, so a visitor who wants it turns it on again in the office. The race has no button for it yet.
- On a slow connection the room comes back after four seconds and says that the race is still loading. The race opens when it arrives.
- Music stops at each door. It carries on in the car when the key turns, and waits for a tap on the headphones in the office.
- While the console is on, tapping the TV no longer changes the channel. The pegboard does, and turns the console off.
- Saves, menus and results of the next phase belong to this page, not to the office.
- A real phone, Safari and Firefox still need a check.
