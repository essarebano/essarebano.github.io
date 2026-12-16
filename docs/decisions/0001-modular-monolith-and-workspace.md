# ADR 0001: Modular monolith and workspace

Status: Approved

## Decision
pnpm workspace; headless runtime; no distributed services.

## Consequences
Implementation review, 14 December 2026. The site and Storybook ship together. A shared workspace lets the host import typed controls and test headless packages in isolation. Coordinating releases and checking dependencies across the shared browser origin are ongoing costs. See the [component decision](0009-components-and-pages.md).
