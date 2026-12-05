# Design specification
Classic Macintosh System 6/7 inspiration, original icons and branding. Grayscale, restrained accent, crisp borders, bitmap-inspired headings and legible body fonts. CSS tokens for colors, spacing, typography, focus, borders and window chrome; CSS Modules proposed. Avoid decorative fake controls.

Desktop: global contextual menu, launcher, visible running-app switcher, window title and controls. Floating default; optional tiling with deterministic layout and minimum sizes. Preserve floating bounds when switching modes. Keyboard alternatives for drag/resize and window switching; no focus traps outside modal dialogs. Mobile: launcher and fullscreen app, accessible home/back, safe-area and virtual keyboard handling. No horizontal page overflow.

Boot: proposed maximum 1 second decorative animation, immediately skippable, reduced-motion bypass; never blocks direct professional routes. No sound by default. Settings: theme, motion, layout and local data reset with confirmation. WCAG 2.2 AA target; contrast, visible focus, semantic controls, touch targets, screen reader announcements and zoom tested. Original design assets and licensing documented. Final palette and icon set pending.

## Terminal and motion

Retain the Terminal’s ASCII Essa welcome, version from package metadata, Fira Code with its license, and Dracula terminal colors as the existing app identity. The desktop’s System 6/7-inspired chrome has a separate, still-open visual decision. Keep the terminal’s editable prompt and touch command shortcuts usable within that chrome.

The requested cursor blinks at the focused insertion point. Preserve selection, editing in the middle of a line, IME composition and iPad input. Prefer the native caret when it supplies that behavior. Stop any authored blink on blur and show a steady indicator when reduced motion is enabled. The splash cursor alone does not satisfy the terminal requirement. D02 tests the boot bypass and direct-route bypass separately. Any decorative boot must be skippable from its first frame even while fonts load.

## First window implementation

The internal desktop at `/desktop.html` uses system UI type, grayscale window controls and a keyboard focus ring. The stippled workspace, terminal icon and window chrome are original CSS and text covered by the repository copyright. Terminal uses its bundled [Fira Code font license](../../apps/web/public/fonts/Fira-Code-LICENSE.txt) and Dracula colors. Window opening motion follows the reduced-motion preference.


The 0.4 launcher uses full-screen app windows on narrow screens and on touch screens up to 820 CSS pixels wide. Home and browser Back return to the launcher and keep minimized apps available. The desktop sizes to the visual viewport when a virtual keyboard reduces it and scrolls the focused control into view. Settings exposes light and dark desktop chrome and a reduce-motion toggle. The terminal uses the native input caret and CSS to keep it steady when reduced motion is active.

The desktop launcher icons are drawn with original CSS. When a floating window opens, the bottom taskbar shows the same icons with labels for opening, focusing or restoring apps. Terminal continues to use the self-hosted Fira Code font and its bundled license.

The desktop menu shows the visitor’s local date and time. Timer opens a countdown
with a range of 1–120 minutes and controls to start, pause, resume and reset it.
The menu hides the date while the on-screen keyboard shrinks the viewport.
The timer uses a deadline so it can catch up when a suspended tab returns.
Completion appears in the interface and is announced once by assistive technology.
The countdown stays in the active page and clears on reload.
