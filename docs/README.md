# Documentation map

Start with the task. Read only the documents for the area you are changing.

| I want to | Read |
| --- | --- |
| Set up, make a change and open a PR | [Workflow](WORKFLOW.md) |
| Release, roll back or find an old build | [Releasing](RELEASING.md) |
| Find code or follow data through the app | [Architecture](portfolio-os/ARCHITECTURE.md) |
| Add an app to the desktop | [Adding an application](portfolio-os/ARCHITECTURE.md#adding-an-application) |
| Change the public text or the CV | [Content](portfolio-os/CONTENT.md) |
| Change the office | [Office](portfolio-os/OFFICE.md) |
| Change the desktop wallpaper | [Wallpaper](portfolio-os/WALLPAPER.md) |
| Support another screen, input or slower device | [Devices](portfolio-os/DEVICES.md) |
| Change the Terminal or its companion | [Terminal](portfolio-os/TERMINAL.md) |
| Change controls, themes or window motion | [Design](portfolio-os/DESIGN.md) |
| Reuse code or add an asset, font or library | [License](../LICENSE) and [notices](../NOTICE.md) |
| Plan a larger feature with Spec Kit | [Constitution](../.specify/memory/constitution.md), then the feature’s folder in [specs/](../specs/). The first is a [living city simulation](../specs/001-city-simulation/plan.md), which is not built yet. |
| See what is planned and why | [Specification](portfolio-os/SPEC.md), [roadmap](portfolio-os/ROADMAP.md) and [open issues](https://github.com/essarebano/essarebano.github.io/issues) |

## Contracts

These describe current behavior and the target for planned work. Each says which parts exist today.

- [Runtime](portfolio-os/RUNTIME.md), [filesystem](portfolio-os/FILESYSTEM.md) and [shell](portfolio-os/SHELL.md)
- [Security](portfolio-os/SECURITY.md), [quality gates](portfolio-os/TESTING.md) and [deployment policy](portfolio-os/DEPLOYMENT.md)

## Decisions

[Decision records](decisions/) explain choices that are costly to reverse. Add a numbered file for a new one, with **Status**, **Decision** and **Consequences**. Give it a short name in [documents.ts](../apps/web/src/desktop/documents.ts), which the Architecture app and its links use.

## History

These are dated snapshots. Check the code before relying on them.

- [Implementation review](portfolio-os/IMPLEMENTATION-REVIEW.md), at `32da862`
- [Specification review](portfolio-os/REVIEW.md), 2 December 2026
- [Original architecture proposal](https://github.com/essarebano/essarebano.github.io/pull/5), merged 2 December 2026
