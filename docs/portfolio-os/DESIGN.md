# Design specification
Classic Macintosh System 6/7 inspiration, original icons and branding. Grayscale, restrained accent, crisp borders, bitmap-inspired headings and legible body fonts. CSS tokens for colors, spacing, typography, focus, borders and window chrome; CSS Modules proposed. Avoid decorative fake controls.

Desktop: global contextual menu, launcher, visible running-app switcher, window title and controls. Floating default; optional tiling with deterministic layout and minimum sizes. Preserve floating bounds when switching modes. Keyboard alternatives for drag/resize and window switching; no focus traps outside modal dialogs. Mobile: launcher and fullscreen app, accessible home/back, safe-area and virtual keyboard handling. No horizontal page overflow.

Boot: proposed maximum 1 second decorative animation, immediately skippable, reduced-motion bypass; never blocks direct professional routes. No sound by default. Settings: theme, motion, layout and local data reset with confirmation. WCAG 2.2 AA target; contrast, visible focus, semantic controls, touch targets, screen reader announcements and zoom tested. Original design assets and licensing documented. Final palette and icon set pending.

## Terminal and motion

The Terminal’s identity is its [globe banner](TERMINAL.md#the-welcome-banner), the version from package metadata, Fira Code with its license, and Dracula as the default of five themes. The banner replaced the original block-letter welcome on 22 December 2026 at the owner’s request. The transcript fills the window, with a shortcut strip and a status line below it. Avoid decorative window controls. The desktop’s System 6/7-inspired chrome has a separate, still-open visual decision. Keep the terminal’s editable prompt and touch command shortcuts usable within that chrome.

The requested cursor blinks at the focused insertion point. Preserve selection, editing in the middle of a line, IME composition and iPad input. Prefer the native caret when it supplies that behavior. Stop any authored blink on blur and show a steady indicator when reduced motion is enabled. The splash cursor alone does not satisfy the terminal requirement. D02 tests the boot bypass and direct-route bypass separately. Any decorative boot must be skippable from its first frame even while fonts load.

## First window implementation

The internal desktop at `/desktop.html` uses system UI type, grayscale window controls and a keyboard focus ring. The stippled workspace, terminal icon and window chrome are original CSS and text covered by the repository copyright. Terminal uses its bundled [Fira Code font license](../../apps/web/public/fonts/Fira-Code-LICENSE.txt) and Dracula colors. Window opening motion follows the reduced-motion preference.


The launcher uses full-screen windows at widths up to 600 CSS pixels, or 820 with a coarse pointer. Short landscapes also qualify at up to 920 × 400, or 899 × 480 with a coarse pointer. Home and browser Back return to the launcher and keep minimized apps available. The desktop sizes to the visual viewport when a virtual keyboard reduces it and scrolls the focused control into view. Settings exposes light and dark desktop chrome and a reduce-motion toggle. The terminal uses the native input caret and CSS to keep it steady when reduced motion is active.

The desktop launcher icons are drawn on a 32-unit SVG grid. When a floating window opens, the bottom taskbar shows the same icons with labels for opening, focusing or restoring apps. Terminal continues to use the self-hosted Fira Code font and its bundled license.

The computer mark opens About PortfolioOS, with a same-tab link back to the office. The Portfolio menu labels each destination as opening in a new tab so visitors can return to a running desktop with their drafts intact. Quick links on an empty desktop open in the same tab. Window lists open apps on larger screens. A filled mark indicates a running app, a hollow mark indicates a minimized app and the active app has a selected background. The desktop menu shows local time when space permits. The menu hides the date while the on-screen keyboard shrinks the viewport. File explorer and Text editor are hidden from the launcher and taskbar.

## Shared controls

Open `pnpm storybook` for the local catalog. After an approved Pages release the same examples are at `/storybook/`. Start with Foundations → Colors and switch the toolbar theme. The Tailwind v4 entry [styles.css](../../packages/ui/src/styles.css) maps semantic colors to CSS custom properties. Use paper with ink for controls, selected for the active app, hover for pointer feedback, focus for keyboard navigation and danger for destructive actions. The Terminal keeps its own Dracula accent. Tailwind utilities scan the UI source explicitly. Global Preflight is omitted to preserve existing web and Terminal styles.

| Component | Contract |
| --- | --- |
| WindowTitle | Active, inactive, maximized and compact frames. Omit unavailable actions. |
| Menu | Native popover disclosure for links and commands. Tab traverses items. Escape dismisses it. |
| AppNotice | Local feedback and recovery actions. Reserve alert for disruptive failures. |
| AppLoading | Indeterminate activity and a polite status while a code chunk is pending. The reduced-motion story shows the static state. |
| Button | Native button, 44px minimum height, explicit submit, neutral/primary/danger tones, disabled state and a native confirmation example |
| FieldRow | One visible label wrapping one native control |
| Icon | Decorative 32-unit SVG artwork. Supply the name through its surrounding action. |
| Shortcut | Launcher or taskbar button. Open, Focus and Restore remain accessible at narrow widths. |

Import from `@portfolio/ui`. Keep each component and its typed stories together. Export the component in `src/index.ts` and test keyboard, disabled, dark theme and compact states in its consuming app. Keep storage and application logic in the web host. The pictograms in `packages/ui/src/Icon.tsx` and the wallpaper are original work under the project copyright.

Tiled windows use registry order, so switching focus leaves their positions stable. The last row fills available width. When minimums cannot fit, the active app uses the stage and the switcher remains available. Compact devices continue to use Home and browser Back. Switching to floating restores each window’s previously saved size and position, clamped to the viewport.

## Live wallpaper

The desktop shows pixel art of Makati from a high floor of an office building. The owner asked for it on 23 December 2026 to replace the coastal landscape. Ayala Avenue runs across the middle, with a park and food stalls on one side and towers on the other. EDSA, the MRT station, the bus terminal and the mall are on the right. Behind them, a gated village faces a dense settlement across the avenue. The scene gathers real places into one view. The towers only resemble known ones and carry no names, and the train is raised so that it can be seen, although the real Ayala station is underground. The canvas is decorative and hidden from assistive technology.

The Style setting switches between 3D, the default, and 2D. Both draw the same moment of the same city from one list of simple shapes. The desktop never waits for 3D. A device without a graphics card or a lost graphics context brings back the 2D picture. The 3D camera drifts slightly. The view looks north, so the sun rises on the right and sets on the left.

The owner asked for a smoother picture and correct low-poly shapes on 23 December 2026. Both views draw 30 pictures a second at an even pace. A device that falls behind first loses the shadows of people and vehicles, then drops to 20 pictures. If it still struggles right after the start, it gets the 2D view, which can drop to 20 and 12. The graphics card places every shape, skips what is out of view and keeps the shadows of the city until the sun moves. The 3D canvas shows directly, below the 2D one, which only covers it while one scene dissolves into another.

A day lasts five minutes unless Settings makes it longer. Sunrise, morning, afternoon, sunset and evening each take a fifth of it. The light theme starts in the morning and the dark theme in the evening. Changing the theme sweeps the sky the short way to that time.

The browser remembers these choices. A change dissolves into the new scene over 0.9 seconds.

| Wallpaper setting | Choices, with the default first |
| --- | --- |
| Style | 3D pixel art, 2D pixel art or a plain pastel gradient |
| Time of day | Day and night cycle, the visitor’s local time, or one held part of the day. The city keeps moving at a held hour, without small encounters. Random events change every five minutes. The theme only moves the cycle. |
| Length of a day | 5, 10, 20 or 60 minutes, for the cycle only |
| Weather | Changing, clear, rain, or rain and flood |
| Event | Random, none or one event. In the cycle, a chosen event starts right away and comes back, with a rest between races and between repairs. |
| Streets | Busy or calm |
| Christmas decorations | In season, always or never |

The gradient starts from Aqua Splash, PANTONE 14-4812, Pantone’s Color of the Year 2027. The code uses `#85ced1`, a widely listed match, because Pantone does not publish a hex value openly. The colors follow the same day and night cycle, local time or held hour, so only those two settings show with it. Moving between styles keeps the time of day in the cycle.

| Hour | On the street |
| --- | --- |
| Sunrise | Sweepers, the first joggers, taho vendors and the coffee stall |
| Morning | Rush hour, students, office workers, picnics and builders at the crane |
| Afternoon | Umbrellas under the noon sun, the juice stand, shoppers, and joggers and picnics again once it cools |
| Sunset | Rush hour, students and office workers going home, barbecue and street food |
| Evening | Lit windows, billboards, headlights, busy sidewalks, basketball and videoke in the settlement |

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

A big event comes about every other day. Small encounters, such as a loose dog or a jeepney that breaks down, fill the days between. Each visit gets different people, vehicles and events.

Traffic keeps to the right and never overlaps within a lane. Motorcycles squeeze between the lanes and wait at the front. In heavy traffic the lights only blink. Four enforcers let one lane at a time pour through the crossing, which Filipinos call *buhos*, and then let people cross. Some people push a dog in a baby stroller. A guard always patrols the lawn, so nobody flies a kite.

The flood tells a story, which the owner chose on 23 December 2026. The underpass fills first. Once the water is deep, all traffic on EDSA stops in a long line on each side and enforcers put up barriers. The first car in line drives in anyway, floats and turns slowly while its driver waves from the roof under an umbrella. A truck backs up to the water, lays its hoses and pumps. On the avenue, traffic crawls, two people get out and push a car with a drowned engine, some walk barefoot with their shoes in one hand, and a few carry a friend. Riders wait under the railway. Children float on old tires beside the settlement while a grown-up watches. When the water is gone, the driver climbs back in and everyone leaves the way they came.

The shapes are few but right: `box`, `slope` for anything that narrows or leans, `bar` between two points, and round `tube` and `ball`. Wheels are round and stand on the road. People have a round head, shoulders wider than the waist, and legs and arms that swing from the hip and the shoulder. They turn step by step, and vehicles steer into the next lane.

People go where the city lets them. Each platform of the MRT has its own stairs, so passengers of the right track leave on the right and nobody walks over the tracks. From the street, the escalators in the mall lead up to the walkway. The way from one door to another goes around walls. A child walks with an adult, and the crane never swings its load over EDSA.

Nobody and nothing pops into view. The owner asked for this on 23 December 2026. People come out of a train, a bus, an office, the mall, a house or the edge of the picture, walk to where they are going and leave the same way. They bring what they need. A family carries a rolled blanket to a picnic, spreads it, sits down and eats, then packs before it leaves. Vendors push their carts in and open the awning. Crews place each cone and build each stage piece by piece, and their digger and mixer drive in through traffic. Lanes empty before an event takes them. A scene asks for a person with `person()` and draws that person’s things only once it returns true. `ease()` opens, unrolls and folds things over a few seconds. The first picture after a load shows everyone in place.

| File in `apps/web/src/desktop/` | Role |
| --- | --- |
| `Wallpaper.tsx` | Runs the clock, picks the 2D or 3D view and adapts the pace to the device |
| `Gradient.tsx`, `wallpaper/gradient.ts` | The pastel gradient and its colors for each hour |
| `wallpaper/options.ts` | The choices in Settings and their defaults |
| `wallpaper/calendar.ts` | Hours, events, weather, what the visitor chose and what it means for the street |
| `wallpaper/life.ts` | Traffic, enforcers and people in motion, without pictures |
| `wallpaper/crowd.ts`, `routes.ts` | Everyone on foot, the ways they take and the doors, trains and buses they use |
| `wallpaper/resident.ts` | The village car that stops at the gate and parks at home |
| `wallpaper/list.ts` | The shared list of shapes, lights and leaves |
| `wallpaper/makati.ts`, `homes.ts` | The city, the village and the settlement |
| `wallpaper/world.ts`, `events.ts`, `props.ts`, `people.ts`, `vehicles.ts` | Everything that moves or changes |
| `wallpaper/water.ts` | Rain, puddles, the flood and everyone who deals with it |
| `wallpaper/palette.ts`, `sky.ts` | Colors for each hour and the sky |
| `wallpaper/flat.ts`, `solid.ts` | The 2D picture and the 3D picture. Only `solid.ts` loads three.js. |

Reduce motion shows one still picture for each theme, or for the chosen time and event. The wallpaper also stops while the page is hidden or a full-size window covers it. Run `node --test tests/desktop/*.test.mjs` and `pnpm test tests/e2e/wallpaper.spec.ts tests/e2e/budget.spec.ts` after a change. The tests draw 3D in software, so check its speed on a real device.

## Window motion

The [window runtime](../../packages/runtime/src/windows.ts) owns focus order, bounds and visibility. The host updates those immediately. The [motion hook](../../apps/web/src/desktop/useWindowMotion.ts) manages each mounted frame’s transient phase and one Web Animation. A second action takes over from the current visual bounds. Closing unmounts immediately. Session storage and saved geometry never contain animation state.

| Interaction | Feedback |
| --- | --- |
| Open | The launcher fades as the frame settles from 95% scale in 205 ms. A pending lazy import shows AppLoading. Content appears as soon as it is ready, with a 140 ms fade. |
| Move or resize | After 4 CSS pixels of travel, a raised shadow signals pickup. Translation follows the pointer without easing. Release commits the clamped position. Resizing lays out content live. Arrow keys and the adjustment panel remain available. |
| Minimize | The frame becomes inert immediately. It shrinks toward the taskbar over 190 ms, then hides. Drafts and app instances stay mounted. |
| Restore | A floating window returns from the chosen shortcut over 235 ms. Compact screens use the shorter opening motion. |
| Maximize, return to floating or tile | Translation and a 235 ms frame resize keep text and controls at their natural proportions. Resizing can trigger layout, so keep expensive work outside the frame’s render path. |
| Reduce motion | The system setting or **Settings → Motion → Reduce motion** cancels playback, including the loading loop. The taskbar says **Motion is off** when the system is the reason. **Always animate** is an explicit choice that overrides the system on the desktop, in the embedded Terminal and, unless its own Animations setting says otherwise, in the office. The loading loop still follows the system. Focus, selection, the activity label and pressed states stay visible. |

Run `pnpm build:web` and `pnpm exec playwright test tests/e2e/motion.spec.ts`. The tests pause native playback for interruption and geometry checks and use normal playback for drag, loading and tile recovery. For manual review, reverse maximize mid-flight, drag to the stage edge, minimize a draft, restore from the taskbar, then repeat with Reduce motion. Check Home on a phone and the keyboard shortcut path on a physical tablet. Emulation alone cannot establish display smoothness or touch latency.
