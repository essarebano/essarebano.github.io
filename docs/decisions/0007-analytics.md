# ADR 0007: Analytics

Status: Approved

## Decision
No-op adapter initially; custom service later.

## Consequences
Implementation review, 14 December 2026. The desktop sends no analytics events. This avoids collecting visitor input and leaves completion rates unknown. Browser tests can verify a working flow. Measuring real usage would require the [privacy review](../portfolio-os/ARCHITECTURE.md#analytics).
