# Design

One site with four settings. The office is a warm pixel-art room. Login and the desktop share a pixel view of Makati, with paper windows and dark ink borders. The professional pages are single paper sheets on dotted wallpaper. Terminal keeps its own dark palette and code font. The classic Macintosh System 6 and 7 inspired the window chrome. All artwork, icons and branding are original, except the [logos of tools](#tool-logos) in Skills. Avoid decorative controls that do nothing.

## Foundation

[`tokens.css`](../../packages/ui/src/tokens.css) is the only place that sets shared colors and numbers: lettering, text sizes, spacing, sizes, lines, opacity, timing, layers and shadows. Office, desktop, Terminal and Storybook import it. The build copies it to `/tokens.css` for the static pages, and without the font faces to `/404-tokens.css` for the missing page, whose policy refuses fonts. `tests/ui/tokens.test.mjs` checks that every surface loads it, that the browser bar colors match it and that every stylesheet follows [the token rule](#the-token-rule).

| Palette | Used by | Character |
| --- | --- | --- |
| Paper and ink | Login, desktop, static pages, missing page | Cream paper and navy ink. The dark theme swaps to slate paper and cream ink. The static pages are always light. |
| Brand | Main actions and the logo | The office monitor’s yellow |
| Plum | The office | Dark plum controls with stepped corners. Notes and room settings are cream paper with plum ink. |
| Terminal | Inside the Terminal’s frame | Dracula by default. The other four themes are in `terminal.css`. |

Set a theme with `data-theme` on an element: `light`, `dark`, or `system` to follow the device. Standalone Terminal and the missing page use `system`. Borders and shadows are rebuilt in each theme.

### The token rule

A shared value is written once, in `tokens.css`. Everywhere else uses its name, as in `padding: var(--space-3)`. `pnpm check` fails on a loose value and names the token to use.

| Value | Tokens |
| --- | --- |
| Colors | The palettes above |
| Padding, margins and gaps | `--space-0-5`, `1`, `1-5`, `2`, `2-5`, `3`, `4`, `5`, `6`, `8`, `10` and `12`. The number counts units of 4px, so `--space-3` is 12px. |
| Icons and rows | `--size-s` 24px, `--size-m` 32px, `--size-target` 44px and `--size-l` 48px |
| Borders, focus rings and corners | `--line-1` to `--line-3`, `--border`, `--hairline`, `--radius` and `--radius-round` |
| Text | `--lettering-*`, `--type-*`, `--leading-s` 1.4, `--leading-m` 1.5 and `--weight-*` |
| Shadows and the dotted wallpaper | `--shadow-small`, `--shadow`, `--shadow-lifted` and `--dots` |
| Opacity | `--opacity-off` and `--opacity-hint` |
| Timing | `--motion-fast`, `--motion`, `--motion-slow`, `--motion-loop` and `--motion-late` |
| Layers in the office | `--layer-tip`, `--layer-note`, `--layer-game` and `--layer-menu` |

- Pick the nearest step before you add a token. Add one only for a value that several places share, with its story in Foundations.
- Spacing grows with the visitor’s text size. The office sets `--unit` to `4px`, because the room is drawn in whole pixels.
- A number that belongs to one piece gets a name on that piece, as in `--tight: 6px`. Widths, heights and positions of one piece can stay plain, unless a size token has the same value. Screen widths in `@media` stay plain too, because CSS allows no variables there. So do `%`, `ch`, `em` and viewport units in spacing, which follow something else.
- Drawings keep palettes of their own: the office sky, the landscape, Hammy and Terminal’s themes name each color beside the drawing. Pictures drawn by code, such as the room and Makati, keep their colors in the script that draws them.
- Window motion has its timing in [`useWindowMotion.ts`](../../apps/web/src/desktop/useWindowMotion.ts), because a script plays it.

[`token-rule.mjs`](../../tests/ui/token-rule.mjs) holds the rule. It finds new stylesheets by itself. It also reports a name that neither the stylesheet nor `tokens.css` sets, which CSS would ignore.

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

The yellow monitor from the office is the site’s only logo. It stands beside the name at the top of every surface and leads back or explains where you are. The file is [`favicon.svg`](../../apps/web/public/favicon.svg), drawn on 16 pixels, so show it at 16, 32, 48 or 64px. The office draws the same picture from `icons.js`, and the missing page carries a copy.

### Tool logos

Each tool shows its real logo in its own colors, so visitors can find a name at a glance. The owner chose real logos on 28 December 2026. A tool is a pill with an 18px logo. On a project it is a smaller tag without a border and with a 16px logo. Pills stay light in the dark theme, and logos keep a light tile in contrast themes, because many logos are nearly black. The name always stands beside it, so the logo is decoration for screen readers. A tool without a free logo shows only its name. Pills follow each other like words, so short names leave no gaps.

## Principles

Every action has a keyboard path. Focus is always visible, and nothing traps it outside a modal dialog. The target is WCAG 2.2 AA: 4.5:1 text contrast in both themes, 44px touch targets and no sideways page scroll at 320px. Phones get a launcher and full-screen apps with Home and browser Back.

The desktop’s startup lasts at most a second, can be skipped at once and is skipped with reduced motion. It never delays the professional pages. Nothing plays sound until the visitor asks. The office stays muted until the visitor selects the speaker button or the headphones, then remembers the choice. The [notices](../../NOTICE.md) record who owns each asset.

## Terminal and motion

The Terminal’s identity is its [globe banner](TERMINAL.md#the-welcome-banner), the version from package metadata, Fira Code with its license, and Dracula as the default of five themes. The banner replaced the original block-letter welcome on 22 December 2026 at the owner’s request. The transcript fills the window, with a shortcut strip and a status line below it. On its own page Terminal sits in a frame under the site header, which keeps the paper colors. It draws no window buttons there, because they would do nothing. Keep the editable prompt and touch command shortcuts usable inside a desktop window.

The requested cursor blinks at the focused insertion point. Preserve selection, editing in the middle of a line, IME composition and iPad input. Prefer the native caret when it supplies that behavior. Stop any authored blink on blur and show a steady indicator when reduced motion is enabled. D02 tests the boot bypass and direct-route bypass separately. Any decorative boot must be skippable from its first frame even while fonts load.

## Desktop and phone layout

The launcher uses full-screen windows at widths up to 600 CSS pixels, or 820 with a coarse pointer. Short landscapes also qualify at up to 920 × 400, or 899 × 480 with a coarse pointer. Home and browser Back return to the launcher and keep minimized apps available. An open app has one bar, at most 56px high at the default text size and wrapping with larger text, with **Home**, a menu named after the app, **View** and **Commands**. The app’s menu holds **Close**, which clears the app’s session and asks first about unsaved text. About Portfolio OS and Portfolio are on the launcher. Bars, menus and content keep clear of `env(safe-area-inset-*)`. The desktop sizes to the visual viewport when a virtual keyboard reduces it and scrolls the focused control into view. When a layout change removes the focused control, the active window takes focus, or a launcher icon when none is open. An app first opened full screen gets its floating position when the screen has room for windows. Settings groups its controls into Appearance, Wallpaper, Windows and Data. The terminal uses the native input caret and CSS to keep it steady when reduced motion is active.

The icons are drawn on the logo’s 16-pixel grid and shown at 64px on the launcher and 32px in the taskbar. When a floating window opens, the bottom taskbar shows the same icons with the app names. Terminal uses the self-hosted Fira Code font under its [license](../../apps/web/public/fonts/Fira-Code-LICENSE.txt).

The monitor logo opens About Portfolio OS, with **Close all windows** and a same-tab link back to the office. The Portfolio menu and the quick links open Profile and Projects in their windows. Both open GitHub. The menu also starts an email and opens LinkedIn, and has **Profile web page (new tab)** for people who want a plain page. A link that leaves the desktop says so, so drafts stay intact. Window lists open apps on larger screens and acts on the active one: move, resize, snap, maximize or restore. View changes the theme and, on larger screens, the window layout in two clicks, with a tick on the current choice. A filled mark indicates a running app, a hollow mark indicates a minimized app and the active app has a selected background, or a frame in a contrast theme. The desktop menu shows local time when space permits. The menu hides the date while the on-screen keyboard shrinks the viewport.

File explorer opens in the bundled project files, with **Project files** and **My files** to move between those and the visitor’s own. Its rows are buttons with an icon, a name, and a size or kind. Text editor fills its window. Ctrl or Cmd+S saves while its window has the keyboard and is left to the browser elsewhere. Closing a dirty editor, or opening another file over it, asks in a modal dialog. **Keep editing** has focus first, and Escape and Back keep the text. Minimizing, Home and **Show desktop** keep it without asking.

Each destination has one name everywhere: Profile and Projects, on icons, windows, menus, quick links, static pages and in Terminal. An empty desktop shows a **Start here** card beside or below the icons, with **View profile**, **See projects** and one line each about Terminal and Architecture. The card is part of the wallpaper. It is not a window, is never saved, and is inert while a window is open. On small screens the card comes above the apps. On small screens the launcher footer keeps the quick links on one row and leaves out the taskbar, because the same icons are above it.

### First-visit tips

With a first window open, a small note on the wallpaper gives one tip about snapping and then one about **Commands**. It lies below every window, takes no focus and goes away for good once both are done or it is closed. Phones and tiled layouts do not show it. Resetting the desktop brings it back.

### Profile and Projects

The profile is one narrow column that reads like a hello, not like a CV. In order: initials in a circle until there is a photo, a greeting, **Send me an email** and **Try my desktop**, the tech stack, projects and **Get in touch**. It names no employer or date. Keep it short: the main tools show, and the rest folds open under **See everything I’ve used**, which works without a script and prints in full.

Hammy stands under the tech stack with one line that leads to Terminal. The link doesn’t promise him there, because visitors still find him through his postcard. A project card shows a small picture, one sentence and its tools, and the whole card opens the project. The contact section lists only available links. In the desktop window the same page opens Projects and Terminal in place and leaves out **Try my desktop**.

### Very large screens

At 3000 × 1600 CSS pixels and more, which means an unscaled 4K monitor or a TV, the root text size doubles and new windows with it. See [Devices](DEVICES.md).

## Art catalog

Hammy, the office, Makati, the Terminal drawings, the apps and the portfolio pages have their own sections in Storybook. Their stories live in [`apps/web/src/workshop/`](../../apps/web/src/workshop/) and call the site’s own drawing code, so a change to a piece shows in both. Each `*.stories.tsx` has an `.mdx` page beside it with the explanation.

- Add an office object to `pieces.js` and to the list of one `office-*.stories.tsx` page.
- Types in `city.tsx` and `terminal-art.stories.tsx` ask for a name when the city gets a new vehicle, role, pose, stall or surprise, or Terminal gets a new mood. Other lists come from the site itself.
- `tests/workshop/catalog.test.mjs` fails when an object, component, picture or page of text is missing, or when a story gives away what visitors should find in Terminal. The Storybook build stops when a story reaches saved data through any import.
- Add a small part of the desktop to `DesktopParts.tsx` or `DesktopBars.tsx`, not to `main.tsx`. The host reads saved data, so nothing inside it can have a story.
- The same test reads the types of each exported component. It fails when no story passes one of its props, or when stories only turn the prop off, also through a sample component around it. It cannot tell which values a sample computes. Exceptions are listed there with a reason. A prop of a shared control also needs a comment, which Storybook shows in its table.
- 3D runs only while it is on screen. A turntable starts still, and reduced motion holds every drawing on one frame.

## Shared controls

Open `pnpm storybook` for the local catalog. After an approved Pages release the same examples are at `/storybook/`. It opens on an introduction. Foundations shows the colors, type, spacing, sizes, lines, frames, motion, logo and icons. Switch the theme in the toolbar. The Tailwind v4 entry [styles.css](../../packages/ui/src/styles.css) maps the tokens to utilities. The host loads the tokens. Use paper with ink for controls, selected for the active app, hover for pointer feedback, focus for keyboard navigation and danger for destructive actions.  Tailwind utilities scan the UI source explicitly. Global Preflight is omitted to preserve existing web and Terminal styles.

| Component | Contract |
| --- | --- |
| WindowTitle | Active, inactive, maximized, tiled and compact frames, with pixel-drawn controls. Omit unavailable actions. Phones use the menu bar instead. |
| Menu | Native popover disclosure for links and commands. Tab traverses items. Escape dismisses it. |
| MenuOptions | One choice from a few inside a Menu. Toggle buttons in a labelled group. `aria-pressed` and a tick mark the current one. |
| AppNotice | Local feedback and recovery actions. Reserve alert for disruptive failures. |
| AppLoading | Indeterminate activity and a polite status while a code chunk is pending. The reduced-motion story shows the static state. |
| Button | Native button on the shared `.action` classes, 44px minimum height, explicit submit, neutral/primary/danger tones, disabled state and a native confirmation example |
| FieldRow | One visible label wrapping one native control |
| Icon | Decorative artwork on a 16-pixel grid. Show it at 32 or 64px. Supply the name through its surrounding action. |
| Shortcut | Launcher or taskbar button. The name is visible. Open, Focus, Restore and Minimize are for assistive technology. |

Import from `@portfolio/ui`. Keep each component and its typed stories together. Export the component in `src/index.ts` and test keyboard, disabled, dark theme and compact states in its consuming app. Keep storage and application logic in the web host. The pictograms in `packages/ui/src/Icon.tsx`, the live wallpaper and the landscape in `apps/web/src/desktop/coast.svg` are original designs and stay reserved. [NOTICE](../../NOTICE.md#designs-made-by-code) sets out what the license covers. Only the office login shows the landscape. It is a separate self-hosted file to satisfy CSP, and its fragments `#morning`, `#sunset` and `#night` change the palette.

Tiled windows use registry order, so switching focus leaves their positions stable. The last row fills available width. When minimums cannot fit, the active app uses the stage and the switcher remains available. Compact devices continue to use Home and browser Back. Switching to floating restores each window’s previously saved size and position, clamped to the viewport.

## Live wallpaper

The desktop background is a living pixel-art view of Makati. It replaced the coastal landscape on 23 December 2026 at the owner’s request. A still picture of it stands behind the office login. Visitors choose 3D, 2D or a plain gradient in Settings, along with the hour, weather, events, streets and Christmas decorations. The canvas is decorative and hidden from assistive technology. Reduce motion shows a still picture.

The [wallpaper guide](WALLPAPER.md) covers every choice, the rules for the street and the files behind it.

## Command palette

**Commands** in the menu bar, or Ctrl or Cmd+K, opens a modal dialog with one search field. It lists each open window with its state, the other apps, theme, window layout, **Reduce motion** with its state, links, ways to get in touch and Architecture documents. **Reset this desktop…** opens Settings at that button and resets nothing itself. The window layout is left out on small screens. A result has every typed word in its group, name or note. The up and down arrows move the selection, Enter chooses it, and Escape, **Close** or a click outside closes the dialog. Focus returns to where it was, or moves to the window that was chosen.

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
