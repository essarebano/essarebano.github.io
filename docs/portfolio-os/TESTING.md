# Quality gates

The [local and CI workflow](../WORKFLOW.md) uses Node tests, Python archive tests and Playwright against the production build. The two size budgets are enforced in `tests/e2e/budget.spec.ts`. The desktop script budget counts unique script requests through launcher readiness and allows 200 KiB with gzip. The code that the 3D wallpaper adds afterwards has its own limit of 150 KiB. The race tests run in the full Chromium, because the small headless build never brings a page back from memory. The public Storybook has its own bundles. Its manager, styled iframe, deep links and refresh are tested separately. Layout tests cover legacy migration, malformed records, geometry round-trips, minimum-size fallback, compact navigation and clean reload. Portfolio layouts are also tested with [fictional content](CONTENT.md#sample-content) that never ships. Keep storage isolated per test and use fake clocks for time-dependent behavior. Coverage thresholds and wider browser qualification remain open targets.

## Accessibility scan
`tests/e2e/accessibility.spec.ts` runs axe with the WCAG 2.0, 2.1 and 2.2 A and AA rules on every public route and the main states of the office, login, desktop, Terminal and phone layout. Any violation fails `pnpm test`, locally and in CI. It runs in the desktop project only, and the phone layout sets its own screen. A first visit to the office and to a window also scans the tips. It reads the desktop apps from the launcher and the Terminal themes from the `theme` reply, so new ones are scanned too. Give any other new route or state a scan.

Fix a violation instead of accepting it. An accepted exception goes in the `accepted` list in that file with its state, rule, selector, reason and issue, and fails the run once it stops matching. The list is empty. A unit test keeps the faintest parts of the Terminal drawings at 4.5:1 in every theme.

A clean scan is not proof of access. axe cannot judge keyboard order, focus, most canvas art or how a screen reader sounds.

## Catalog check
`tests/e2e/catalog.spec.ts` opens every Storybook story and page of text, and fails on an error, an empty turntable or saved browser data. It scans the pages with axe. `tests/workshop/catalog.test.mjs` keeps the catalog complete.

## Phone check
`tests/e2e/phone.spec.ts` covers the phone layout with emulated touch, safe areas and keyboard height. It cannot show a real keyboard, notch or browser bar. Run this by hand on an iPhone in Safari and an Android phone in Chrome, and record the device, system version and result of each step in the issue or PR.

| Step | Expect |
| --- | --- |
| 1. Open `/` in portrait, then turn the phone. | The header buttons stay on one row and nothing sits under the notch. |
| 2. Open `/desktop.html` and tap **Terminal**. | One bar with **Home**, **Terminal**, **View** and the search button. The greeting and the prompt are both on screen without scrolling, and the keyboard stays closed. |
| 3. Tap the prompt, type `projects` and press the keyboard’s Go key. | The page does not zoom. **Tab**, **↑** and **↓** are above the keyboard. The end of the reply shows above the prompt. |
| 4. Close the keyboard. | The prompt stays on screen and the choices and command strip come back. |
| 5. Turn to landscape with the notch on the left, then on the right. Repeat step 3 in both. | The prompt and at least two lines of the reply show above the keyboard. No text or button is under the notch or the home indicator. |
| 6. Type `draft` without sending it, tap **Home**, then open Terminal again. | The draft is still there. |
| 7. Go back with the browser’s button or gesture, then forward. | Back shows the launcher and Forward shows Terminal with the draft. |
| 8. Tap **Terminal** in the bar, then **Close Terminal**. Open it again. | The launcher shows after closing. Terminal opens fresh with an empty prompt. |
| 9. In Text editor, type a line, then choose **Close Text editor** from its menu. Tap **Keep editing**. | A dialog asks first, fits the screen with the keyboard open or closed, and the text is kept. |
| 10. Open each of the seven apps and its menu in both directions. | Every button is easy to hit on the first try and no page scrolls sideways. |

## Homepage download budget
A first visit to `/` may download at most 250 KiB, without pressing anything. Text counts gzipped and images and fonts as they are, as GitHub Pages serves them. The desktop's files are not part of it. The race is not part of it either. A visit straight to `/race.html`, with its font, may take at most 65 KiB and last took 64.0 KiB. The limit was 40 KiB until the vehicles became [3D models](../decisions/0015-race-models-and-handling.md) and the race got rivals that fight, events on the road, weather, a map and goals. It was 54 KiB until the race got [nitro to fire, game controllers, paint and a taller picture](../decisions/0016-race-nitro-and-lanes.md), and 58 KiB until it got [drifting and whole cars](../decisions/0017-race-drift-and-whole-cars.md). The last measurement of the homepage was 244.6 KiB:

| Files | KiB |
| --- | --- |
| Office scripts | 220.3 |
| Other scripts | 7.7 |
| Stylesheet | 6.1 |
| Jersey 10 font | 3.8 |
| HTML | 3.2 |
| Hammy’s portrait in the tips | 2.3 |
| Tab icon and clouds | 0.9 |

Raise the limit only with a reason in the same change.

## Proposed budgets
Initial compressed JS ≤200 KiB (gzip, all initial chunks); LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 (field p75 when sufficient data exists; lab proxies separately reported); target 60 FPS dragging on documented device; synchronous built-ins ≤50ms on documented fixture. Core line coverage ≥90%, overall ≥80%; no serious/critical axe findings, no TS/lint/boundary errors. Coverage excludes generated code and documented fixtures, not difficult business logic. Browser matrix: modern Chromium, Firefox, WebKit desktop plus iOS Safari and Android Chrome manual/device checks; Playwright emulation is not real-device verification. Exact versions and benchmark profile TBD.

## Release checks
Boot skip/reduced motion; direct CV/project route refresh; window lifecycle/focus/tiling; mobile launcher; legacy shell history/completion/IME; shell pipes/redirection/errors; shared filesystem/editor; jobs/IPC/cancel; durable data with clean desktop; corrupted/quota storage recovery; app failure isolation; keyboard and screen reader navigation; lazy simulation excluded from initial bundle; production smoke and rollback rehearsal. Each milestone runs relevant subset; v1.0 all. Failed mandatory checks block release. Record actual results, not assumed passes.

References: https://web.dev/articles/vitals ; https://www.w3.org/TR/WCAG22/ ; https://playwright.dev/docs/test-intro
