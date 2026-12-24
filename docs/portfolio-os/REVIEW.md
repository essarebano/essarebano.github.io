# Review of Portfolio OS specification v1.2

> **Historical snapshot, 2 December 2026.** Kept unchanged as a record. For today’s code see [Architecture](ARCHITECTURE.md), and for progress see the [roadmap](ROADMAP.md#status).

**Scope.** This review covers the 12 supplied root documents, including the package README and AGENTS, all eight ADRs, and their fit with the current repository. It assesses readiness to plan the rebuild. Implementation, security testing of the future OS, release approval and capacity estimates are separate gates.

For the current code and release gaps, see the [implementation review](IMPLEMENTATION-REVIEW.md). This document preserves the original baseline.

## Baseline verified on 2026-12-02 UTC

| Evidence | Observation |
|---|---|
| Current site | GitHub Pages serves the 0.2.0 terminal over HTTPS. The production deployment and successful workflow refer to `b5f9a17766de6de74330aa7fdb2a5282347c753b`. [Deployment run](https://github.com/essarebano/essarebano.github.io/actions/runs/46642492075) |
| Stack and controls | React/React DOM 19.3.1, Vite 8.4.0, npm lockfile, Node 24 in CI. A PR installs locked dependencies without lifecycle scripts, audits and builds. A main push or dispatch can publish. No tracked typecheck, lint, unit or E2E scripts yet. |
| Browser evidence | Live Chromium checks passed at 1440, 820, 390 and 320 CSS pixels. Checks covered the welcome/version, Fira Code, help, placeholder command output, clearing/replaying the banner and horizontal overflow. The tablet and phone runs used emulated touch. These observations are a starting point for F01, not a committed parity suite or physical-device certification. |
| Local behavior | Terminal starts open, owns transient React state and history, uses a native input caret, and serves a first-visit splash that may wait up to 1.5 seconds. The splash has a custom blink. The current app has no guest filesystem, OS runtime or professional HTML routes. |
| Recovery | No remote Git tags were present at inspection. The Pages artifact ZIP from the deployment was retrieved and its SHA-256 matched GitHub’s recorded digest, `f0209e4f5a0e737eef32c9ff4a806b564be4fe9d138cc991718d14674f3e86a9`. The hosted artifact had a short expiry. F01 still needs an owner-approved baseline tag, durable retention and rollback verification. |

## Findings and resolutions for planning

| Area | Resolution and verification gate |
|---|---|
| Release authorization | The existing workflow publishes pushes to main, including docs-only changes. Keep this proposal on a review branch. F02 separates validation from production and tests the release gate. For transition, the owner may approve a gate-only PR first, or explicitly approve the old workflow’s deployment for a particular merge. D05 is the first planned public OS replacement. |
| First release and application count | 0.3 delivers internal engineering work. In 0.4 ship Terminal, Profile & CV, Project explorer and basic Settings. Add File explorer and Text editor in 0.5, System monitor in 0.7, and Architecture viewer and the selected simulation in 0.9. Q01 verifies all nine applications. |
| Persistence sequencing | D01/D04 start with geometry, preferences and history. V01 extends storage to file revisions; W01 adds layout/migration coverage. Reload restores durable data, reopening an app restores clamped geometry, and windows, processes and cwd start fresh. Validate adapters and fallback before choosing a wrapper. |
| Shared files and background jobs | P07 needs a real Terminal consumer in 0.5. V01/V02 include minimal list/read and a save–read–reload test. S02 supplies the small foreground/background execution contract needed by the shell. R01 adds scheduling, IPC and job-management coverage. |
| Content and routing | Preserve the eight commands and interaction semantics. Preserve baseline-only copy snapshots as 0.2 evidence. Reuse the same interaction assertions in D04 and provide new output expectations for the owner-approved replacements for the three Lorem responses. D03 must emit real static HTML at each professional route, with functioning internal links, correctly based assets and a downloadable CV. The root splash cannot be a dependency of these pages. |
| Styles, motion and security | Keep Fira Code and Dracula inside Terminal. The new desktop uses the supplied classic Macintosh direction and original assets. F03/D04 test the real input caret, keyboard editing, touch and reduced motion. Validate movable windows, locally bundled demos and assets under the production CSP. Third-party embeds need a specific design/security review before relaxing policy. |
| Bot access and observability | Public Pages is suitable for the public portfolio. Treat crawl preferences, availability checks, simulated process metrics and visitor analytics as different capabilities. The [security](SECURITY.md) and [deployment](DEPLOYMENT.md) documents specify their limits and decision points. |
| Quality targets and open inputs | The product requirements and approved ADRs are the planning baseline. The thresholds, detailed parser/limits, exact platform matrix and ADR 0008 remain proposed where the package says so. Named open inputs have owners and gates in the [roadmap](ROADMAP.md). No career facts, availability targets or release dates have been assumed. |

## Source mapping

[Product](SPEC.md) retains P01–P12 and the app catalog. [Architecture](ARCHITECTURE.md), [design](DESIGN.md), [runtime](RUNTIME.md), [shell](SHELL.md) and [filesystem](FILESYSTEM.md) define subsystem ownership and behavior. [Testing](TESTING.md), [security](SECURITY.md) and [deployment](DEPLOYMENT.md) define cross-cutting acceptance. [The roadmap](ROADMAP.md) maps all 18 supplied backlog IDs to dependencies and evidence. The [eight ADRs](../decisions/) preserve their original status and text. The supplied package README is reconciled with the project's [existing README](../../README.md) and the [agent instructions](../../AGENTS.md) point to the relocated documents.

Source archive SHA-256: `404e615673633b816afc074ea07545f4466e26fcd1253f20c394885d9d0767e8`.
