# Contract: the page at `/city/`

## Address

| Address | Result |
| --- | --- |
| `/city/` | The saved city, or a new one with a random number |
| `/city/#city=4821` | City 4821 from its start. Asks first if another city is saved. |
| Anything else after `#` | Ignored, and never shown |

Only a whole number from 1 to 999,999 counts. The link does not hold answers, names or text.

## Controls

| Action | Keyboard | Touch and mouse |
| --- | --- | --- |
| Pause or go on | Space | Button |
| Live, Quick, Years | 1, 2, 3 | Buttons |
| Next event | N | Button |
| Look around | Arrows, + and − | Drag, pinch, wheel |
| Choose a district | Tab through the list | Tap it in the picture or the list |
| Why, chronicle, how it thinks | Buttons in the Tab order | Buttons |
| Close a panel | Escape | Button |

Single keys work only while the picture has the focus, so they don’t disturb screen readers or typing. Space presses a button when one has the focus.

## Text beside the picture

The canvas is hidden from assistive technology. The same facts are in the page: date, season, weather, stage, population and its change, districts, the open choice and the latest events. Important events are announced once. Small ones are not announced.

## Records in the browser

| Name | Holds |
| --- | --- |
| `portfolio.city.save.v1` | The city, saved each month, on a choice and when the page is hidden |
| `portfolio.city.options.v1` | Speed, 2D or 3D, motion, and whether the city decides alone |

Every read is checked before use. The desktop’s reset keeps both, as it does for the office, and the page has its own **Delete this city**.

## Limits

| What | Limit |
| --- | --- |
| Everything for the first moving picture, compressed | 350 KiB. To be confirmed in Milestone 1. |
| Story texts, loaded after that | 60 KiB for each part |
| Pictures a second | 30, then 20, then the 2D view, as on the wallpaper |
| Content policy | The same as the rest of the site |
