# ADR 0004: Restricted shell

Status: Approved direction

## Decision
Allowlisted interpreter, aliases and scripts; bounded execution; grammar proposed.

## Consequences
Implementation review, 14 December 2026. The Terminal dispatches a small command catalog directly. This limits the available operations and keeps file output inert. The [parser](../portfolio-os/SHELL.md#s01-parser) has separate tests. Parsed pipelines and redirects still need execution limits before the Terminal can use them.

## Update, 23 December 2026

The Terminal now uses the parser for one command. `echo` reads its quotes and variables through it and refuses pipes and redirects. Every other command still goes through the catalog. Execution stays open under [#13](https://github.com/essarebano/essarebano.github.io/issues/13).
