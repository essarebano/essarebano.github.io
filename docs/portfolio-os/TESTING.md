# Quality gates
The [local and CI workflow](../WORKFLOW.md) uses Node tests, Python archive tests and Playwright against the production build. The two size budgets are enforced in `tests/e2e/budget.spec.ts`. The desktop script budget counts unique script requests through launcher readiness. The public Storybook has its own bundles. Its manager, styled iframe, deep links and refresh are tested separately. Layout tests cover legacy migration, malformed records, geometry round-trips, minimum-size fallback, compact navigation and clean reload. Portfolio layouts are also tested with [fictional content](CONTENT.md#sample-content) that never ships. Keep storage isolated per test and use fake clocks for time-dependent behavior. Coverage thresholds and wider browser qualification remain open targets.

## Accessibility scan
`tests/e2e/accessibility.spec.ts` runs axe with the WCAG 2.0, 2.1 and 2.2 A and AA rules on every public route and the main states of the office, login, desktop, Terminal and phone layout. Any violation fails `pnpm test`, locally and in CI. It runs in the desktop project only, and the phone layout sets its own screen. It reads the desktop apps from the launcher and the Terminal themes from the `theme` reply, so new ones are scanned too. Give any other new route or state a scan.

Fix a violation instead of accepting it. An accepted exception goes in the `accepted` list in that file with its state, rule, selector, reason and issue, and fails the run once it stops matching. The only ones cover decorative text art: the dim stars and sea of the Terminal globe, and Dedenne's nose and whiskers in three themes.

A clean scan is not proof of access. axe cannot judge keyboard order, focus, most canvas art or how a screen reader sounds.

## Homepage download budget
A first visit to `/` may download at most 256 KiB, without pressing anything. Text counts gzipped and images and fonts as they are, as GitHub Pages serves them. The desktop's files are not part of it. The first measurement was 231.6 KiB:

| Files | KiB |
| --- | --- |
| Office script | 175.1 |
| Dedenne picture on login | 30.2 |
| Jersey 10 font | 13.0 |
| Other scripts | 5.7 |
| Stylesheet | 4.2 |
| HTML | 2.5 |
| Tab icon and clouds | 0.9 |

Raise the limit only with a reason in the same change.

## Proposed budgets
Initial compressed JS ≤200 KiB (gzip, all initial chunks); LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 (field p75 when sufficient data exists; lab proxies separately reported); target 60 FPS dragging on documented device; synchronous built-ins ≤50ms on documented fixture. Core line coverage ≥90%, overall ≥80%; no serious/critical axe findings, no TS/lint/boundary errors. Coverage excludes generated code and documented fixtures, not difficult business logic. Browser matrix: modern Chromium, Firefox, WebKit desktop plus iOS Safari and Android Chrome manual/device checks; Playwright emulation is not real-device verification. Exact versions and benchmark profile TBD.

## Release checks
Boot skip/reduced motion; direct CV/project route refresh; window lifecycle/focus/tiling; mobile launcher; legacy shell history/completion/IME; shell pipes/redirection/errors; shared filesystem/editor; jobs/IPC/cancel; durable data with clean desktop; corrupted/quota storage recovery; app failure isolation; keyboard and screen reader navigation; lazy simulation excluded from initial bundle; production smoke and rollback rehearsal. Each milestone runs relevant subset; v1.0 all. Failed mandatory checks block release. Record actual results, not assumed passes.

References: https://web.dev/articles/vitals ; https://www.w3.org/TR/WCAG22/ ; https://playwright.dev/docs/test-intro
