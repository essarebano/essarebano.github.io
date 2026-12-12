# Architecture
React + strict TypeScript + Vite; pnpm workspace modular monolith. Zustand vanilla store for runtime state and React selectors for presentation. No Nx, microfrontends or distributed runtime.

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

## Current layout

```
apps/web/build/          Markdown validation and static rendering
apps/web/src/desktop/   app registry, windows, settings and host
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

The diagram describes the target dependencies. Today the host composes the guest adapter and registry. The runtime supplies window state and a pure tile calculation. Web code consumes workspace exports. ESLint rejects private imports, domain dependencies in shared components, React imports in headless packages and reverse dependencies on the web host. Create packages only when their first consumer exists.

## Content and routes

The [content guide](CONTENT.md) describes the current Markdown subset. Vite validates this input, makes it available to Terminal and the portfolio apps, and renders the same article component to five static HTML files. No guest text runs through the build pipeline. [ADR 0009](../decisions/0009-components-and-pages.md) covers UI boundaries and the public Storybook.

## Persistence

The guest adapter uses IndexedDB with an in-memory fallback. Preferences use `portfolio.preferences.v2`. Read valid v1 theme and motion settings as floating and write v2 on the next change. Invalid records trigger a warning and fall back to valid legacy preferences or defaults. Tiling never writes geometry. Only guest files and open edits are cleared on a confirmed file reset. Fresh loads start with no windows or jobs.

The adapter keeps separate versioned records for preferences, each app’s four floating bounds and the most recent 100 submitted commands (up to 160 characters per entry). It writes at the end of a geometry gesture, on a keyboard adjustment, on a preference change or on command submission so an immediate reload can recover the update. When a read or write fails, the desktop reports it and uses in-memory state. Across tabs, the last write to a given record wins. The standalone terminal uses its own transient history.

## Analytics
Typed allowlisted events (page_view, application_opened, project_viewed, resume_downloaded, demo_started, demo_completed). No-op implementation sends no requests. Future custom API requires separate ADR, privacy review, retention and abuse controls. No raw terminal input, files, environment or visitor text.

## Architecture application

The desktop loads the repository decision records and this document’s Mermaid diagram when the Architecture window opens. The app displays the diagram’s dependencies as accessible text, includes the Mermaid source, and links each decision to its GitHub source. Runtime examples can follow the System monitor once it is available.

The document picker also opens the build and release workflow and the issue dependency map. Each diagram has a full-size image, a text version of its connections, and expandable, downloadable Mermaid source. The [diagrams directory](diagrams/) keeps each `.mmd` file beside its PNG export. Update the source and regenerate its PNG together when the release workflow or issue dependencies change. The current PNGs use Mermaid 11.17.2 with HTML labels disabled.
