# Tasks: Project LM, a living city to watch, Milestone 0

**Input**: Design documents from `specs/001-city-simulation/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/simulation.md)

**Scope**: The city in text. It has no window, picture, saves or stories. Later milestones get their tasks when the one before has passed, because its result can change them.

**Tests**: Included, because the [constitution](../../.specify/memory/constitution.md) asks for evidence. Write each test first and see it fail.

**Format**: `[ID] [P?] [Story] Description`. **[P]** means that it can be done at the same time as its neighbors. Story labels point to the [user stories](spec.md#user-scenarios--testing-mandatory).

## Phase 1: Setup

- [ ] T001 Record the owner’s answers as an accepted decision in `docs/decisions/0013-city-app.md`, list it in `apps/web/src/desktop/documents.ts`, and update E02 and the simulation rows in `docs/portfolio-os/ROADMAP.md` and `docs/portfolio-os/SPEC.md`
- [ ] T002 Create the package `@portfolio/city` with `packages/city/package.json`, `packages/city/tsconfig.json` without DOM types, and an empty `packages/city/src/index.ts`. Add its type check and a `city` script to `package.json`, and update `pnpm-lock.yaml`.
- [ ] T003 Add failing cases to `tests/lint/import-boundaries.test.mjs`, then rules to `eslint.config.mjs`: `packages/city` can’t import React, three.js or another workspace, or use `Date`, timers, storage, the network, `Math.random`, `**` or the inexact `Math` functions named in `contracts/simulation.md`

## Phase 2: Foundation

These block every story.

- [ ] T004 [P] Test and write whole-number random streams, by seed and name, in `tests/city/random.test.mjs` and `packages/city/src/random.ts`. Compare with a fixed list of expected numbers, so that any change is noticed.
- [ ] T005 [P] Describe the ten districts, their connections, homes, jobs, services and heights from [data-model.md](data-model.md#district) (`District.homes`, `District.jobs`, `District.drains`, `District.clinics`, `District.transport`, `District.height`) in `packages/city/src/map.ts`, and check the ranges and that every district can be reached in `tests/city/map.test.mjs`
- [ ] T006 Write the city’s state, `createCity`, `next` and `now` in `packages/city/src/city.ts` and export them from `packages/city/src/index.ts`, with `City.seed`, `City.step`, `City.changes` and `City.districts` as defined in [data-model.md](data-model.md#city). Test in `tests/city/city.test.mjs` that `now` can’t change the city and that the same seed gives the same state.
- [ ] T007 Write records with causes in `packages/city/src/records.ts`, with the fields of `Record` in [data-model.md](data-model.md#record-story-and-chapter). Test in `tests/city/records.test.mjs` that a record without a cause is refused.
- [ ] T008 Write `scripts/run-city.mjs` with `--seed` and `--days`, which prints the date, the hour and new records. It says plainly when an option is wrong.

**Checkpoint**: `pnpm city --seed 7 --days 1` prints an empty but dated day, twice the same.

## Phase 3: User Story 2 - See things happen, and how people react (Priority: P1) 🎯

**Goal**: A day that reads like a diary, with events that people respond to in different ways.

**Independent Test**: `pnpm city --seed 7 --days 3` tells of events with a place, a cause, stages and reactions.

- [ ] T009 [P] [US2] Test and write the weather by season and hour, with water and air in each district (`District.water`, `District.air` in [data-model.md](data-model.md#district)), in `tests/city/weather.test.mjs` and `packages/city/src/weather.ts`
- [ ] T010 [P] [US2] Test and write traffic by hour, rain and connection (`District.traffic` in [data-model.md](data-model.md#district)) in `tests/city/streets.test.mjs` and `packages/city/src/streets.ts`
- [ ] T011 [US2] Test and write events in `tests/city/events.test.mjs` and `packages/city/src/events.ts`, following `Event.place`, `Event.stage`, `Event.strength` and `Event.causes` in [data-model.md](data-model.md#event). Start with six kinds that differ most: stalled bus, street game, rally, fiesta, flood and fire. Include the pacing, and one event that causes another.
- [ ] T012 [US2] Test and write reactions in `tests/city/reactions.test.mjs` and `packages/city/src/reactions.ts`: shares by stage, distance and group from the factors in [data-model.md](data-model.md#reaction), and `District.memory` from [data-model.md](data-model.md#district). Cover checks 2 and 3 of [the checks that always hold](data-model.md#checks-that-always-hold), and at least four kinds of reaction for each event.
- [ ] T013 [US2] Print each event in `scripts/run-city.mjs` with its stage, cause and what people do, plus one line from a person whose reason is one that the model used. Keep the lines in `packages/city/src/lines.ts` and follow `contracts/content.md`.

**Checkpoint**: Three days with three seeds read differently, and nobody panics for the sake of drama.

## Phase 4: User Story 3 - Turn the dials (Priority: P1)

**Goal**: Conditions can be held and events started, and both are named as causes.

**Independent Test**: The same seed with a storm, with gridlock and with a rally gives three clearly different days.

- [ ] T014 [US3] Test and write the dials for weather, flood water, traffic, air, crowds, unrest, residents, random events and disasters in `tests/city/settings.test.mjs` and `packages/city/src/settings.ts`, with the steps in [data-model.md](data-model.md#setting). Unknown names and steps change nothing. `release` returns all of them and keeps what happened. Leave out sickness and the apocalypse until they exist.
- [ ] T015 [US3] Add `start` to `packages/city/src/events.ts` with its place and warning, and cover an impossible place in `tests/city/events.test.mjs`
- [ ] T016 [US3] Add `--set`, `--start` and `--warned` to `scripts/run-city.mjs`, and show “your setting” as a cause

**Checkpoint**: The second and third commands in [quickstart.md](quickstart.md#milestone-0-the-city-in-text) behave as described.

## Phase 5: User Story 4 - Live through disasters (Priority: P2), the flood only

**Goal**: One disaster from warning to repair, as the pattern for the others.

**Independent Test**: The same flood with a warning costs less, and the next one finds people better prepared.

- [ ] T017 [US4] Write failing tests for SC-004, for damage that stays until it is repaired, and for a second flood in the same district, in `tests/city/flood.test.mjs`
- [ ] T018 [US4] Add buildings with `Building.age`, `Building.condition` and `Building.state` from [data-model.md](data-model.md#building) to `packages/city/src/places.ts`, and damage and repair after a flood or fire to `packages/city/src/events.ts`, until T017 passes

**Checkpoint**: `pnpm city --seed 7 --days 6 --start flood@riverbank` and the same with `--warned` tell two different stories.

## Phase 6: User Story 5 - See the city change over the years (Priority: P2)

**Goal**: A population that can boom, shrink and recover, for reasons that add up.

**Independent Test**: `pnpm city --runs 100 --years 60` meets SC-006, and no month has an unexplained change.

- [ ] T019 [P] [US5] Write failing tests in `tests/city/people.test.mjs` for the sum in [data-model.md](data-model.md#resident-group), for whole numbers that never fall below 0, and for causes that add up (SC-007)
- [ ] T020 [US5] Write births, deaths, moves and birthdays for the 150 groups in `packages/city/src/people.ts` until T019 passes. Keep each group in one place, so that an outbreak can later divide it into well, ill, turned and recovered.
- [ ] T021 [US5] Add rent, jobs, vacancy and wear to `packages/city/src/places.ts` (`District.rent`, `Building.condition`), with the four loops of [decision 7](research.md#decision-7-loops-that-can-grow-and-shrink-a-city), and test each loop alone in `tests/city/places.test.mjs`
- [ ] T022 [US5] Test and write the six problems from [data-model.md](data-model.md#problem) in `tests/city/problems.test.mjs` and `packages/city/src/problems.ts`. A lasting one raises the chance of a rally in `packages/city/src/events.ts`, and the rally names it.
- [ ] T023 [US5] Write `why` for the population, rent and problems in `packages/city/src/records.ts`, and check in `tests/city/records.test.mjs` that the causes add up to the number
- [ ] T024 [US5] Add `--years` and `--runs` to `scripts/run-city.mjs`, with the spread of populations, peaks and losses
- [ ] T025 [US5] Tune the numbers until SC-006 holds. Keep them in `packages/city/src/numbers.ts`, each with its rule, kind, source and limits as in `contracts/content.md`. Test a smaller run in `tests/city/spread.test.mjs` that takes less than five seconds.

**Checkpoint**: Some cities boom, some fade and some recover, and each says why.

## Phase 7: Finish the milestone

- [ ] T026 [P] Test all [checks that always hold](data-model.md#checks-that-always-hold) that apply, with 200 seeds and random changes, in `tests/city/always.test.mjs`. Compare one history with a stored one, so that it stays the same on every machine.
- [ ] T027 [P] Measure a step against the limit in `contracts/simulation.md`, and write the result and the machine into `specs/001-city-simulation/research.md`
- [ ] T028 [P] Add the package and command to `AGENTS.md`, `docs/README.md` and `docs/portfolio-os/ARCHITECTURE.md`, and one line to `CHANGELOG.md`
- [ ] T029 Run `pnpm verify`, then an independent review of the diff, and fix what it finds
- [ ] T030 Send the owner three cities of three days each, and one of 60 years, as printed text in `specs/001-city-simulation/samples.md`. Ask whether they want to see them, and write the answer into `specs/001-city-simulation/plan.md`.

## Order

```mermaid
flowchart LR
  Setup[1 Setup] --> Base[2 Foundation]
  Base --> Events[3 Events and reactions]
  Events --> Dials[4 Dials]
  Dials --> Flood[5 Flood]
  Flood --> Years[6 Years]
  Years --> Finish[7 Finish]
```

- T001 can be done at any time before T028. T003 needs T002.
- T004 and T005 can be done together, then T006 to T008 in order.
- T009 and T010 can be done together, before T011.
- T019 can be written while T018 is under way. T020 needs both, because homes and buildings share a file.
- T026, T027 and T028 can be done together at the end.

## How to go about it

**Stop after Phase 3 and read.** That is the smallest useful piece: 13 tasks that show whether random events and reactions are fun to follow. If they are not, change the events before adding anything.

Phases 1 to 4 and phases 5 to 7 make two pull requests of a readable size. Nothing in this milestone reaches visitors.

## Not covered here

User Stories 1, 6, 7 and 8, the picture, the other disasters, outbreaks, saves and links belong to [later milestones](plan.md#milestones).
