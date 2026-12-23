# Architecture
One pnpm workspace produces a static GitHub Pages site. React subscribes to a Zustand vanilla store for windows. Guest files use an asynchronous adapter. Component state stays local. The [implementation review](IMPLEMENTATION-REVIEW.md) explains where this design can grow and what to measure next.

## Current system

![System diagram from the visitor through the office, desktop, pages and Terminal to browser storage](diagrams/system.svg)

A visitor can start in the office, on the desktop, on a static page or in Terminal. The [diagram source](diagrams/system.mmd) lists every connection as text.

## Current layout

```
apps/web/build/          Markdown validation and static rendering
apps/web/src/desktop/   app registry, windows, settings and host
apps/web/src/office/    homepage room, 2D canvas and 3D scene
apps/web/src/terminal/  Terminal, its standalone entry and companion
apps/web/src/portfolio/ shared professional views
apps/web/src/adapters/  guest storage
packages/runtime/src/   headless windows and layout
packages/shell/src/     commands and parser
packages/filesystem/src/ shared virtual files
packages/ui/src/        React controls, tokens and stories
packages/ui/.storybook/ local and static catalog configuration
content/portfolio.md    public preview text
tests/                  Node, Python and browser checks
```

The host composes the guest adapter and registry. The runtime supplies window state and a pure tile calculation. Web code consumes workspace exports. ESLint rejects private imports, domain dependencies in shared components, React imports in headless packages and reverse dependencies on the web host. Create packages only when their first consumer exists.

## Current data flow

| Event | Call path | Durable effect |
| --- | --- | --- |
| Launch or focus | `desktop/apps.ts` → `desktop/main.tsx` → `@portfolio/runtime` → `WindowFrame` | None. Reopening reads the last floating bounds. |
| Drag, tile or restore | The frame previews the gesture and the host derives the visible layout. `useWindowMotion` controls presentation. | A completed move or resize saves floating bounds. The layout preference has its own record. |
| Save guest text | `desktop/FileApps.tsx` → `adapters/guest-files.ts` → `@portfolio/filesystem` → IndexedDB | A successful durable transaction replaces the revisioned guest snapshot. Session-only writes are labeled. |
| Read a file from Terminal | `terminal/Terminal.tsx` → the same filesystem instance in that page | Read-only. Desktop command history persists independently. |
| Open component docs | `/storybook/` → manager → story iframe | Public examples use static inputs. Keep guest data out of the catalog. |

The web paths above start at `apps/web/src/`. The [runtime contract](RUNTIME.md) distinguishes current commands from future process services. The [shell parser](SHELL.md#s01-parser) has tests. Terminal dispatches the [command catalog](../../packages/shell/src/commands.ts) directly.

## Reading the project file

1. **Try in Terminal** offers `cat /portfolio/Projects/PortfolioOS.txt`. The visitor submits the command. The project link selects a fixed example and accepts no arbitrary command text.
2. [Terminal](../../apps/web/src/terminal/Terminal.tsx) sends the absolute path to the [file handler](../../apps/web/src/terminal/files.ts). It queues reads so a previous directory change finishes first.
3. The [filesystem](../../packages/filesystem/src/index.ts) reads the trusted text supplied by the [browser adapter](../../apps/web/src/adapters/guest-files.ts). The project file comes from the build. The read works with empty or unavailable guest storage.
4. Terminal renders the result as plain text. **Back to project** returns to the article. On the desktop, **How this file is read** opens the walkthrough in the Architecture app.

## Adding an application

1. Add a stable ID, which is also its [link](#links), a title, initial bounds and minimums in [apps.ts](../../apps/web/src/desktop/apps.ts). Give the ID a decorative [icon](../../packages/ui/src/Icon.tsx) and include it in the icon story.
2. Compose the view in [the host](../../apps/web/src/desktop/main.tsx). Use dynamic import for heavy optional views. Keep view-specific state in the component. Clean up timers, listeners and subscriptions on unmount. A minimized app stays mounted.
3. Use [shared controls](DESIGN.md#shared-controls) via `@portfolio/ui`. Give reusable additions their own stories. Keep browser storage access in the host adapters.
4. Test keyboard launch, error handling, minimize/restore, close, compact Home and Back, tiling fallback and a fresh reload. Confirm optional code stays out of the initial requests. Run `pnpm verify` and record device gaps in the PR.

## Content and routes

The [content guide](CONTENT.md) describes the current Markdown subset. Vite validates this input, makes it available to Terminal and the portfolio apps, and renders the same article component to five static HTML files. No guest text runs through the build pipeline. [ADR 0009](../decisions/0009-components-and-pages.md) covers UI boundaries and the public Storybook.

## Persistence

The guest adapter uses IndexedDB with an in-memory fallback. Preferences use `portfolio.preferences.v2`. Its theme is `auto`, `light` or `dark`. Read valid v1 theme and motion settings as floating and write v2 on the next change. Invalid records trigger a warning and fall back to valid legacy preferences or defaults. Tiling, snapping and maximizing never write geometry. A confirmed [desktop reset](DESIGN.md#reset) clears guest files, then every `portfolio.` record except the office’s. Fresh loads start with no windows or jobs, or with the one app in the [address](#links).

The adapter keeps separate versioned records for preferences, each app’s four floating bounds and the most recent 100 recognized desktop commands (up to 160 characters per entry). It writes at the end of a geometry gesture, on a keyboard adjustment, on a preference change or on command submission so an immediate reload can recover the update. When a read or write fails, the desktop reports it and uses in-memory state. A record is read again before each use, so another tab’s change is kept: choosing a layout never undoes a theme chosen elsewhere, and open tabs follow a new preference at once. For any other record the last write wins. Leaving the page asks first while a file is saved for the session only. Natural questions, drafts and transcripts stay in memory. Discovery progress uses a separate `portfolio.terminal.discovery.v1` record. The standalone terminal uses its own transient history.

## Links

`/desktop.html#app=projects` opens one app. `#app=architecture&doc=0004` opens one Architecture document. [links.ts](../../apps/web/src/desktop/links.ts) builds the full set of valid addresses from [apps.ts](../../apps/web/src/desktop/apps.ts) and [documents.ts](../../apps/web/src/desktop/documents.ts), and the desktop compares the address with that set. Any other address opens an empty desktop, and its text is never shown or run. Links hold no paths, guest text or commands. [ADR 0003](../decisions/0003-clean-desktop-persistence.md) records the decision.

The address and page title follow the active window with `history.replaceState`, so they add no history entries. A refresh opens the app in the address and nothing else. A new address in an open desktop adds its app and leaves the other windows alone. On a phone, opening an app still adds the one entry that Back uses. A visitor who arrives by a link has no such entry, so Back returns to where they came from, and Home shows the launcher. If they open another app from the linked one, Back returns to the linked app first. Home clears the link, so Back then leaves from the launcher.

## Analytics
No analytics service is wired into the desktop. The proposed allowlist covers page views, app opens, project views, CV downloads and demo start or completion. Future custom API requires separate ADR, privacy review, retention and abuse controls. No raw terminal input, files, environment or visitor text.

## Architecture application

The desktop loads this guide and the decision records with the Architecture window. Overview opens with the system diagram and describes the running system. Window launch and Read a file trace interactions to their source. The roadmap shows the target dependencies separately.

The document picker also opens the system diagram on its own, the build and release workflow and the issue dependency map. Decisions lists every record. The Projects app opens Architecture on the overview or on that list. Each diagram has a full-size image, a text version of its connections, and expandable, downloadable Mermaid source. **Full screen** opens a diagram at actual size, so its labels can be read on a phone. It adds one history entry, so Back closes only the picture. **Close** and Escape go back past that entry, and a refresh or Forward that lands on it steps back to the app. **Fit** shows the whole diagram, and that is also the smallest zoom. Zooming keeps the same part in view, with the buttons or a pinch.

The [diagrams directory](diagrams/) keeps each Mermaid `.mmd` file beside its SVG image. After changing a source, run `pnpm diagrams`. A new box or arrow also needs a place in the layouts in [render-diagrams.mjs](../../scripts/render-diagrams.mjs), and the command stops until it has one. A unit test fails when a source and its image differ.

## Interpreting the diagrams

The issue map captures planning dependencies. As of 14 December 2026, #9 had closed and the viewer was available independently of the planned monitor in #14. The build diagram summarizes the process. A main push tests the build, retains it and waits for approval. Approval publishes those files. An approved rollback verifies and restores the selected retained files. See the [release runbook](../RELEASING.md).

## Target dependencies

The Architecture roadmap reads the Mermaid block in this section. The interpreter and content package represent future dependencies.

```mermaid
flowchart TD
  UI[Desktop / mobile / professional pages] --> Host[Application host]
  Host --> Apps[Application modules]
  Apps --> Runtime[Headless runtime]
  Apps --> Shell[Shell interpreter]
  Shell --> Runtime
  Shell --> FS[Filesystem]
  Apps --> FS
  Apps --> Content[Content package]
  Bootstrap[Web bootstrap] --> Runtime
  Bootstrap --> Adapters[Browser adapters]
  Adapters --> FS
```
