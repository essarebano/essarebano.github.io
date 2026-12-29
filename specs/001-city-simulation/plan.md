# Implementation Plan: A living city simulation

**Branch**: `claude/amazing-hypatia-2u46jk` | **Date**: 2026-12-29 | **Spec**: [spec.md](./spec.md)

**Status**: Draft for the owner’s review. Nothing is built yet. The answers to [D1, D2 and D3](spec.md#open-decisions) come before the tasks.

## Summary

Give the look of the Makati wallpaper to a made-up city that remembers. A small model counts residents in months. It produces weather, damage, issues and records of what happened and why. The page shows it with the art we already have. Stories are written pieces that match those records.

The model comes first, as text in the command line. A trial for this plan showed that the numbers cost almost nothing, about 1 ms for a century, but that a simple version is dull. Its cities only wandered around their first size. So the first milestone has to prove that cities rise and fall in interesting ways before any time goes into the picture. See [research](research.md).

## Technical Context

**Language/Version**: TypeScript 6 on Node 26, as in the rest of the workspace

**Primary Dependencies**: React 19 and `@portfolio/ui` for the page, three.js for 3D. No new library.

**Storage**: localStorage, two records. See [the page contract](contracts/page.md#records-in-the-browser).

**Testing**: Node’s test runner for the model, Playwright and axe for the page, and automatic runs of hundreds of cities

**Target Platform**: The browsers of the current site, on GitHub Pages

**Project Type**: A static web app in the pnpm workspace

**Performance Goals**: 30 pictures a second, stepping down as the wallpaper does. A month of the model in less than 1 ms.

**Constraints**: No backend, no tracking and no looser content policy. First moving picture within 350 KiB, to be confirmed in Milestone 1.

**Scale/Scope**: Six districts, about 60 lots, 90 resident groups, 40 named households, six hazards, six issues and about 80 story pieces in the first full version

## Constitution Check

Checked against the [constitution](../../.specify/memory/constitution.md) before the research and again after the design.

| Principle | Result | How |
| --- | --- | --- |
| I. Nothing made up about real people | Pass | A made-up city. Rules and a test in the [content contract](contracts/content.md). Depends on D3. |
| II. The owner decides scope | Open | Waits for D1 to D3. A decision record follows the approval. |
| III. Evidence before merge | Pass | Each user story has a check in the [quickstart](quickstart.md), and the wallpaper’s tests stay as they are. |
| IV. Small parts with clear borders | Pass | The model has no page or picture. Two new packages, each with a consumer from its first day. |
| V. It works for every visitor | Pass | Text beside the picture, a 2D view, reduced motion, and all controls by keyboard |
| VI. Light, local and private | Pass | Static files and local records only. Its own size budget. |
| VII. Simple first | Pass | No worker, no engine and no new library. The new packages are explained [below](#complexity-tracking). |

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
│   ├── page.md            Address, controls, saves and limits
│   └── content.md         Rules for stories and choices
├── quickstart.md          How to check each milestone
├── checklists/
│   └── requirements.md    Quality check of the spec
└── tasks.md               Not written yet. Comes from /speckit-tasks.
```

### Source Code (repository root)

```text
packages/city/src/           The model. No React, three.js, page or clock.
├── random.ts                Whole-number random streams
├── city.ts                  Start, step, save and open
├── people.ts                Groups, births, deaths and moves
├── lots.ts                  Homes, jobs, rent and buildings
├── weather.ts, hazards.ts
├── issues.ts, choices.ts
├── records.ts               What happened, and why
└── stories/                 Matching, chronicle and the written pieces

packages/city-art/src/       Moved from apps/web/src/desktop/wallpaper/
├── list.ts, palette.ts, sky.ts, props.ts
├── people.ts, vehicles.ts, homes.ts, water.ts
├── solid.ts, flat.ts        The 3D and 2D pictures
└── buildings.ts             New. A building for each lot, size and condition.

apps/city/                   The page. Builds into apps/web/dist/city/.
├── index.html, vite.config.ts
└── src/
    ├── main.tsx             Clock, speeds and saves
    ├── Stage.tsx            The picture
    ├── street.ts            The sample of residents on the street
    └── panels/              Why, choices, chronicle and assumptions

apps/web/src/desktop/wallpaper/   Keeps its calendar, events, crowd and world
scripts/run-city.mjs         The command line
tests/city/, tests/e2e/city.spec.ts
```

**Structure Decision**: Three parts with one direction. `apps/city` reads `packages/city` and `packages/city-art`. `apps/web` reads only `packages/city-art`. Neither package reads the other. ESLint gets a rule for each, so the wallpaper can’t load the model by accident (FR-002).

How the parts work together:

```mermaid
flowchart LR
  Seed[City number and answers] --> Model[packages/city]
  Model --> View[State of the month]
  Model --> Records[Records with causes]
  Records --> Stories[Stories and chronicle]
  Records --> Why[Why panel]
  View --> Stage[Stage in apps/city]
  Art[packages/city-art] --> Stage
  Art --> Wallpaper[Desktop wallpaper]
```

## Milestones

Each one is a separate pull request or a few, and can be published without the next. The size compares them with each other.

| # | Milestone | Delivers | Size | Go on only if |
| --- | --- | --- | --- | --- |
| 0 | **City in text** | `packages/city` with people, homes, jobs, rent and records, and `pnpm city` | Medium | 100 cities meet SC-002 and SC-003, and the owner enjoys reading a few histories. If not, change the loops or stop here. |
| 1 | **City in the picture** | First, the art moves to its package with nothing else changed. Then `/city/` with the clock, three speeds, changing lots, the street and the text beside it. **User Story 1. The first version worth publishing.** | Large | The wallpaper’s tests pass unchanged, the size budget holds, and it runs well on the owner’s devices |
| 2 | **Weather, catastrophes and reasons** | Seasons, six hazards, damage and recovery, and the why panel. User Stories 2 and 3. | Large | The same storm ends differently in two cities (SC-004) |
| 3 | **Issues and choices** | Six issues, about 12 choices, and “How this city thinks”. User Story 4. | Medium | The owner has read every text, and no answer always wins (SC-005) |
| 4 | **Stories** | 40 households, about 80 pieces, following, and the chronicle. User Story 5. | Medium | Repeats stay within SC-007 |
| 5 | **Keep and share** | Saves, links, a page in Projects and Storybook entries. User Story 6. Closes E02 in [#16](https://github.com/essarebano/essarebano.github.io/issues/16). | Small | Five people have tried it (SC-006) |

Milestone 1 starts with the riskiest move for the existing site, so that pull request changes no behavior. It moves files, fixes imports and runs every wallpaper test. Within it, ten lots are tried before all 60 are drawn.

The first minute is designed, not left to chance. A new city opens shortly before a building is finished, in the afternoon, so something changes early (SC-001).

## Changes to existing parts

| Part | Change |
| --- | --- |
| `apps/web/src/desktop/wallpaper/`, `workshop/`, `scripts/render-makati.mjs` | Import the shared drawing from the package |
| `eslint.config.mjs` | Borders for the new packages. No `Math.random`, `Date` or `Math.sin` in the model. |
| `package.json` | `pnpm build` also builds the city, before Storybook. `pnpm city` runs the model. |
| Desktop reset | Keeps `portfolio.city.` records, as it keeps the office’s |
| `NOTICE.md` | The new paths of the wallpaper’s designs, and the city’s own designs and texts |
| Documentation | A guide to the city, a decision record, the architecture page, the roadmap and the changelog |
| Sitemap, accessibility scan, device sizes and budgets | One more page each |

The release archive and the approval step stay as they are, because the city becomes part of the same build.

## Before the tasks

1. The owner answers D1, D2 and D3, and picks a name.
2. The owner reviews the [constitution](../../.specify/memory/constitution.md).
3. The answers go into the spec, and ADR 0013 records the ones that are costly to reverse.
4. Someone opens the sources in the [local facts](research.md#5-local-facts).
5. `/speckit-tasks` writes the tasks for Milestone 0 only. Later milestones get theirs once the one before has passed.

## Complexity Tracking

| Addition | Why needed | Simpler alternative rejected because |
| --- | --- | --- |
| `packages/city` | The model has to run in Node for hundreds of test cities, and must not touch the page | Inside the app, nothing would stop it from reading the clock or the screen |
| `packages/city-art` | Two apps draw with the same shapes, and apps can’t import each other | Copies would drift apart. One shared app would make the desktop carry the city. |
| `apps/city` | A separate piece with its own page and budget, as requested | A page inside `apps/web` is possible and slightly smaller, but harder to move out later |
