# ADR 0012: A simple profile instead of a CV

Status: Approved. The owner requested this on 28 December 2026.

## Context

The plan for the profile was a career timeline, skills and a CV to download. Drafts of that page read like a copy of the CV and showed more than a public site should. The owner wants visitors to look around, try the work and get in touch.

## Decision

- The profile is one short page: a greeting, the tech stack, projects with their tools, case studies and contact.
- The site names no employer, client or work date, in its text or in Terminal. The role is Software Engineer.
- The CV is not on the site. Visitors ask for it by email.
- `/experience/` and `/resume/` stay, because their addresses were shared and Terminal links to them. They say how to ask, and stay out of the menu, the sitemap and search results.
- Case studies are articles in `content/portfolio.md`. One sentence holds the section until the first article exists. The build then adds cards, a page for each article and a link in the menu.
- Terminal answers questions about skills from a short list of written replies. It checks tool names against the published list, so it never claims one that isn’t there.

## Consequences

The parser still reads jobs and a CV file, so the owner can change this without new code. The fictional sample site keeps both tested. The owner reviews the replies in `apps/web/src/terminal/skills.ts` like the rest of the public text. Hammy answers on the profile itself only after [#103](https://github.com/essarebano/essarebano.github.io/issues/103).
