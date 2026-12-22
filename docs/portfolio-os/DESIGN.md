# Design specification
Classic Macintosh System 6/7 inspiration, original icons and branding. Grayscale, restrained accent, crisp borders, bitmap-inspired headings and legible body fonts. CSS tokens for colors, spacing, typography, focus, borders and window chrome; CSS Modules proposed. Avoid decorative fake controls.

Desktop: global contextual menu, launcher, visible running-app switcher, window title and controls. Floating default; optional tiling with deterministic layout and minimum sizes. Preserve floating bounds when switching modes. Keyboard alternatives for drag/resize and window switching; no focus traps outside modal dialogs. Mobile: launcher and fullscreen app, accessible home/back, safe-area and virtual keyboard handling. No horizontal page overflow.

Boot: proposed maximum 1 second decorative animation, immediately skippable, reduced-motion bypass; never blocks direct professional routes. No sound by default. The office stays muted until the visitor selects the speaker button or the headphones, then remembers the choice. Settings: theme, motion, layout and local data reset with confirmation. WCAG 2.2 AA target; contrast, visible focus, semantic controls, touch targets, screen reader announcements and zoom tested. Original design assets and licensing documented. Final palette and icon set pending.

## Terminal and motion

The Terminal’s identity is its [globe banner](TERMINAL.md#the-welcome-banner), the version from package metadata, Fira Code with its license, and Dracula as the default of five themes. The banner replaced the original block-letter welcome on 22 December 2026 at the owner’s request. The transcript fills the window, with a shortcut strip and a status line below it. Avoid decorative window controls. The desktop’s System 6/7-inspired chrome has a separate, still-open visual decision. Keep the terminal’s editable prompt and touch command shortcuts usable within that chrome.

The requested cursor blinks at the focused insertion point. Preserve selection, editing in the middle of a line, IME composition and iPad input. Prefer the native caret when it supplies that behavior. Stop any authored blink on blur and show a steady indicator when reduced motion is enabled. The splash cursor alone does not satisfy the terminal requirement. D02 tests the boot bypass and direct-route bypass separately. Any decorative boot must be skippable from its first frame even while fonts load.

## First window implementation

The internal desktop at `/desktop.html` uses system UI type, grayscale window controls and a keyboard focus ring. The stippled workspace, terminal icon and window chrome are original CSS and text covered by the repository copyright. Terminal uses its bundled [Fira Code font license](../../apps/web/public/fonts/Fira-Code-LICENSE.txt) and Dracula colors. Window opening motion follows the reduced-motion preference.


The launcher uses full-screen windows at widths up to 600 CSS pixels, or 820 with a coarse pointer. Short landscapes also qualify at up to 920 × 400, or 899 × 480 with a coarse pointer. Home and browser Back return to the launcher and keep minimized apps available. The desktop sizes to the visual viewport when a virtual keyboard reduces it and scrolls the focused control into view. Settings groups its controls into Appearance, Windows and Data. The terminal uses the native input caret and CSS to keep it steady when reduced motion is active.

The desktop launcher icons are drawn on a 32-unit SVG grid. When a floating window opens, the bottom taskbar shows the same icons with labels for opening, focusing or restoring apps. Terminal continues to use the self-hosted Fira Code font and its bundled license.

The computer mark opens About PortfolioOS, with **Close all windows** and a same-tab link back to the office. The Portfolio menu and the quick links open Profile and Projects in their windows. The menu also has **Profile web page (new tab)** for people who want a plain page. A link that leaves the desktop says so, so drafts stay intact. Window lists open apps on larger screens and acts on the active one: move, resize, snap, maximize or restore. View changes the theme and, on larger screens, the window layout in two clicks, with a tick on the current choice. A filled mark indicates a running app, a hollow mark indicates a minimized app and the active app has a selected background. The desktop menu shows local time when space permits. The menu hides the date while the on-screen keyboard shrinks the viewport.

File explorer opens in the bundled project files, with **Project files** and **My files** to move between those and the visitor’s own. Its rows are buttons with an icon, a name, and a size or kind. Text editor fills its window. Ctrl or Cmd+S saves while its window has the keyboard and is left to the browser elsewhere. Closing a dirty editor, or opening another file over it, asks in a modal dialog. **Keep editing** has focus first, and Escape and Back keep the text. Minimizing, Home and **Show desktop** keep it without asking.

Each destination has one name everywhere: Profile and Projects, on icons, windows, menus, quick links, static pages and in Terminal. An empty desktop shows a **Start here** card beside or below the icons, with **View profile**, **See projects** and one line each about Terminal and Architecture. The card is part of the wallpaper. It is not a window, is never saved, and is inert while a window is open. On small screens the launcher footer keeps the quick links on one row and leaves out the taskbar, because the same icons are above it.

## Shared controls

Open `pnpm storybook` for the local catalog. After an approved Pages release the same examples are at `/storybook/`. Start with Foundations → Colors and switch the toolbar theme. The Tailwind v4 entry [styles.css](../../packages/ui/src/styles.css) maps semantic colors to CSS custom properties. Use paper with ink for controls, selected for the active app, hover for pointer feedback, focus for keyboard navigation and danger for destructive actions. The Terminal keeps its own Dracula accent. Tailwind utilities scan the UI source explicitly. Global Preflight is omitted to preserve existing web and Terminal styles.

| Component | Contract |
| --- | --- |
| WindowTitle | Active, inactive, maximized and compact frames. Omit unavailable actions. |
| Menu | Native popover disclosure for links and commands. Tab traverses items. Escape dismisses it. |
| MenuOptions | One choice from a few inside a Menu. Toggle buttons in a labelled group. `aria-pressed` and a tick mark the current one. |
| AppNotice | Local feedback and recovery actions. Reserve alert for disruptive failures. |
| AppLoading | Indeterminate activity and a polite status while a code chunk is pending. The reduced-motion story shows the static state. |
| Button | Native button, 44px minimum height, explicit submit, neutral/primary/danger tones, disabled state and a native confirmation example |
| FieldRow | One visible label wrapping one native control |
| Icon | Decorative 32-unit SVG artwork. Supply the name through its surrounding action. |
| Shortcut | Launcher or taskbar button. Open, Focus, Restore and Minimize remain accessible at narrow widths. |

Import from `@portfolio/ui`. Keep each component and its typed stories together. Export the component in `src/index.ts` and test keyboard, disabled, dark theme and compact states in its consuming app. Keep storage and application logic in the web host. The pictograms in `packages/ui/src/Icon.tsx` and landscape in `apps/web/src/desktop/coast.svg` are original work under the project copyright. The wallpaper is a separate self-hosted file to satisfy CSP. Its fragments `#morning`, `#sunset` and `#night` change the palette. The desktop uses the default and night, and the office login uses all four.

Tiled windows use registry order, so switching focus leaves their positions stable. The last row fills available width. When minimums cannot fit, the active app uses the stage and the switcher remains available. Compact devices continue to use Home and browser Back. Switching to floating restores each window’s previously saved size and position, clamped to the viewport.

## Command palette

**Commands** in the menu bar, or Ctrl or Cmd+K, opens a modal dialog with one search field. It lists each open window with its state, the other apps, theme, window layout, links and Architecture documents. The window layout is left out on small screens. A result has every typed word in its group, name or note. The up and down arrows move the selection, Enter chooses it, and Escape, **Close** or a click outside closes the dialog. Focus returns to where it was, or moves to the window that was chosen.

The [palette](../../apps/web/src/desktop/Palette.tsx) follows the ARIA combobox and listbox pattern. Focus stays in the field, `aria-activedescendant` names the selection and a polite status gives the number of results. Links are real links, and those that leave say **(new tab)**. The button shows its shortcut where there is a mouse or trackpad, and only its icon at 860 pixels or less.

On a Mac, Ctrl+K in a text field keeps its usual meaning, so Cmd+K opens the palette there. Terminal does not use Ctrl+K. `?` is not a shortcut, because visitors type it in Terminal and in files, and single-key shortcuts can fire by accident with speech input. Nothing opens over another dialog.

## Theme

Auto is the default. It follows the [same hours as the office](../../apps/web/src/daytime.ts): light in the morning and afternoon, dark at sunset and night, so from 5 PM to 5 AM local time. Light and Dark are explicit choices and always win, including those saved before Auto existed. A light chosen in the office’s Room settings is a preview and is not carried over. While the desktop is open, Auto waits for the next period with one timer and checks again when the visitor returns.

[`first-paint.ts`](../../apps/web/src/desktop/first-paint.ts) sets the theme before the first paint. The build bundles it into a small blocking script, because the policy allows no inline script. It covers the loading screen, the browser’s `theme-color` and its scrollbars. The office fetches it with the other desktop files.

## Reset

**Reset this desktop…** in Settings opens a native modal dialog that lists what will be cleared: theme, motion and window layout, window positions, Terminal history, colors, sound and discoveries, and guest files. It also names unsaved text in Text editor when there is some. Cancel has focus first. Cancel and Escape change nothing. A confirmed reset closes every window and returns focus to the launcher without a reload. It does not run during a file operation, and it says so when the browser refuses to clear something. The office’s view, motion, sound and guest choices stay, because they belong to the room and have their own controls there.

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

A floating window resizes from every edge and corner. The mouse targets cover the 2-pixel border and 8 pixels outside it, so they stay clear of the title buttons and scrollbars. They are hidden from assistive technology and add no tab stops. The visible **Resize** button serves touch and the keyboard. The opposite side stays fixed, and [`resizeBounds`](../../packages/runtime/src/geometry.ts) holds the window within its minimum size and the stage.

Snap has keyboard and touch equivalents in the Window menu: **Snap to left half**, **Snap to right half**, **Maximize window** and **Restore size**. A snapped window remembers its floating size and position. Dragging the title away brings that size back under the pointer. Resizing or moving it by keyboard makes it float from where it stands. Snaps are not saved, so after a reload the app opens at its last floating position. Tiled and full-screen layouts have no edge resize or snap.

The taskbar entry of the active app reads **Minimize** and does that. The second click of a double-click is ignored, so it cannot hide an app that the first click opened.

## Window motion

The [window runtime](../../packages/runtime/src/windows.ts) owns focus order, bounds and visibility. The host updates those immediately. The [motion hook](../../apps/web/src/desktop/useWindowMotion.ts) manages each mounted frame’s transient phase and one Web Animation. A second action takes over from the current visual bounds. Closing unmounts immediately. Session storage and saved geometry never contain animation state.

| Interaction | Feedback |
| --- | --- |
| Open | The launcher fades as the frame settles from 95% scale in 205 ms. A pending lazy import shows AppLoading. Content appears as soon as it is ready, with a 140 ms fade. |
| Move or resize | After 4 CSS pixels of travel, a raised shadow signals pickup. Translation follows the pointer without easing. Release commits the clamped position. Escape or a cancelled pointer puts the window back and saves nothing. [`useWindowGesture`](../../apps/web/src/desktop/useWindowGesture.ts) owns this. Resizing lays out content live. Arrow keys and the adjustment panel remain available. |
| Minimize | The frame becomes inert immediately. It shrinks toward the taskbar over 190 ms, then hides. Drafts and app instances stay mounted. |
| Restore | A floating window returns from the chosen shortcut over 235 ms. Compact screens use the shorter opening motion. |
| Snap, maximize, return to floating or tile | Translation and a 235 ms frame resize keep text and controls at their natural proportions. Resizing can trigger layout, so keep expensive work outside the frame’s render path. A snap starts from where the pointer let go. Layout changes apply at once while the pointer holds the window, and the outline does not animate. |
| Reduce motion | Either the system setting or the local preference cancels playback, including the loading loop. Focus, selection, the activity label and pressed states stay visible. |

Run `pnpm build:web` and `pnpm exec playwright test tests/e2e/motion.spec.ts`. The tests pause native playback for interruption and geometry checks and use normal playback for drag, loading and tile recovery. For manual review, reverse maximize mid-flight, drag to the stage edge, minimize a draft, restore from the taskbar, then repeat with Reduce motion. Check Home on a phone and the keyboard shortcut path on a physical tablet. Emulation alone cannot establish display smoothness or touch latency.
