# Portfolio OS implementation review

> **Historical snapshot at `32da862`.** Kept as a record, with later follow-ups marked. For today’s code see [Architecture](ARCHITECTURE.md), and for progress see the [roadmap](ROADMAP.md#status).

Reviewed [main at 32da862](https://github.com/essarebano/essarebano.github.io/commit/32da862aa440fc869a610c94ef07519eae1a1618) after [#41](https://github.com/essarebano/essarebano.github.io/pull/41). The [original review](REVIEW.md) records the pre-migration baseline.

**Keep the static site and four private workspace packages for the nine-app target.** The next constraints are browser memory, coordination between apps and the single-project content format. The current seven apps demonstrate engineering work. A hiring reviewer still needs approved career details, a case study and a CV.

## Review findings

### High priority before publishing professional content

1. **A heading can become visible copy.** [The content parser](../../apps/web/build/content.ts) splits on exact H2 markers. Appending a second H1 or an H3 followed by sample text put both lines in the public case study. An unknown H2 failed as expected. React escapes the text, but escaping does not keep it private. Keep drafts outside the repository. Before accepting richer input, reject unsupported headings with a line number and add fixtures to [the content tests](../../tests/content/content.test.mjs).
2. **The catalog represents one project.** [Article](../../apps/web/src/portfolio/Article.tsx), [static navigation](../../apps/web/build/pages.tsx) and [Terminal](../../apps/web/src/terminal/Terminal.tsx) know the same fixed slug. Before the second project, validate unique slugs and publication status in one collection. Generate every navigation link and Terminal projection from that collection. Check duplicate slugs, unpublished entries and direct refresh for each project. [#8](https://github.com/essarebano/essarebano.github.io/issues/8) also needs the [owner checklist](CONTENT.md#owner-checklist).

### High priority before adding shell execution

3. **Terminal output can grow for the lifetime of a window.** In [Terminal.tsx](../../apps/web/src/terminal/Terminal.tsx), each command appends an entry. A file read updates the array and React renders the entire transcript. In a fresh desktop session, 105 submissions of `whoami` produced 105 rendered entries and 100 persisted history entries. `clear` removed all rendered entries. Standalone history is unbounded in memory. Repeated `cat` commands can retain large file outputs. Before [#13](https://github.com/essarebano/essarebano.github.io/issues/13), set separate limits on retained bytes, rendered lines and background output. Test truncation notices, pending reads after clear, keyboard recall and cancellation.

**Follow-up** — [Terminal](TERMINAL.md) now retains up to 100 entries per window and ignores stale file completions after clear. Byte and line budgets for large files and background jobs remain open under [#13](https://github.com/essarebano/essarebano.github.io/issues/13).

### Growth and maintenance

4. **The host knows every app.** [Desktop](../../apps/web/src/desktop/main.tsx) subscribes to the whole window list, scans it for launcher state and renders apps via a separate switch. A new manifest can appear without a matching view. Use a typed, exhaustive mapping as the next app lands. Keep process events out of the window list. Profile a busy monitor beside a dragging window before adding selectors or memoization. See [#14](https://github.com/essarebano/essarebano.github.io/issues/14).
5. **Storage operations scale with the guest tree.** [Filesystem](../../packages/filesystem/src/index.ts) serializes operations, reads and validates a snapshot before use, checks quotas on mutation and replaces the guest tree on durable writes. [IndexedDB](../../apps/web/src/adapters/guest-files.ts) compares revisions inside the write transaction. Keep conflict detection and session fallback. Benchmark repeated saves near 1,000 nodes and 10 MiB on a phone before increasing quotas. If reads dominate, evaluate a revision-only read first. A schema change needs migration and interrupted-write tests.
6. **Storybook shares the site origin.** [The catalog](../../packages/ui/.storybook/main.ts) uses inline bootstrap scripts. The generated manager and iframe HTML have no CSP meta tag and do not inherit the desktop’s meta policy. Review each addon as code that can access the same browser storage. Keep examples static and public. A route prefix provides no storage isolation. The [browser suite](../../tests/e2e/portfolio.spec.ts) checks representative styled controls and docs. A catalog-wide render check would catch broken examples beyond Button.

## Verification and limits

- **Tiling** — Called [tileWindows](../../packages/runtime/src/windows.ts) twice for every nonempty subset of the registry in registry order. Used stage sizes 390×600, 601×360, 821×500, 999×651, 1024×668, 1280×720, 1441×901 and 1920×1000. All 1,016 cases were deterministic. In 740 cases every tile respected the minimums and exactly covered the stage without overlap. The other 276 requested single-window fallback.
- **Nine-window projection** — Added two synthetic manifests using Terminal’s minimum dimensions and distinct IDs. The same checks covered 4,088 combinations, with 2,652 grids and 1,436 fallbacks. This measures layout correctness only. The simulation and monitor do not exist yet.
- **Component coverage** — Loaded all 13 examples and six documentation entries from the production Storybook index in headless Chromium. Each rendered without a page exception. Five exported controls have stories, plus the color foundation. Visual contrast, assistive technology and real touch latency require separate verification.
- **Delivery** — Summing Node’s `gzipSync` byte counts for the two initial desktop scripts gave 81,811 bytes. [The CI budget](../../tests/e2e/budget.spec.ts) measures actual script requests through launcher readiness against 200 KiB. This excludes later app and Storybook requests. See [release verification](../RELEASING.md) for archive, deployment and rollback controls.

## What a reviewer can try

Run `pnpm build`, then `pnpm preview`. Use the URL Vite prints.

| Path or action | Expected result | Remaining evidence |
| --- | --- | --- |
| Run `pnpm exec playwright test tests/e2e/filesystem.spec.ts` after building | Terminal reads saved guest files across reloads and only clears them after confirmation. [#46](https://github.com/essarebano/essarebano.github.io/pull/46) hid the file app shortcuts. | Test near-quota performance on a physical device. |
| Open Settings and Terminal, tile, shrink the viewport and return to floating | The active window stays reachable and previous bounds return. | [#15](https://github.com/essarebano/essarebano.github.io/issues/15) covers implementation. [#17](https://github.com/essarebano/essarebano.github.io/issues/17) covers physical devices. |
| Open Architecture and select an ADR or diagram | Lazy view with source links and text alternatives | [#16](https://github.com/essarebano/essarebano.github.io/issues/16) needs an approved simulation and lifecycle checks. |
| Disable JavaScript and reload `/projects/portfolio-os/` | Static project notes and instructions for a desktop demo that requires JavaScript | Approved work history, case study and download are pending in #8. |
| Visit `/storybook/` and switch themes | Typed examples for the shared components | A separate approved Pages release makes this build public. |

## Repeating the review

Use [the pinned tools and setup commands](../../AGENTS.md#commands). Run `pnpm verify` from the root. For a focused check, run `node --test tests/runtime/windows.test.mjs tests/shell/parser.test.mjs`. After a build, run `pnpm exec playwright test tests/e2e/tiling.spec.ts tests/e2e/file-apps.spec.ts tests/e2e/portfolio.spec.ts`. The wider layout sweep and catalog inspection above were one-time review probes. The standard suite checks representative cases.

To repeat the catalog inspection, read `/storybook/index.json` from the preview server. For each entry, open `/storybook/iframe.html?id=<id>&viewMode=<type>` with the entry’s ID and type. Verify a visible story or documentation heading and inspect the console for page errors.

The review covers the repository source and local production build. It does not certify a deployed revision, field performance, real devices, screen readers or production recovery. [#10](https://github.com/essarebano/essarebano.github.io/issues/10) and [#17](https://github.com/essarebano/essarebano.github.io/issues/17) track those decisions.
