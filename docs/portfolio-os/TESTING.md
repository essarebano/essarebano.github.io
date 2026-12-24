# Quality gates

The [local and CI workflow](../WORKFLOW.md) uses Node tests, Python archive tests and Playwright against the production build. The desktop script budget is enforced in `tests/e2e/budget.spec.ts`. It counts unique script requests through launcher readiness and allows 200 KiB with gzip. The code that the 3D wallpaper adds afterwards has its own limit of 150 KiB. The public Storybook has its own bundles. Its manager, styled iframe, deep links and refresh are tested separately. Layout tests cover legacy migration, malformed records, geometry round-trips, minimum-size fallback, compact navigation and clean reload. Keep storage isolated per test and use fake clocks for time-dependent behavior. Automated accessibility scans, coverage thresholds and wider browser qualification remain open targets.

## Proposed budgets
Initial compressed JS ≤200 KiB (gzip, all initial chunks); LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 (field p75 when sufficient data exists; lab proxies separately reported); target 60 FPS dragging on documented device; synchronous built-ins ≤50ms on documented fixture. Core line coverage ≥90%, overall ≥80%; no serious/critical axe findings, no TS/lint/boundary errors. Coverage excludes generated code and documented fixtures, not difficult business logic. Browser matrix: modern Chromium, Firefox, WebKit desktop plus iOS Safari and Android Chrome manual/device checks; Playwright emulation is not real-device verification. Exact versions and benchmark profile TBD.

## Release checks
Boot skip/reduced motion; direct CV/project route refresh; window lifecycle/focus/tiling; mobile launcher; legacy shell history/completion/IME; shell pipes/redirection/errors; shared filesystem/editor; jobs/IPC/cancel; durable data with clean desktop; corrupted/quota storage recovery; app failure isolation; keyboard and screen reader navigation; lazy simulation excluded from initial bundle; production smoke and rollback rehearsal. Each milestone runs relevant subset; v1.0 all. Failed mandatory checks block release. Record actual results, not assumed passes.

References: https://web.dev/articles/vitals ; https://www.w3.org/TR/WCAG22/ ; https://playwright.dev/docs/test-intro
