# Portfolio OS delivery roadmap

## Status

Checked on 1 January 2027. The [issue tracker](https://github.com/essarebano/essarebano.github.io/issues) is the live record.

| Work | State |
| --- | --- |
| F01, F02 — Baseline and workspace | Closed in [#6](https://github.com/essarebano/essarebano.github.io/issues/6) |
| F03, D01 — Controls and first window | Closed in [#7](https://github.com/essarebano/essarebano.github.io/issues/7) |
| D02, D04 — Desktop, phone, Terminal and Settings | Closed in [#9](https://github.com/essarebano/essarebano.github.io/issues/9) |
| D03 — Public portfolio | Pages and apps work. [#8](https://github.com/essarebano/essarebano.github.io/issues/8) is open and waits for the first approved case study. The CV stays off the site, as [ADR 0012](../decisions/0012-simple-profile.md) records. |
| D05 — First public release | Closed in [#10](https://github.com/essarebano/essarebano.github.io/issues/10). Checks on physical devices continue in [#17](https://github.com/essarebano/essarebano.github.io/issues/17). |
| V01, V02 — Files, explorer and editor | Closed in [#11](https://github.com/essarebano/essarebano.github.io/issues/11) and [#12](https://github.com/essarebano/essarebano.github.io/issues/12) |
| S01 — Parser | Merged in [#33](https://github.com/essarebano/essarebano.github.io/pull/33) |
| S02 — Shell execution | Open in [#13](https://github.com/essarebano/essarebano.github.io/issues/13) |
| R01, R02 — Jobs and System monitor | Open in [#14](https://github.com/essarebano/essarebano.github.io/issues/14) |
| W01 — Tiling and Settings | Closed in [#15](https://github.com/essarebano/essarebano.github.io/issues/15) |
| E01 — Architecture viewer | Shipped. Runtime examples wait for R02. |
| E02 — Simulation | Open in [#16](https://github.com/essarebano/essarebano.github.io/issues/16). It needs a concept from the owner. |
| Q01 — Stable release | Open in [#17](https://github.com/essarebano/essarebano.github.io/issues/17) |

The office homepage and the [live wallpaper](WALLPAPER.md) shipped outside this plan. Most of the usability work in #66 to #83 shipped in [#90](https://github.com/essarebano/essarebano.github.io/pull/90). The contact links in [#68](https://github.com/essarebano/essarebano.github.io/issues/68) followed in [#101](https://github.com/essarebano/essarebano.github.io/pull/101) and [#115](https://github.com/essarebano/essarebano.github.io/pull/115). The name and links on the office in [#66](https://github.com/essarebano/essarebano.github.io/issues/66) were completed in [#102](https://github.com/essarebano/essarebano.github.io/pull/102) and [#122](https://github.com/essarebano/essarebano.github.io/pull/122). [#67](https://github.com/essarebano/essarebano.github.io/issues/67), [#79](https://github.com/essarebano/essarebano.github.io/issues/79) and [#83](https://github.com/essarebano/essarebano.github.io/issues/83) are still open.

## Plan

Version 0.3 is the internal foundation, 0.4 is the first public OS release, and 1.0 completes nine applications. Each row is a reviewable unit of work. Milestone order expresses dependencies, not calendar estimates. Estimate after the baseline audit and first vertical slice.

| Work item | Needs | Requirements | Deliverable and evidence to close |
|---|---|---|---|
| **0.3 · F01 — Capture the baseline** | Current production SHA | P06, P12 | Verify the deployed SHA and downloaded artifact against the [review](REVIEW.md). Preserve a durable rollback copy and configuration. Tag the actual commit with owner approval. Commit repeatable tests for all eight commands, welcome/version replay, input history/draft, Tab, case, IME, errors, clear and touch. Separate stable interaction assertions from 0.2-only copy snapshots. |
| F02 — Reproducible workspace and release controls | F01 | P12 | Pin compatible Node and pnpm versions, migrate to one frozen lockfile, strict TS/Vite, boundaries and CI. Add packages with their first consumer. A PR and main push validate the build; only an explicitly approved production release can publish. Prove this before merging migration work under the current auto-deploy workflow. |
| F03 — Interaction and theme primitives | F02 | P01–P03, P12 | Document tokens, original/licensed assets, focus and motion. Demonstrate keyboard/touch menu and window controls, the Terminal theme, and a visible focused caret with reduced-motion behavior. |
| **0.4 · D01 — First window** | F02, F03 | P02, P10 | Register one real app in the headless runtime, test singleton focus, stacking, clamping, resize, minimize/maximize/restore/close, error boundary and cleanup. Save geometry through a small adapter. |
| D02 — Desktop and mobile entry | D01 | P01, P03 | Ship immediately skippable boot, accessible desktop launcher and switcher, mobile fullscreen navigation, and an empty desktop after reload (since #81, a reload keeps the app in the address). Only working apps appear. Verify touch keyboard and back/home. |
| D03 — Public portfolio | F02, F03, owner content; D01 for app surfaces | P04, P05 | Review real profile, skills, experience, case studies, demo assets and redacted CV. Build Profile and Projects plus all five direct route patterns from the same trusted content. Request nested URLs directly, refresh with scripts disabled and download the CV over HTTPS. |
| D04 — Terminal and basic Settings | D01, D02, shared content from D03 | P06, P10 | Run F01’s shared interaction suite on the new Terminal, including welcome/version and replay. Use owner-approved D03 content fixtures for the three responses that replace Lorem. Check focused blinking caret, selection, reduced motion and command shortcuts. Persist local preferences/history and clamped geometry. Jobs, windows, environment and cwd start fresh. |
| D05 — First public release | D01–D04 | P01–P06, P12 | Obtain verified copy, CV and human sign-off. Rehearse rollback, check CSP, mobile, direct routes, access and performance for this milestone. Publish only the approved SHA and record live smoke results. |
| **0.5 · V01 — Mounted VFS** | D04 | P07 | Mount read-only content/system, writable guest home and ephemeral tmp. Expose minimal read/list in Terminal. Prove normalized paths, quotas, safe atomic writes, migration and a visible memory-only fallback. |
| V02 — File explorer and Text editor | V01 | P07 | Edit a guest file, see the same revision in explorer and Terminal, reload, and verify persistence. Test stale writes, unsaved-close and confirmed reset. |
| **0.6 · S01 — Parse the restricted language** | V01 | P08 | Build lexer/parser and registry against the published grammar. Verify quoting, case-preserving args, flags, syntax errors and bounded input before any mutation. |
| S02 — Execute bounded commands | S01, V02, D01 runtime port | P08 | Integrate commands, pipes, redirects, aliases and scripts, plus the minimal cancellable job handle for interactive background work. Test status/output, read-only errors, conflicting redirects, limits, cancellation and legacy parity. |
| **0.7 · R01 — Process services** | S02 | P09 | Add job lifecycle, scheduler and bounded typed IPC. Use fake clocks to verify missed-run policy, no overlap, parent cancellation and cleanup. |
| R02 — System monitor | R01 | P09 | Expose accurate local process states and distinctly labeled simulated metrics. Demonstrate job creation, cancellation and no restored jobs. |
| **0.8 · W01 — Tiling and advanced Settings** | D01, D04, V01 | P10 | Add deterministic tiling, preserve floating bounds and test migration, viewport changes, confirmed data reset and clean startup. |
| **0.9 · E01 — Architecture viewer** | D01, published ADRs; R02 for runtime examples | P11 | Show the actual decisions and diagrams. Verify keyboard navigation and links back to source. |
| E02 — Interactive simulation | D01, approved concept and assets | P11 | Ship one playable, lazy-loaded simulation. Check that its code is absent from initial JS and that close releases resources. |
| **1.0 · Q01 — Stable release** | All earlier work | P01–P12 | Exercise all nine apps and [release gates](TESTING.md). Confirm security/privacy, recovery, keyboard, screen reader, real-device and production smoke evidence. Obtain approval and record release/rollback details. |

## Review and ownership

Essa supplies publishable content, product decisions and release approval. The implementer attaches the actual diff, requirement IDs, tests and results to each PR. The independent critic checks them, and the implementer resolves findings before human review. Track progress by work-item ID, PR and evidence link. A roadmap row is complete only after its acceptance evidence exists. The F01/F02 foundation work is complete in [#6](https://github.com/essarebano/essarebano.github.io/issues/6). D01, D02 and D04 are tracked in [#7](https://github.com/essarebano/essarebano.github.io/issues/7) and [#9](https://github.com/essarebano/essarebano.github.io/issues/9). [#41](https://github.com/essarebano/essarebano.github.io/pull/41) delivered W01, reusable controls and the D03 preview. D03 still depends on verified content and a reviewed CV.

| Decision or input | Needed by | How it is settled |
|---|---|---|
| Browser/device versions, sample device and budget fixtures | F01/F02 before enforcing performance gates | Record reproducible versions and data sizes. Label lab and field evidence separately. |
| Tool versions, storage strategy, quotas, shell limits | F02, V01 and S01/S02 respectively | Validate proposals with a narrow spike and test, record consequential changes through an ADR and owner review. Dexie and Release Please are optional proposals. |
| Public name, visual assets and fallback type | F03/D05 | Use “Portfolio OS” as a working title. Confirm original branding, the [asset licenses](../../NOTICE.md) and an accessible palette before public launch. |
| Profile, experience, project facts, CV, optional contact channel | D03 | Owner reviews the exact published content and download. |
| Availability monitoring and alert destination | D05, if ongoing alerts are wanted | Choose the service and recipient before enabling alerts. Post-deployment smoke checks remain part of D05. |
| Simulation concept | E02 | Owner selects a concept, inputs and observable completion condition before implementation. |

Future custom analytics, bot enforcement at the edge and VPS hosting each need their own decision, privacy/security review and approval. See [deployment](DEPLOYMENT.md) and [security](SECURITY.md).


## Parallel work and handoffs

- D02’s launcher, mobile navigation and Settings, D03’s content validation and direct pages, and D05’s offline rollback rehearsal can proceed independently. The D03 apps and D02/D04 share the window host. D04 imports the approved D03 projection for `projects`, `skills` and `experience`. D05’s candidate assessment depends on all 0.4 slices and publication needs approval for that SHA.
- After V01 supplies the mounted filesystem, V02 cross-app editing, the S01 parser and W01 tiling/preferences can proceed in parallel. Keep W01’s destructive reset tied to the VFS contract. S02 integrates the parser and shared VFS behavior after V02, and R01/R02 follow S02’s cancellable job handle.
- E01 can render existing ADRs and architecture diagrams independently of R02 after the first window is available. Runtime examples depend on R02. E02 can proceed alongside E01 once the owner approves the simulation and its completion criteria. Q01 integrates the full stack after the feature and release prerequisites.
