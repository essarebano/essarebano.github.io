# Design

One site with four settings. The office is a warm pixel-art room. Login and the desktop share a pixel landscape, with paper windows and dark ink borders. The professional pages are single paper sheets on dotted wallpaper. Terminal keeps its own dark palette and code font. The classic Macintosh System 6 and 7 inspired the window chrome. All artwork, icons and branding are original. Avoid decorative controls that do nothing.

## Foundation

[`tokens.css`](../../packages/ui/src/tokens.css) is the only place that sets shared colors, lettering, text sizes, spacing, borders and shadows. Office, desktop, Terminal and Storybook import it. The build copies it to `/tokens.css` for the static pages, and without the font faces to `/404-tokens.css` for the missing page, whose policy refuses fonts. `tests/ui/tokens.test.mjs` checks that every surface loads it and that the browser bar colors match it, and that no other stylesheet sets its own. Drawings are the exception: the office sky, the landscape, Hammy and Terminal’s themes.

| Palette | Used by | Character |
| --- | --- | --- |
| Paper and ink | Login, desktop, static pages, missing page | Cream paper and navy ink. The dark theme swaps to slate paper and cream ink. The static pages are always light. |
| Brand | Main actions and the logo | The office monitor’s yellow |
| Plum | The office | Dark plum controls with stepped corners. Notes and room settings are cream paper with plum ink. |
| Terminal | Inside the Terminal’s frame | Dracula by default. The other four themes are in `terminal.css`. |

Set a theme with `data-theme` on an element: `light`, `dark`, or `system` to follow the device. Standalone Terminal and the missing page use `system`. Borders and shadows are rebuilt in each theme.

### Lettering

Pixel lettering is for titles and labels. Everything people read at length uses the visitor’s system font, and Terminal uses Fira Code. The pixel font is Jersey 10, served from [`/fonts`](../../apps/web/public/fonts/) as a 4 KB Latin subset under its [Open Font License](../../apps/web/public/licenses/jersey-10.txt).

| Token | Size | Use |
| --- | --- | --- |
| `--lettering-s` | 16px | Labels, buttons and menus |
| `--lettering-m` | 32px | Section titles |
| `--lettering-l` | 48px | Page titles |

The clock on login is the one larger size, at 128, 96 or 64px. The font face scales Jersey 10 so that one design pixel is one CSS pixel at 16px. Only multiples of 16px keep its edges sharp, so use these tokens and nothing between. `tests/e2e/lettering.spec.ts` checks every visible label on each surface, and the contrast of lettering over the scenery. A resized system font of about the same width shows first, so late lettering moves nothing on common screen widths.

The subset was made from the Latin file of `@fontsource/jersey-10` 5.3.1 with fonttools. Run this again to add a character:

```sh
pyftsubset jersey-10-latin-400-normal.woff2 --flavor=woff2 --layout-features=mark --no-hinting --desubroutinize \
  --unicodes="U+20-7E,U+A0-FF,U+2013,U+2014,U+2018-201A,U+201C-201E,U+2022,U+2026,U+2039,U+203A,U+2212"
```

The missing page’s policy allows no font file. Its logo, name and “404” are drawn as inline shapes, and its heading and button use the system font.

### Frames and buttons

A frame is paper with a 2px ink border and a hard 4px shadow. Thinner rules divide the inside of a frame. Two button classes come with the tokens. `.action` is a plain ink outline. `.action-main` is the logo’s yellow with open pixel corners, and each screen has at most one.

### One logo

The yellow monitor from the office is the only logo. It stands beside the name at the top of every surface and leads back or explains where you are. The file is [`favicon.svg`](../../apps/web/public/favicon.svg), drawn on 16 pixels, so show it at 16, 32, 48 or 64px. The office draws the same picture from `icons.js`, and the missing page carries a copy.

## Principles

Every action has a keyboard path. Focus is always visible, and nothing traps it outside a modal dialog. The target is WCAG 2.2 AA: 4.5:1 text contrast in both themes, 44px touch targets and no sideways page scroll at 320px. Phones get a launcher and full-screen apps with Home and browser Back.

The desktop’s startup lasts at most a second, can be skipped at once and is skipped with reduced motion. It never delays the professional pages. Nothing plays sound until the visitor asks. The office stays muted until the visitor selects the speaker button or the headphones, then remembers the choice.

## Terminal and motion

The Terminal’s identity is its [globe banner](TERMINAL.md#the-welcome-banner), the version from package metadata, Fira Code with its license, and Dracula as the default of five themes. The banner replaced the original block-letter welcome on 22 December 2026 at the owner’s request. The transcript fills the window, with a shortcut strip and a status line below it. On its own page Terminal sits in a frame under the site header, which keeps the paper colors. It draws no window buttons there, because they would do nothing. Keep the editable prompt and touch command shortcuts usable inside a desktop window.

The requested cursor blinks at the focused insertion point. Preserve selection, editing in the middle of a line, IME composition and iPad input. Prefer the native caret when it supplies that behavior. Stop any authored blink on blur and show a steady indicator when reduced motion is enabled. D02 tests the boot bypass and direct-route bypass separately. Any decorative boot must be skippable from its first frame even while fonts load.

## Desktop

The launcher uses full-screen windows at widths up to 600 CSS pixels, or 820 with a coarse pointer. Short landscapes also qualify at up to 920 × 400, or 899 × 480 with a coarse pointer. Home and browser Back return to the launcher and keep minimized apps available. An open app has one bar, at most 56px high at the default text size and wrapping with larger text, with **Home**, a menu named after the app, **View** and **Commands**. The app’s menu holds **Close**, which clears the app’s session and asks first about unsaved text. About PortfolioOS and Portfolio are on the launcher. Bars, menus and content keep clear of `env(safe-area-inset-*)`. The desktop sizes to the visual viewport when a virtual keyboard reduces it and scrolls the focused control into view. When a layout change removes the focused control, the active window takes focus, or a launcher icon when none is open. An app first opened full screen gets its floating position when the screen has room for windows. Settings groups its controls into Appearance, Wallpaper, Windows and Data. The terminal uses the native input caret and CSS to keep it steady when reduced motion is active.

The icons are drawn on the logo’s 16-pixel grid and shown at 64px on the launcher and 32px in the taskbar. When a floating window opens, the bottom taskbar shows the same icons with the app names. Terminal uses the self-hosted Fira Code font under its [license](../../apps/web/public/fonts/Fira-Code-LICENSE.txt).

The monitor logo opens About PortfolioOS, with **Close all windows** and a same-tab link back to the office. The Portfolio menu and the quick links open Profile and Projects in their windows. The menu also has **Profile web page (new tab)** for people who want a plain page. A link that leaves the desktop says so, so drafts stay intact. Window lists open apps on larger screens and acts on the active one: move, resize, snap, maximize or restore. View changes the theme and, on larger screens, the window layout in two clicks, with a tick on the current choice. A filled mark indicates a running app, a hollow mark indicates a minimized app and the active app has a selected background, or a frame in a contrast theme. The desktop menu shows local time when space permits. The menu hides the date while the on-screen keyboard shrinks the viewport.

File explorer opens in the bundled project files, with **Project files** and **My files** to move between those and the visitor’s own. Its rows are buttons with an icon, a name, and a size or kind. Text editor fills its window. Ctrl or Cmd+S saves while its window has the keyboard and is left to the browser elsewhere. Closing a dirty editor, or opening another file over it, asks in a modal dialog. **Keep editing** has focus first, and Escape and Back keep the text. Minimizing, Home and **Show desktop** keep it without asking.

Each destination has one name everywhere: Profile and Projects, on icons, windows, menus, quick links, static pages and in Terminal. An empty desktop shows a **Start here** card beside or below the icons, with **View profile**, **See projects** and one line each about Terminal and Architecture. The card is part of the wallpaper. It is not a window, is never saved, and is inert while a window is open. On small screens the launcher footer keeps the quick links on one row and leaves out the taskbar, because the same icons are above it.

## Shared controls

Open `pnpm storybook` for the local catalog. After an approved Pages release the same examples are at `/storybook/`. It opens on an introduction. Foundations shows the colors, type, spacing, frames, motion, logo and icons. Switch the theme in the toolbar. The Tailwind v4 entry [styles.css](../../packages/ui/src/styles.css) maps the tokens to utilities. The host loads the tokens. Use paper with ink for controls, selected for the active app, hover for pointer feedback, focus for keyboard navigation and danger for destructive actions.  Tailwind utilities scan the UI source explicitly. Global Preflight is omitted to preserve existing web and Terminal styles.

| Component | Contract |
| --- | --- |
| WindowTitle | Active, inactive, maximized and compact frames, with pixel-drawn controls. Omit unavailable actions. Phones use the menu bar instead. |
| Menu | Native popover disclosure for links and commands. Tab traverses items. Escape dismisses it. |
| MenuOptions | One choice from a few inside a Menu. Toggle buttons in a labelled group. `aria-pressed` and a tick mark the current one. |
| AppNotice | Local feedback and recovery actions. Reserve alert for disruptive failures. |
| AppLoading | Indeterminate activity and a polite status while a code chunk is pending. The reduced-motion story shows the static state. |
| Button | Native button on the shared `.action` classes, 44px minimum height, explicit submit, neutral/primary/danger tones, disabled state and a native confirmation example |
| FieldRow | One visible label wrapping one native control |
| Icon | Decorative artwork on a 16-pixel grid. Show it at 32 or 64px. Supply the name through its surrounding action. |
| Shortcut | Launcher or taskbar button. The name is visible. Open, Focus, Restore and Minimize are for assistive technology. |

Import from `@portfolio/ui`. Keep each component and its typed stories together. Export the component in `src/index.ts` and test keyboard, disabled, dark theme and compact states in its consuming app. Keep storage and application logic in the web host. The pictograms in `packages/ui/src/Icon.tsx`, the live wallpaper and the landscape in `apps/web/src/desktop/coast.svg` are original work under the project copyright. Only the office login shows the landscape. It is a separate self-hosted file to satisfy CSP, and its fragments `#morning`, `#sunset` and `#night` change the palette.

Tiled windows use registry order, so switching focus leaves their positions stable. The last row fills available width. When minimums cannot fit, the active app uses the stage and the switcher remains available. Compact devices continue to use Home and browser Back. Switching to floating restores each window’s previously saved size and position, clamped to the viewport.

## Live wallpaper

The desktop shows pixel art of Makati from a high floor of an office building. The owner asked for it on 23 December 2026 to replace the coastal landscape, which stays behind the office login. Ayala Avenue runs across the middle, with a park and food stalls on one side and towers on the other. EDSA, the MRT station, the bus terminal and the mall are on the right. Behind them, a gated village faces a dense settlement across the avenue. The scene gathers real places into one view. The towers only resemble known ones and carry no names, and the train is raised so that it can be seen, although the real Ayala station is underground. The canvas is decorative and hidden from assistive technology.

The Style setting switches between 3D, the default, and 2D. Both draw the same moment of the same city from one list of simple shapes. The desktop never waits for 3D. A device without a graphics card or a lost graphics context brings back the 2D picture. The 3D camera drifts slightly. The view looks north, so the sun rises on the right and sets on the left.

The owner asked for a smoother picture and correct low-poly shapes on 23 December 2026. Both views draw 30 pictures a second at an even pace. A device that falls behind first loses the shadows of people and vehicles, then drops to 20 pictures. If it still struggles right after the start, it gets the 2D view, which can drop to 20 and 12. The graphics card places every shape, skips what is out of view and keeps the shadows of the city until the sun moves. The 3D canvas shows directly, below the 2D one, which only covers it while one scene dissolves into another.

A day lasts five minutes unless Settings makes it longer. Sunrise, morning, afternoon, sunset and evening each take a fifth of it. The light theme starts in the morning and the dark theme in the evening. Changing the theme sweeps the sky the short way to that time. With the Auto theme, that also happens at 5 AM and 5 PM.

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

## Command palette

**Commands** in the menu bar, or Ctrl or Cmd+K, opens a modal dialog with one search field. It lists each open window with its state, the other apps, theme, window layout, **Reduce motion** with its state, links and Architecture documents. **Reset this desktop…** opens Settings at that button and resets nothing itself. The window layout is left out on small screens. A result has every typed word in its group, name or note. The up and down arrows move the selection, Enter chooses it, and Escape, **Close** or a click outside closes the dialog. Focus returns to where it was, or moves to the window that was chosen.

The [palette](../../apps/web/src/desktop/Palette.tsx) follows the ARIA combobox and listbox pattern. Focus stays in the field, `aria-activedescendant` names the selection and a polite status gives the number of results. Links are real links, and those that leave say **(new tab)**. The button shows its shortcut where there is a mouse or trackpad, and only its icon at 860 pixels or less.

On a Mac, Ctrl+K in a text field keeps its usual meaning, so Cmd+K opens the palette there. Terminal does not use Ctrl+K. `?` is not a shortcut, because visitors type it in Terminal and in files, and single-key shortcuts can fire by accident with speech input. Nothing opens over another dialog.

## Theme

Auto is the default. It follows the [same hours as the office](../../apps/web/src/daytime.ts): light in the morning and afternoon, dark at sunset and night, so from 5 PM to 5 AM local time. Light and Dark are explicit choices and always win, including those saved before Auto existed. A light chosen in the office’s Room settings is a preview and is not carried over. While the desktop is open, Auto waits for the next period with one timer and checks again when the visitor returns.

[`first-paint.ts`](../../apps/web/src/desktop/first-paint.ts) sets the theme before the first paint. The build bundles it into a small blocking script, because the policy allows no inline script. It covers the loading screen, the browser’s `theme-color` and its scrollbars. The office fetches it with the other desktop files.

## Reset

**Reset this desktop…** in Settings opens a native modal dialog that lists what will be cleared: theme, wallpaper, motion and window layout, window positions, Terminal history, colors, sound and discoveries, and guest files. It also names unsaved text in Text editor when there is some. Cancel has focus first. Cancel and Escape change nothing. A confirmed reset closes every window and returns focus to the launcher without a reload. It does not run during a file operation, and it says so when the browser refuses to clear something. The office’s view, motion, sound and guest choices stay, because they belong to the room and have their own controls there.

## Placing and focusing windows

A new window cascades from the active one. [`placeWindow`](../../packages/runtime/src/geometry.ts) steps down one title bar and right 32 pixels, picks the position that hides the least of the other titles, and shortens the window when it would not fit. With five apps open at 1366×650, every title and Close button stays visible. With all seven, a title can be covered, and the taskbar still reaches its window. A position the visitor saved always wins.

The first window uses the app's own position on a laptop. On a portrait screen under 1200 pixels wide, windows take 90% of the width and 75% of the height. On taller portrait screens and from 1800 pixels wide, the first one opens in the centre.

| Input on a title | Result |
| --- | --- |
| Mouse click | Selects the window and returns the keyboard to the control last used in it. No panel. |
| Double-click | Maximizes, and again restores the earlier size and position |
| Drag to the left or right edge, or above the desktop | Snaps to that half or fills the desktop. An outline shows where before release. Moving away or Escape calls it off. |
| Tap, Enter or Space | Opens the move panel. **Move window…** and **Resize window…** in the Window menu open the same panels. |
| Arrow keys | Move the window by 16 pixels |

[`windowFocus.ts`](../../apps/web/src/desktop/windowFocus.ts) decides where focus goes when a window opens or comes forward: the control last used in it, then the control marked `data-initial-focus`, then the window itself. Terminal marks its prompt. An app that loads late takes focus only while its window still holds it. With a coarse pointer text fields are skipped, so the on-screen keyboard opens only on a tap. While the window itself has focus, Page Up, Page Down, Home, End, Space and the vertical arrows scroll its content.

A floating window resizes from every edge and corner. The mouse targets cover the 2-pixel border and 8 pixels outside it, so they stay clear of the title buttons and scrollbars. They are hidden from assistive technology and add no tab stops. The corner grip lies over the content. It is 24px for a mouse and 44px for touch, takes keyboard focus and answers to the arrow keys. A maximized window hides it. The opposite side stays fixed, and [`resizeBounds`](../../packages/runtime/src/geometry.ts) holds the window within its minimum size and the stage.

Snap has keyboard and touch equivalents in the Window menu: **Snap to left half**, **Snap to right half**, **Maximize window** and **Restore size**. A snapped window remembers its floating size and position. Dragging the title away brings that size back under the pointer. Resizing or moving it by keyboard makes it float from where it stands. Snaps are not saved, so after a reload the app opens at its last floating position. Tiled and full-screen layouts have no edge resize or snap.

A taskbar entry shows only the app name. Its accessible name starts with what a press does: Open, Focus, Restore or Minimize. Pressing the entry of the active app minimizes it. The second click of a double-click is ignored, so it cannot hide an app that the first click opened. The second press of any double-click leaves the keyboard in the window that the first one opened.

## Window motion

The [window runtime](../../packages/runtime/src/windows.ts) owns focus order, bounds and visibility. The host updates those immediately. The [motion hook](../../apps/web/src/desktop/useWindowMotion.ts) manages each mounted frame’s transient phase and one Web Animation. A second action takes over from the current visual bounds. Closing unmounts immediately. Session storage and saved geometry never contain animation state.

| Interaction | Feedback |
| --- | --- |
| Open | The launcher fades as the frame settles from 95% scale in 205 ms. A pending lazy import shows AppLoading. Content appears as soon as it is ready, with a 140 ms fade. |
| Move or resize | After 4 CSS pixels of travel, a deeper shadow signals pickup. Translation follows the pointer without easing. Release commits the clamped position. Escape, a cancelled pointer or a desktop that changes size puts the window back and saves nothing. [`useWindowGesture`](../../apps/web/src/desktop/useWindowGesture.ts) owns this. Resizing lays out content live. Arrow keys and the adjustment panel remain available. |
| Minimize | The frame becomes inert immediately. It shrinks toward the taskbar over 190 ms, then hides. Drafts and app instances stay mounted. |
| Restore | A floating window returns from the chosen shortcut over 235 ms. Compact screens use the shorter opening motion. |
| Snap, maximize, return to floating or tile | Translation and a 235 ms frame resize keep text and controls at their natural proportions. Resizing can trigger layout, so keep expensive work outside the frame’s render path. A snap starts from where the pointer let go. Layout changes apply at once while the pointer holds the window, and the outline does not animate. |
| Reduce motion | The system setting or **Settings → Motion → Reduce motion** cancels playback, including the loading loop. With no windows open, the taskbar says **Motion is off** when the system is the reason. **Always animate** is an explicit choice that overrides the system on the desktop, in the embedded Terminal and, unless its own Animations setting says otherwise, in the office. The loading loop still follows the system. Focus, selection, the activity label and pressed states stay visible. |

Run `pnpm build:web` and `pnpm exec playwright test tests/e2e/motion.spec.ts`. The tests pause native playback for interruption and geometry checks and use normal playback for drag, loading and tile recovery. For manual review, reverse maximize mid-flight, drag to the stage edge, minimize a draft, restore from the taskbar, then repeat with Reduce motion. Check Home on a phone and the keyboard shortcut path on a physical tablet. Emulation alone cannot establish display smoothness or touch latency.
