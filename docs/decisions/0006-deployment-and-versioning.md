# ADR 0006: Deployment and versioning

Status: Approved

## Decision
Replace production when foundation passes; continue 0.2.0 history; human approval.

## Consequences
Implementation review, 14 December 2026. Retaining a tested build for each main commit gives rollback a verifiable source. An ordinary manual release runs a fresh build and checks for the approved commit, which costs additional CI time. See the [release runbook](../RELEASING.md).
