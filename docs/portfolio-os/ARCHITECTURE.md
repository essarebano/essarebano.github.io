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

## Layout
```
apps/web/src/{bootstrap,desktop,mobile,routes,applications,adapters}
packages/runtime/src/{applications,windows,processes,scheduler,events,contracts}
packages/shell/src/{lexer,parser,interpreter,commands,session}
packages/filesystem/src/
packages/content/src/
packages/ui/src/
content/{profile,experience,projects,articles}/
tests/e2e/
docs/decisions/
```
Create packages when their first consumer exists. Runtime and filesystem expose ports; browser adapters implement them at composition root. Shell depends on public runtime/filesystem contracts, never UI. Runtime does not import shell or app implementations. UI package has no domain dependencies. Applications cannot import other apps' internals. Enforce package exports and ESLint restrictions; reject cycles. Use direct calls for requests and typed events for committed changes. No event bus for routine local UI state.

## Content and routes
Trusted repository MDX compiled at build time; validate frontmatter (id, title, slug, status, technologies where applicable). Generate plain text projection for shell/VFS and HTML for direct routes from same content. Static entry points /about/, /experience/, /projects/, /projects/:slug/, /resume/; root desktop. Verify base paths on Pages. No runtime compilation of guest MDX. Professional pages should remain usable without desktop JS. Use original or licensed assets.

## Persistence
Browser adapters: IndexedDB is proposed for guest files (Dexie optional). The 0.4 desktop uses localStorage for its small preferences, geometry and bounded command history records. Version records; transactional writes; handle quota, unavailable storage and invalid records with visible warning and in-memory fallback. Never silently erase guest files; offer reset/export where feasible. Separate ephemeral process/window state from durable data. No cross-tab synchronization guarantee initially; detect conflicting writes or document last-write policy.

The adapter keeps separate versioned records for preferences, each app’s four floating bounds and the most recent 100 submitted commands (up to 160 characters per entry). It writes at the end of a geometry gesture, on a keyboard adjustment, on a preference change or on command submission so an immediate reload can recover the update. When a read or write fails, the desktop reports it and uses in-memory state. Across tabs, the last write to a given record wins. The standalone terminal uses its own transient history.

## Analytics
Typed allowlisted events (page_view, application_opened, project_viewed, resume_downloaded, demo_started, demo_completed). No-op implementation sends no requests. Future custom API requires separate ADR, privacy review, retention and abuse controls. No raw terminal input, files, environment or visitor text.

Introduce a narrow persistence adapter with its first durable consumer in 0.4. Save preferences, per-app geometry and terminal history, and start with no running jobs or open windows on reload. V01 extends the adapter to writable files and revision checks; W01 extends it to tiling and migration across versions. Test stale file writes separately from low-risk preferences that can use documented last-write semantics. Validate a moving/resizing window against the production CSP before settling on a rendering technique.

## Architecture application

The desktop loads the repository decision records and this document’s Mermaid diagram when the Architecture window opens. The app displays the diagram’s dependencies as accessible text, includes the Mermaid source, and links each decision to its GitHub source. Runtime examples can follow the System monitor once it is available.

The document picker also opens the build and release workflow and the issue dependency map. Each diagram has a full-size image, a text version of its connections, and expandable, downloadable Mermaid source. The [diagrams directory](diagrams/) keeps each `.mmd` file beside its PNG export. Update the source and regenerate its PNG together when the release workflow or issue dependencies change. The current PNGs use Mermaid 11.17.2 with HTML labels disabled.
