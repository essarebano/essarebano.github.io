# ADR 0004: Restricted shell

Status: Approved direction

## Decision
Allowlisted interpreter, aliases and scripts; bounded execution; grammar proposed.

## Consequences
Implementation review, 14 December 2026. The Terminal dispatches a small command catalog directly. This limits the available operations and keeps file output inert. The [parser](../portfolio-os/SHELL.md#s01-parser) has separate tests. Parsed pipelines and redirects still need execution limits before the Terminal can use them.
