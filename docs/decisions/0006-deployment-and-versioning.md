# ADR 0006: Deployment and versioning

Status: Approved

## Decision
Replace production when foundation passes; continue 0.2.0 history; human approval.

## Consequences
Implementation review, 14 December 2026. Retaining a tested build for each main commit gives rollback a verifiable source. See the [release runbook](../RELEASING.md).

## Update, 22 December 2026

The owner asked for automatic builds with approval as the only manual step. A merge to main now prepares the release and the github-pages environment holds it for a reviewer. Approval applies to the commit on that run, so nobody enters a SHA. The published files are the ones that passed the tests, which removes the second build.

A merge skips the release while the environment has no reviewer, so merging alone never publishes. The approval rule lives in the repository settings and is not versioned with the code.
