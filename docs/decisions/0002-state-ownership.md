# ADR 0002: State ownership

Status: Approved

## Decision
Zustand vanilla runtime state; local UI state; typed events selectively.

## Consequences
Implementation review, 14 December 2026. The window store gives the host a single stacking order. The Terminal keeps its own draft, so typing does not update every window. A minimized window has to stay mounted to retain that draft. Closing the app releases it. See [window behavior](../portfolio-os/ARCHITECTURE.md#current-data-flow).
