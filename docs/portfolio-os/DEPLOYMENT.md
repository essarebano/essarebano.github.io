# Deployment and release
This is the original policy and its open questions. For the current steps, use the [release runbook](../RELEASING.md).

**Status on 23 December 2026.** GitHub Actions delivers the site, and a merge waits for approval. The live site already serves the office and the desktop at version 0.2.0. Qualification of the first public OS release is still open in [#10](https://github.com/essarebano/essarebano.github.io/issues/10). Release Please, uptime probes and previews were not adopted.

Existing repository and Pages URL retained. Reverify baseline package version, current workflow and production commit. Tag actual deployed commit before replacement; preserve build artifact and configuration. Clean rebuild on branch. PR CI: frozen pnpm install, lint/boundaries, typecheck, unit/integration, build/budget, E2E/accessibility. Human reviews diff and results before merge; explicit human approval before production deployment (verify repository plan supports environment approvals; otherwise manual dispatch after approval). No automatic production deployment merely on merge. Temporary previews optional, not prerequisite.

Build static root and professional HTML routes with correct base. Publish Pages artifact via supported GitHub Actions deployment; verify actual repo settings before enabling. Smoke test root, direct URLs, assets, CSP, mobile and terminal. If failed, redeploy retained known-good artifact or rebuild tagged commit with locked dependencies; verify smoke tests again. Release Please proposed for version/changelog PRs; release approval remains human. Continue version history from 0.2.0; planned 0.3 foundation, 0.4 first public release. No-op analytics. Future VPS Docker/reverse proxy/custom analytics require separate specification and ADR. No credentials committed.

Reference: https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages

## Monitoring and release evidence

| Question | Signal | Response |
|---|---|---|
| Did this revision ship? | Main SHA, Pages deployment status, Actions check/build logs and artifact digest | Match the published SHA to the approved release. Inspect the first failing job on failure. |
| Can a visitor use it? | For 0.2, load the root and check the terminal welcome. From 0.4, verify a clean launcher with no open windows, open Terminal, then check welcome/version, `help`, `clear` and `banner`. In both versions verify HTTPS, the page title and assets. | Run after deployment, including an iPad-sized viewport. After D03 also request direct routes with JS disabled and verify the CV download. Use rollback when the release smoke fails. |
| Is the site available between releases? | Proposed external, read-only HTTPS uptime probe for the public URL | Before scheduling, agree the operator, interval and alert destination. Confirm a failure from a second request, then check the last deployment. |
| Is a guest job running? | R02 System Monitor reads local runtime jobs, queues and process states | Label simulated metrics and clear jobs on reload. Visitor commands and file contents stay local. |

GitHub Actions history measures releases; it does not expose raw visitor requests. The initial no-op analytics adapter cannot measure traffic, identify bots or calculate field Web Vitals. Use lab timings until privacy-reviewed field data is available. Traffic or WAF monitoring needs an approved logging service at the edge, a retention policy and access controls. No recurring monitor, analytics service or alert recipient is configured by this plan.
