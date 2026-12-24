# ADR 0009: Shared controls and public component documentation

Status: Owner requested, under review

## Decision

The desktop imports React controls and Tailwind tokens through @portfolio/ui. Components accept props and callbacks. The web host owns storage, routing and the application registry. Headless packages remain independent of React.

Build Storybook separately into the storybook directory of the tested Pages artifact. Use static examples, local assets and browser tests for the manager, iframe, docs and nested refresh. The desktop loads no Storybook scripts.

## Consequences

A single approved build and rollback cover the site and its component documentation. Storybook has its own generated HTML and inline bootstrap. The portfolio’s restrictive policy stays intact. Both share an origin, so stories, addons and dependencies must be safe to run with the same browser storage access as the site. Never load guest data into examples.

The first professional pages use the plain Markdown subset in the [content guide](../portfolio-os/CONTENT.md). One build step supplies desktop, static HTML and terminal projections. Jobs, skill groups, projects and the CV file are typed entries checked by the build. Inline formatting is rejected. Revisit rich text when the owner supplies the first verified case study.
