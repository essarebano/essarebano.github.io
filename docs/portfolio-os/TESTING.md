# Quality gates
Vitest unit tests for runtime, parser, filesystem, scheduler and persistence; React Testing Library integration; Playwright E2E and screenshots; axe-core plus manual accessibility; ESLint boundaries and strict tsc; production bundle check. Pin tool versions after compatibility validation. Use fake clock for scheduler, deterministic fixtures, isolated storage per test. Characterize existing terminal before deleting old code.

## Proposed budgets
Initial compressed JS ≤200 KiB (gzip, all initial chunks); LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 (field p75 when sufficient data exists; lab proxies separately reported); target 60 FPS dragging on documented device; synchronous built-ins ≤50ms on documented fixture. Core line coverage ≥90%, overall ≥80%; no serious/critical axe findings, no TS/lint/boundary errors. Coverage excludes generated code and documented fixtures, not difficult business logic. Browser matrix: modern Chromium, Firefox, WebKit desktop plus iOS Safari and Android Chrome manual/device checks; Playwright emulation is not real-device verification. Exact versions and benchmark profile TBD.

## Release checks
Boot skip/reduced motion; direct CV/project route refresh; window lifecycle/focus/tiling; mobile launcher; legacy shell history/completion/IME; shell pipes/redirection/errors; shared filesystem/editor; jobs/IPC/cancel; durable data with clean desktop; corrupted/quota storage recovery; app failure isolation; keyboard and screen reader navigation; lazy simulation excluded from initial bundle; production smoke and rollback rehearsal. Each milestone runs relevant subset; v1.0 all. Failed mandatory checks block release. Record actual results, not assumed passes.

References: https://web.dev/articles/vitals ; https://www.w3.org/TR/WCAG22/ ; https://playwright.dev/docs/test-intro
