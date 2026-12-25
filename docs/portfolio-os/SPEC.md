# Portfolio OS — approved product specification v1.2

Approved product direction. Seven of nine applications are registered, and all seven are in the launcher. System monitor and the interactive simulation are not built. See the [roadmap](ROADMAP.md#status) for remaining work. The package version remains 0.2.0. A version number alone does not identify the deployed build.

## Purpose
Equal emphasis on professional portfolio, engineering showcase and experimental playground. Minimal, polished Classic Macintosh-inspired desktop; original assets. Rebuild from scratch in existing repository, preserving terminal behavior and version history. Publish foundation when ready; complete nine-app scope by v1.0.

## Requirements
| ID | Requirement | Milestone | Acceptance |
|---|---|---|---|
| P01 | Skippable short boot and clean desktop | 0.4 | Skip works immediately; reduced motion bypasses animation |
| P02 | Floating desktop windows | 0.4 | Open, focus, drag, resize, minimize, maximize, restore, close; reachable controls |
| P03 | Mobile launcher/fullscreen apps | 0.4 | Touch navigation and back/home work without desktop dragging |
| P04 | Professional profile, CV, projects | 0.4 | Real verified content; downloadable CV; no placeholder claims |
| P05 | Direct professional URLs | 0.4 | Direct requests and refresh work on GitHub Pages without boot |
| P06 | Existing terminal behavior | 0.4 | Characterization tests pass; deliberate content improvements documented |
| P07 | Shared virtual filesystem and editor | 0.5 | Terminal/editor/explorer see consistent files; reload preserves guest files |
| P08 | Advanced restricted shell | 0.6 | Grammar and error cases in SHELL.md pass |
| P09 | Jobs, scheduler, IPC, monitor | 0.7 | Cancellation, message delivery and cleanup tested |
| P10 | Tiling, settings, persistence | 0.8 | Layout switching, reset, migration and clean startup tested |
| P11 | Architecture viewer and one simulation | 0.9 | Real documentation and playable demo; lazy loaded |
| P12 | Quality and stable release | 1.0 | All required acceptance scenarios pass; human approval |

## Application catalog
Terminal; Profile (career timeline, skills and CV); Projects (case studies and embedded demos); File explorer (bundled project files and the visitor’s saved files); Text editor (plain text and shell scripts, unsaved changes warning); Settings; System monitor; Architecture (documentation viewer); Interactive simulation (concept TBD). Only functional applications appear in default launcher. No account, remote guest storage, real OS access or backend required initially. Analytics adapter is no-op; custom service future scope.

## Session policy
Every fresh page load starts with no open windows or running jobs, except the one app or document that its address names. See [ADR 0003](../decisions/0003-clean-desktop-persistence.md). Restore preferences, guest files, terminal history and saved per-app window geometry when reopening, clamped to viewport. No workspace snapshot or restore feature. Current directory and environment reset to defaults. Editor recovery drafts may be offered on reopening, not automatically opened.

## Open decisions
Name, simulation concept, exact browser matrix and final palette. Dependency versions are now pinned in the lockfile. The first icon set, the office and the [wallpaper](WALLPAPER.md) have shipped. Proposed numeric limits in companion specs require validation. No production change authorized by this specification alone.

## Working from this specification

Use [the roadmap](ROADMAP.md) for dependencies and acceptance evidence. The [review](REVIEW.md) records the differences from the live terminal. Each [decision record](../decisions/) tracks its own approval status. The [architecture](ARCHITECTURE.md), [design](DESIGN.md), [runtime](RUNTIME.md), [filesystem](FILESYSTEM.md), [shell](SHELL.md), [security](SECURITY.md), [testing](TESTING.md) and [deployment](DEPLOYMENT.md) documents define the contracts for each work item.

The 0.3 foundation is an internal, reviewable build. The first planned public replacement is 0.4 after D05 approval. On 23 December 2026 the live site already served the office and the desktop at version 0.2.0, while that qualification stayed open in [#10](https://github.com/essarebano/essarebano.github.io/issues/10). Keep publishing the current welcome text and package-derived version when the visitor opens Terminal or runs `banner`. The clean desktop policy applies to the OS entry, so a fresh visit opens the launcher and the visitor chooses Terminal. An [app link](ARCHITECTURE.md#links) opens its one app instead. Direct professional URLs open their content immediately.

### Public content

Begin with one owner-verified case study that explains the problem, Essa’s contribution, a design decision and what a visitor can try. Link the demo and source where public. A candidate for owner review is the [shopping list built with Valtio](https://github.com/essarebano/react-shopping-list-valtio). Add concrete examples to Skills and Experience and a downloadable, approved CV. A public contact link in Profile is a recommendation, pending Essa’s choice. The shared preview copy must receive owner approval before D03 passes.
