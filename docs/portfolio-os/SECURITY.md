# Security and privacy

Threat model: malicious guest input, scripts exhausting resources, unsafe content rendering, corrupted local storage, dependency compromise, unsafe analytics and deployment credentials. Browser simulation is not a security sandbox for arbitrary JS. Never eval/new Function, execute guest MDX, expose host filesystem, or allow unrestricted network from shell. Render guest text as text, not HTML. Restrict command registry to trusted code; bound scripts, processes, queues, files and output; cooperative cancellation and yielding. Consider workers only for demonstrated CPU-heavy tasks.

Preserve restrictive CSP intent from existing site; verify actual policy against build assets and browser behavior. Default deny, narrowly allow required self-hosted assets; no unsafe-eval; review any inline style requirement from window positioning rather than silently weakening policy. GitHub Pages meta CSP limitations documented; future VPS can use response headers. No secrets in frontend or repository. Lock dependencies, review changes, least-privilege CI permissions. Analytics no-op until approved backend; no collection of guest data. Public CV/content reviewed for personal information. Security acceptance: injection payload rendered inert, read-only mounts protected, limits enforced, no analytics requests, production CSP tested.

## Current policy

[pages.tsx](../../apps/web/build/pages.tsx) defines this policy and adds it as a meta tag to the professional pages. [vite.config.ts](../../apps/web/vite.config.ts) adds the same tag to the office, desktop and Terminal in production builds:

```
default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'
```

The 404 page allows only its own stylesheet. Storybook has no policy, because it needs inline scripts. It shares an origin with the site, so its stories never load guest data. The catalog swaps `guest-files.ts` for files in memory and uses a made-up portfolio. See [ADR 0009](../decisions/0009-components-and-pages.md) and [ADR 0011](../decisions/0011-art-catalog.md). A meta tag cannot set every directive, such as `frame-ancestors`. That needs response headers, which GitHub Pages does not offer.

## Public access and bot traffic

GitHub Pages serves static public files directly. A visitor or automated client can fetch anything included in the build, including a published CV. Keep private material and sensitive personal details outside the repository and build. `robots.txt` can guide cooperative crawlers. A JavaScript challenge, user-agent filter, hidden link or CSP cannot enforce access to public files.

The current plan keeps the professional routes publicly readable. If access must be restricted, first decide which people or crawlers should retain access. Enforced authentication, rate limits or bot challenges require a separately approved edge or host that protects every origin path, with a plan for the publicly accessible Pages origin and public repository. Preserve accessible navigation and uptime checks. Do not deploy blocking or tracking as part of this specification.
