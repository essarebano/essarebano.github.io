# Portfolio OS Constitution

This page collects rules that the repository already follows, so that Spec Kit can check a plan against them. The linked documents hold the detail and win if the two ever differ.

## Core Principles

### I. Nothing Made Up About Real People

Career facts, clients, dates and skills MUST come from the owner. Fiction MUST be recognizable as fiction, and MUST NOT describe a real person, official, company or tragedy as if it happened. Artwork, characters and writing MUST be original. See [NOTICE](../../NOTICE.md).

### II. The Owner Decides Scope

A change of scope or architecture MUST be written down and approved by the owner before it is built. Choices that are costly to reverse MUST get a [decision record](../../docs/decisions/). A plan MUST name its open decisions instead of hiding them.

### III. Evidence Before Merge (NON-NEGOTIABLE)

Each requirement MUST have an observable acceptance case. A regression MUST be reproduced in a test before it is fixed. `pnpm verify` and the GitHub check MUST pass on the latest commit. Results MUST be reported as they are, and emulation MUST NOT be called a real device. See [quality gates](../../docs/portfolio-os/TESTING.md).

### IV. Small Parts With Clear Borders

Rules and state MUST live in headless packages without React or the page. Drawing MUST read state and never change it. A package MUST be created only with its first consumer, and MUST be imported by its public name. See [architecture](../../docs/portfolio-os/ARCHITECTURE.md).

### V. It Works for Every Visitor

Every feature MUST work with a keyboard, touch and a mouse, from a 320px phone to a 4K screen, and MUST pass the accessibility scan. Reduced motion MUST be respected. What a canvas tells MUST also exist as text. A device without 3D MUST still get a useful version. See [device support](../../docs/portfolio-os/DEVICES.md).

### VI. Light, Local and Private

The site MUST stay static, with no backend and no tracking. The content security policy MUST NOT be loosened for convenience. Visitor text MUST be shown as text and never run. Heavy code MUST load on demand and stay within a tested size budget. See [security](../../docs/portfolio-os/SECURITY.md).

### VII. Simple First

The smallest coherent change MUST come first. A new library, worker, abstraction or setting MUST answer a need that was measured or requested. Added complexity MUST be explained in the plan.

## Writing

Text for visitors and for this repository MUST use plain, short sentences. Documentation MUST say which parts exist and which are planned.

## Workflow

Larger features follow Spec Kit: specify, plan, tasks, implement. Each step is reviewed by the owner before the next one. Small fixes do not need it. Branches, reviews and hooks follow [AGENTS.md](../../AGENTS.md) and the [workflow](../../docs/WORKFLOW.md). A merge never publishes. The owner approves each [release](../../docs/RELEASING.md).

## Governance

Approved requirements from the owner come first, then this constitution, then a feature’s plan. An amendment needs a pull request that says what changes and why. Removing or redefining a principle raises the major version, adding one raises the minor version, and rewording raises the patch version. Every plan and review checks these principles, and records any exception with its reason.

**Version**: 1.0.0 | **Ratified**: pending owner review | **Last Amended**: 2026-12-29
