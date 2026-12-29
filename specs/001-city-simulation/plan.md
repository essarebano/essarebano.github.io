# Implementation Plan: Project LM, a living city to watch

**Branch**: `claude/amazing-hypatia-2u46jk` | **Date**: 2026-12-29 | **Spec**: [spec.md](./spec.md)

**Status**: Scope chosen by the owner. Nothing is built yet. The [tasks](tasks.md) cover Milestone 0 only.

## Summary

A desktop app shows a finished, made-up city modeled on all of Makati. Visitors zoom, watch random events and people’s reactions, and turn dials such as rain, traffic, dirty air, rallies, disasters and a zombie apocalypse. Over the years the city changes and keeps its history.

A small model decides what happens and what share of people does what. The app acts it out with the wallpaper’s shapes on a new and larger map. The model comes first, as text in the command line, because that is the cheapest way to learn whether the events and reactions are worth watching. The large map is tested on real devices right after, because that is where performance is decided. See [research](research.md).

## Technical Context

**Language/Version**: TypeScript 6 on Node 26, as in the rest of the workspace

**Primary Dependencies**: React 19 and `@portfolio/ui` for the window, three.js for 3D. No new library.

**Storage**: localStorage, two records. See [the app contract](contracts/app.md#records-in-the-browser).

**Testing**: Node’s test runner for the model, Playwright and axe for the app, and automatic runs of a hundred cities

**Target Platform**: The browsers of the current site, on GitHub Pages

**Project Type**: An app in the desktop of an existing static site, with one new headless package

**Performance Goals**: 30 images a second at every zoom step on the owner’s laptop, and 20 on the phone and tablet. A step of the model in less than 0.5 ms.

**Constraints**: No backend, no tracking and no looser content policy. The desktop’s own download does not grow. The app adds at most 300 KiB up to its first picture, to be confirmed in Milestone 1.

**Scale/Scope**: Ten districts, 150 resident groups, about 25 kinds of events, 8 conditions, 40 named households and about 80 story pieces in the full version

## Constitution Check

Checked against the [constitution](../../.specify/memory/constitution.md) before the research and again after the owner’s answers.

| Principle | Result | How |
| --- | --- | --- |
| I. Nothing made up about real people | Pass | A made-up city with made-up names. Rallies and disasters follow the [content contract](contracts/content.md). |
| II. The owner decides scope | Pass | The large questions are answered in the [spec](spec.md#clarifications). Two small ones stay visible. A decision record is the first task. |
| III. Evidence before merge | Pass | Each user story has a check in the [quickstart](quickstart.md), and the wallpaper’s tests stay as they are. |
| IV. Small parts with clear borders | Pass | The model has no page or picture. Its first consumer is the command line in the same milestone. |
| V. It works for every visitor | Pass | Text beside the picture, a simple map without 3D, reduced motion, and all controls by keyboard |
| VI. Light, local and private | Pass | Loaded on demand with its own size budget. Local records only. |
| VII. Simple first | Pass | One new package instead of two, no separate app, no worker and no new library |

## Project Structure

### Documentation (this feature)

```text
specs/001-city-simulation/
├── spec.md                What and why
├── research.md            Findings, sources and decisions
├── plan.md                This file
├── data-model.md          The state and its rules
├── contracts/
│   ├── simulation.md      The model’s functions and the command line
│   ├── app.md             Window, zoom, controls, saves and limits
│   └── content.md         Rules for stories and lines
├── quickstart.md          How to check each milestone
├── checklists/
│   └── requirements.md    Quality check of the spec
└── tasks.md               Tasks for Milestone 0
```

### Source Code (repository root)

```text
packages/city/src/           The model. No React, three.js, page or clock.
├── index.ts                 What others may use
├── random.ts                Whole-number random streams
├── map.ts                   Ten districts and how they connect
├── city.ts                  Start and step
├── settings.ts              The dials
├── weather.ts, streets.ts   Rain, water, air and traffic
├── events.ts                What can happen, where, and its stages
├── reactions.ts             Who does what, and why
├── people.ts, places.ts     Residents, rent and buildings
├── outbreak.ts              Later: what spreads, for sickness and zombies
├── problems.ts, records.ts
└── stories/                 Later: matching, chronicle and the written pieces

apps/web/src/city/           The app, loaded when it opens
├── City.tsx                 The window: clock, speeds, panels and text
├── stage.ts                 The picture, camera, zoom and detail
├── map/                     One file for each district, from shared parts
├── people.ts                Who is on the street, and how each reaction looks
├── traffic.ts               Vehicles on the roads in view
└── SimpleMap.tsx            The map without 3D

scripts/run-city.mjs         The command line
tests/city/, tests/e2e/city.spec.ts
```

**Structure Decision**: The model is a package, as the runtime and the shell are. The app lives in `apps/web` beside the other apps. It may import these files from `desktop/wallpaper/`, and no others: `list`, `palette`, `sky`, `people`, `vehicles`, `props`, and the materials in `solid`. A lint rule holds that list, because it is what has to move if the city moves out. The wallpaper never imports the city.

```mermaid
flowchart LR
  Dials[Dials and events started by hand] --> Model[packages/city]
  Seed[City number] --> Model
  Model --> View[State of the half hour]
  Model --> Shares[Who does what]
  Model --> Records[Records with causes]
  View --> Stage[Picture in the City app]
  Shares --> Stage
  Art[Shapes shared with the wallpaper] --> Stage
  Records --> Text[Text, reasons and chronicle]
```

## Milestones

Each one is a separate pull request or a few. The size compares them with each other.

| # | Milestone | Delivers | Size | Go on only if |
| --- | --- | --- | --- | --- |
| 0 | **City in text** | The model with ten districts, dials, a handful of events, reactions and residents, and `pnpm city` | Medium | The owner enjoys reading a few days, SC-004, SC-006 and SC-007 hold, and events don’t feel alike |
| 1 | **The map, and a test of its weight** | The app window, moving and zooming across all ten districts, day and night, people and traffic. Three districts are finished, and the others are simple but have the full number of shapes. User Story 1. | Large | SC-008 holds on the owner’s laptop, tablet and phone. This is the first point to decide between staying and [moving out](#when-to-move-out). |
| 2 | **Events, reactions and dials** | Small events, rallies, strikes, traffic, rain, floods and dirty air, with visible reactions and lines from people. User Stories 2 and 3. **The first version worth publishing.** | Large | People recognize the reactions (SC-002) |
| 3 | **Disasters** | Typhoon, deep flood, earthquake, fire, ashfall, heat, blackout and an outbreak of sickness, with damage and repair. The other seven districts are finished. User Story 4. | Large | The same flood ends differently with a warning (SC-004), and the owner has read every text |
| 4 | **The zombie outbreak** | First in text with `pnpm city --start zombies`, then on the map: the turned, barred doors, closed bridges, noise, the cure, three endings and the way back. User Story 8. | Medium | Each ending is common enough (SC-012), the map reads at a glance (SC-013), and nobody who tries it finds it cruel |
| 5 | **Years** | Faster speeds, districts that fill and empty, social problems on the street, and reasons for every number. User Story 5. | Medium | The years are worth watching in the picture, not only in text |
| 6 | **Stories, saves and links** | Following a household, the chronicle, saving and sharing. User Stories 6 and 7. Closes E02 in [#16](https://github.com/essarebano/essarebano.github.io/issues/16). | Medium | Five people have tried it |

Saving the city between visits arrives with Milestone 6. Until then it starts new each time, as the wallpaper does.

**Possible additions after that**: the Bakunawa as a second apocalypse. The model needs one more event and no new rules, but the serpent needs its own art, text and a proper source.

## When to move out

The owner wants to move the city to its own repository if the portfolio can’t handle it. The trigger decides the remedy, because the two problems differ.

| Sign | Measured by | Remedy |
| --- | --- | --- |
| The city is too slow beside the desktop, but holds SC-008 when it runs alone | The owner’s devices, at the end of each milestone. Compare the app with a bare test page. | A page of its own on this site, opened from the app’s icon |
| It is too slow alone as well | The same | Fewer shapes and people. Moving does not help. |
| It needs more than 500 KiB up to its first picture | The size test | Split it further. If that fails, a page of its own. |
| It adds more than five minutes to the GitHub checks, or its releases often hold up the portfolio’s | The check’s run time | Its own repository. The model moves as it is, and the shared drawing files become a package. |

To keep this cheap: the model stays a package, the list of shared files stays short, and the app talks to the desktop only through its window, theme, motion setting and storage.

## Changes to existing parts

| Part | Change | When |
| --- | --- | --- |
| `package.json`, `eslint.config.mjs` | `pnpm city`, a type check of the new package, and lint rules for the model | 0 |
| Decision record, [roadmap](../../docs/portfolio-os/ROADMAP.md) and [specification](../../docs/portfolio-os/SPEC.md) | The simulation concept is chosen | 0 |
| `apps/web/src/desktop/apps.ts` and `main.tsx`, `packages/ui/src/Icon.tsx` | The eighth app and its icon | 1 |
| `apps/web/src/desktop/main.tsx` | The wallpaper also rests while the city is visible. It already has this state for full-size windows. | 1 |
| Tests that expect seven apps, the accessibility scan, device sizes and budgets | One more app each | 1 |
| Storybook and its completeness test | Entries for the districts and reactions | 1 and 2 |
| `NOTICE.md`, the architecture page and a guide to the city | New designs, texts and parts | 1 and later |
| `apps/web/src/desktop/links.ts` | A city number in the link | 6 |

## Before Milestone 1

1. The owner has read a few cities in text and says whether they are worth drawing.
2. The owner names the districts (E1) and confirms the title (E2) before Milestone 2 is published.
3. Someone opens the sources in the [local facts](research.md#6-local-facts) and [reactions](research.md#5-how-people-really-react).
4. The owner reviews the [constitution](../../.specify/memory/constitution.md).
5. `/speckit-tasks` writes the tasks for Milestone 1.

## Complexity Tracking

| Addition | Why needed | Simpler alternative rejected because |
| --- | --- | --- |
| `packages/city` | The model has to run in Node for a hundred test cities, must not touch the page, and may have to move out | Inside the app, nothing would stop it from reading the clock or the screen |
| A second 3D picture on the desktop | Zooming across ten districts can’t be done in the wallpaper’s fixed view | Turning the wallpaper itself into the city would put icons and windows in front of it, and slow down every visit |
