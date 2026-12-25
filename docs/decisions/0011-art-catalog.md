# ADR 0011: The art and apps in the component catalog

Status: Owner requested, under review

## Decision

Storybook shows every component and every 2D and 3D asset of the site, with written documentation. [ADR 0009](0009-components-and-pages.md) covered the shared controls only.

The stories live in `apps/web/src/workshop/`, because packages cannot import the app. The Storybook configuration in `packages/ui` loads them by path, together with `apps/web/storybook.vite.ts`. A story calls the same drawing functions as the site. Nothing is copied or exported as a picture first.

Similar pieces share a page with a control to choose between them. A test keeps the list complete.

The catalog shares an origin with the site, so its build replaces the guest file adapter with files in memory, and the portfolio with a made-up person. The full Terminal and the desktop host stay out, because they read what a visitor has saved. Their parts are shown one by one, and the build stops if a story reaches saved data through any import. The Terminal greeting stays out because it states the owner’s full name, and the buttons for Hammy in Terminal because visitors should find them for themselves. The office screens are taken from the real page and show no working buttons.

## Consequences

A change to the art shows in the catalog without extra work. A new object needs a line in the workshop before the checks pass.

The catalog becomes much larger than before. The site downloads none of it. A story loads its code when it opens, and 3D runs only while it is on screen.

The catalog publishes with the site, in the same approved release.
