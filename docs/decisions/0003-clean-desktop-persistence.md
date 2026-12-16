# ADR 0003: Clean desktop persistence

Status: Approved

## Decision
No workspace restore; durable preferences, files, history and per-app geometry.

## Consequences
Implementation review, 14 December 2026. A clean launch avoids reopening a private transcript for the next visitor. A refresh loses unsent text and the current window arrangement. Preferences, saved guest files, recognized command history and floating bounds can persist in the same browser. See [persistence](../portfolio-os/ARCHITECTURE.md#persistence).
