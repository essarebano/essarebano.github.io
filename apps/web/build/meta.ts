import type { Content } from './content.ts';

export const origin = 'https://essarebano.github.io';

// One source for search results and shared links on every page.
function describe({
  name,
  Role,
  Project,
  Experience,
  CV,
}: Content): Record<string, string> {
  const role = Role.toLowerCase();
  // Say what the page holds today, including when it is still in preparation.
  const summary = (text: string) => text.split('\n')[0].slice(0, 120);
  return {
    '/': `The portfolio of ${name}, ${role}. Explore an interactive office, a browser desktop and the projects behind them.`,
    '/desktop.html': `A browser desktop with the profile, projects and Terminal of ${name}, ${role}.`,
    '/terminal.html': `Ask questions or type commands to explore the work of ${name}, ${role}.`,
    '/about/': `Profile, skills and experience of ${name}, ${role}.`,
    '/experience/': `${name}, ${role}. ${summary(Experience)}`,
    '/projects/': `Projects by ${name}, ${role}, with source code and a working demo.`,
    '/projects/portfolio-os/': `${Project} by ${name}. Project notes, source code and a demo to run in the browser.`,
    '/resume/': `${name}, ${role}. ${summary(CV)}`,
  };
}

export function pageMeta(content: Content, route: string, title: string) {
  const description = describe(content)[route];
  if (!description) throw new Error('Missing page description for ' + route);
  const url = origin + route;
  return {
    url,
    tags: [
      { name: 'description', content: description },
      { property: 'og:type', content: 'website' },
      { property: 'og:site_name', content: content.name },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:url', content: url },
      { name: 'twitter:card', content: 'summary' },
    ],
  };
}
