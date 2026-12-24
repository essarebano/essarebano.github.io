# ADR 0003: Clean desktop persistence

Status: Approved

## Decision
No workspace restore; durable preferences, files, history and per-app geometry.

## Consequences
Implementation review, 14 December 2026. A clean launch avoids reopening a private transcript for the next visitor. A refresh loses unsent text and the current window arrangement. Preferences, saved guest files, recognized command history and floating bounds can persist in the same browser. See [persistence](../portfolio-os/ARCHITECTURE.md#persistence).

## Amendment, 22 December 2026: app links
The owner approved links in [issue #81](https://github.com/essarebano/essarebano.github.io/issues/81). An address can open one app, such as `#app=projects`, or one Architecture document, such as `#app=architecture&doc=0004`. The address and page title follow the app in front, and a refresh opens that app again. Nothing else is restored: other windows, unsent text, transcripts and open files are still lost.

Links name only registered apps and documents. They never hold file names, text or commands, and any other address opens an empty desktop. The reason for a clean launch still holds, because a linked Terminal starts without the last visitor’s transcript.

To get back to an empty desktop, choose Close all windows, in the About PortfolioOS menu or in Commands on any screen. Show desktop, and Home on a phone, put the windows away and clear the address too, so the next refresh starts empty.

On a phone, an app opened from a linked one leaves the link in place, so Back returns to the linked app and then to where the visitor came from. Home and Close all windows still clear the address.
