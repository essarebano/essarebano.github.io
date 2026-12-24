# Architecture

One pnpm workspace produces a static GitHub Pages site. There is no server and no analytics. React subscribes to a Zustand vanilla store for windows. Guest files use an asynchronous adapter. Component state stays local. The dated [implementation review](IMPLEMENTATION-REVIEW.md) explains where this design can grow and what to measure next.

## Current system

An arrow points from each part to what it uses or opens.

```mermaid
flowchart TD
  Visitor --> Office[Office homepage]
  Visitor --> Desktop[React desktop host]
  Visitor --> Standalone[Standalone Terminal page]
  Visitor --> Pages[Static portfolio pages]
  Office --> Desktop
  Desktop --> Apps[Portfolio, Architecture and Settings]
  Desktop --> FileApps[File explorer and Text editor]
  Desktop --> Terminal
  Desktop --> Wallpaper[Live wallpaper]
  Desktop --> Runtime[Window runtime]
  Desktop --> UI[Shared controls]
  Desktop --> Local[(localStorage)]
  Standalone --> Terminal
  Office --> Three[three.js]
  Office --> Local
  Wallpaper -->|on demand| Three
  Runtime --> Zustand[Zustand vanilla store]
  Terminal --> Shell[Shell catalog and parser]
  Terminal --> Local
  Terminal --> Files[Virtual filesystem]
  FileApps --> Files
  Files --> Adapter[Guest storage adapter]
  Adapter --> DB[(IndexedDB)]
```

The build turns one Markdown file into everything a visitor reads about Essa.

```mermaid
flowchart LR
  Markdown[content/portfolio.md] --> Build[Vite build]
  Build --> Pages[Five static pages]
  Build --> Apps[Portfolio apps]
  Build --> Terminal[Terminal replies]
  Build --> File[Read-only project file]
```

## Entry points

| Page | Starts at | Loads later |
| --- | --- | --- |
| `/` | `apps/web/index.html` → `src/office/main.js` | Hammy’s 3D model. The office scene ships with the page. |
| `/desktop.html` | `apps/web/desktop.html` → `src/desktop/main.tsx` | Portfolio, Terminal, Architecture and the 3D wallpaper |
| `/terminal.html` | `apps/web/terminal.html` → `src/terminal/main.tsx` | The voice worker, when speech is on |
| `/about/`, `/experience/`, `/projects/`, `/projects/portfolio-os/`, `/resume/` | `apps/web/build/pages.tsx` | Nothing. These pages need no JavaScript. |
| Any missing path | `apps/web/public/404.html` | Nothing |
| `/storybook/` | `packages/ui/.storybook/` | Each story |

## Current layout

```
apps/web/build/          Markdown validation, page metadata and static rendering
apps/web/public/         404 page, page styles, fonts and license texts
apps/web/src/office/     homepage room in 2D and 3D, its objects and Hammy
apps/web/src/desktop/    app registry, windows, settings and host
apps/web/src/desktop/wallpaper/  live Makati wallpaper
apps/web/src/terminal/   Terminal, its standalone entry and companion
apps/web/src/portfolio/  shared professional views
apps/web/src/adapters/   guest storage
packages/runtime/src/    headless windows and layout
packages/shell/src/      commands, suggestions and parser
packages/filesystem/src/ shared virtual files
packages/ui/src/         React controls, tokens and stories
packages/ui/.storybook/  local and static catalog configuration
content/portfolio.md     public preview text
scripts/                 release, hook and sprite tools
tests/                   Node, Python and browser checks
```

## Module map

| Module | Responsibility | Uses |
| --- | --- | --- |
| [Office](OFFICE.md) | The room, its clock, sound and games. Plain JavaScript without React. | `desktop/storage.ts`, `resumeAudio.ts`, three.js |
| Desktop host | Registry, windows, menus, settings and phone navigation | Wallpaper, Terminal, Portfolio, `adapters/`, `runtime`, `filesystem` and `ui` |
| [Wallpaper](WALLPAPER.md) | The city or the gradient behind the windows | `desktop/storage.ts`, three.js |
| [Terminal](TERMINAL.md) | Commands, conversation, companion and games | `shell`, `filesystem`, `portfolio/`, `adapters/`, `resumeAudio.ts` |
| Portfolio | One article component for the apps and the static pages | Content from the build |
| [Runtime](RUNTIME.md) | Window order, bounds and tiling | Zustand |
| [Shell](SHELL.md) | Command catalog, suggestions and the restricted parser | Nothing |
| [Filesystem](FILESYSTEM.md) | Paths, limits and revisions | A storage adapter passed in by the host |
| [UI](DESIGN.md#shared-controls) | Shared controls and tokens | React and Tailwind |

The host composes the guest adapter and registry. The runtime supplies window state and a pure tile calculation. Web code consumes workspace exports, and no package imports another. ESLint rejects private imports, domain dependencies in shared components, React imports in headless packages and reverse dependencies on the web host. Create packages only when their first consumer exists.

### Try each package

| Package | Try it |
| --- | --- |
| Runtime | Tile Settings and Terminal, then return to floating. |
| Filesystem | Run `cat /portfolio/README.txt` in Terminal. |
| Shell | Run `help` in Terminal. Use `node --test tests/shell/parser.test.mjs` for quoting, pipes and redirects. |
| UI | Run `pnpm storybook` and switch the toolbar theme. |

## Current data flow

| Event | Call path | Durable effect |
| --- | --- | --- |
| Launch or focus | `desktop/apps.ts` → `desktop/main.tsx` → `@portfolio/runtime` → `WindowFrame` | None. Reopening reads the last floating bounds. |
| Drag, tile or restore | The frame previews the gesture and the host derives the visible layout. `useWindowMotion` controls presentation. | A completed move or resize saves floating bounds. The layout preference has its own record. |
| Change the wallpaper | `desktop/Settings.tsx` → `desktop/main.tsx` → `Wallpaper` | The style and the other choices each have a record. |
| Save guest text | `desktop/FileApps.tsx` → `adapters/guest-files.ts` → `@portfolio/filesystem` → IndexedDB | A successful durable transaction replaces the revisioned guest snapshot. Session-only writes are labeled. |
| Read a file from Terminal | `terminal/Terminal.tsx` → the same filesystem instance in that page | Read-only. Desktop command history persists independently. |
| Open component docs | `/storybook/` → manager → story iframe | Public examples use static inputs. Keep guest data out of the catalog. |

The web paths above start at `apps/web/src/`. The [runtime contract](RUNTIME.md) distinguishes current commands from future process services. Terminal dispatches the [command catalog](../../packages/shell/src/commands.ts) directly. Only `echo` uses the [shell parser](SHELL.md#s01-parser) so far, for its quotes and variables.

## Reading the project file

1. **Try in Terminal** offers `cat /portfolio/Projects/PortfolioOS.txt`. The visitor submits the command. The project link selects a fixed example and accepts no arbitrary command text.
2. [Terminal](../../apps/web/src/terminal/Terminal.tsx) sends the absolute path to the [file handler](../../apps/web/src/terminal/files.ts). It queues reads so a previous directory change finishes first.
3. The [filesystem](../../packages/filesystem/src/index.ts) reads the trusted text supplied by the [browser adapter](../../apps/web/src/adapters/guest-files.ts). The project file comes from the build. The read works with empty or unavailable guest storage.
4. Terminal renders the result as plain text. **Back to project** returns to the article. On the desktop, **How this file is read** opens the walkthrough in the Architecture app.

## Adding an application

1. Add a stable ID, title, initial bounds and minimums in [apps.ts](../../apps/web/src/desktop/apps.ts). Give the ID a decorative [icon](../../packages/ui/src/Icon.tsx) and include it in the icon story.
2. Compose the view in [the host](../../apps/web/src/desktop/main.tsx). Use dynamic import for heavy optional views. Keep view-specific state in the component. Clean up timers, listeners and subscriptions on unmount. A minimized app stays mounted.
3. Use [shared controls](DESIGN.md#shared-controls) via `@portfolio/ui`. Give reusable additions their own stories. Keep browser storage access in the host adapters.
4. Test keyboard launch, error handling, minimize/restore, close, compact Home and Back, tiling fallback and a fresh reload. Confirm optional code stays out of the initial requests. Run `pnpm verify` and record device gaps in the PR.

## Content and routes

The [content guide](CONTENT.md) describes the current Markdown subset. Vite validates this input, makes it available to Terminal and the portfolio apps, and renders the same article component to five static HTML files. No guest text runs through the build pipeline. [ADR 0009](../decisions/0009-components-and-pages.md) covers UI boundaries and the public Storybook.

## Persistence

The guest adapter uses IndexedDB with an in-memory fallback. Preferences use `portfolio.preferences.v2`. Read valid v1 theme and motion settings as floating and write v2 on the next change. Invalid records trigger a warning and fall back to valid legacy preferences or defaults. Tiling never writes geometry. Only guest files and open edits are cleared on a confirmed file reset. Fresh loads start with no windows or jobs.

The browser keeps these versioned records in localStorage. Each name starts with `portfolio.`.

| Record | Holds |
| --- | --- |
| `preferences.v2` | Theme, motion choice and window layout |
| `geometry.v1.<app>` | One app’s floating position and size |
| `wallpaper.view.v1`, `wallpaper.options.v1` | Wallpaper style, and its time, weather, events, streets and decorations |
| `office.view.v1`, `office.motion.v1`, `office.muted.v1` | 2D or 3D room, room motion and sound |
| `terminal.history.v1` | The most recent 100 recognized desktop commands, up to 160 characters each |
| `terminal.discovery.v1`, `terminal.voice.v1`, `terminal.theme.v1` | Companion progress, muted voice and color theme |

Session storage holds two flags, `portfolio.boot.v1` and `essa-session`, so the startup screens show once per tab. Guest files live in the `portfolio.guest-files` IndexedDB database.

The desktop writes at the end of a geometry gesture, on a keyboard adjustment, on a preference change or on command submission so an immediate reload can recover the update. When a read or write fails, the desktop reports it and uses in-memory state. Across tabs, the last write to a given record wins. Natural questions, drafts and transcripts stay in memory. The standalone Terminal keeps its history in memory only.

## Analytics

No analytics service is wired into the desktop. The proposed allowlist covers page views, app opens, project views, CV downloads and demo start or completion. Future custom API requires separate ADR, privacy review, retention and abuse controls. No raw terminal input, files, environment or visitor text.

## Architecture application

The desktop loads this guide and the decision records with the Architecture window. Overview describes the running system. Window launch and Read a file trace interactions to their source. The roadmap shows the target dependencies separately.

The document picker also opens the build and release workflow and the issue dependency map. Each diagram has a full-size image, a text version of its connections, and expandable, downloadable Mermaid source. The [diagrams directory](diagrams/) keeps each `.mmd` file beside its PNG export. Update the source and regenerate its PNG together when the release workflow or issue dependencies change. Both PNGs use Mermaid 11.17.2 with the shared [settings](diagrams/mermaid.json), which disable HTML labels. They were exported with Mermaid CLI 11.17.1 at double scale on white:

```sh
mmdc -c mermaid.json -b white -s 2 -w 2000 -i build-and-release.mmd -o build-and-release.png
```

The app reads only solid arrows and dotted arrows with a quoted label. Keep each connection on its own line. The browser tests count the connections, so update them when a diagram gains or loses one.

## Interpreting the diagrams

The issue map captures planning dependencies, with issue states checked on 23 December 2026. The viewer shipped ahead of the planned monitor in #14. The build diagram summarizes the process. A main push tests the build, retains it and waits for approval. Approval publishes those files. An approved rollback verifies and restores the selected retained files. See the [release runbook](../RELEASING.md).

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
