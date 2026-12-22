import type { Content } from './content.ts';

export const origin = 'https://essarebano.github.io';

// Pages that only say their content is on the way. They stay out of the sitemap
// and search results until issue #8 fills them in.
export const placeholderRoutes = ['/experience/', '/resume/'];

// Drawn by scripts/render-share-art.mjs. Shared links name it; pages never load it.
export const preview = {
  url: origin + '/preview.jpg',
  width: 1200,
  height: 630,
  type: 'image/jpeg',
  alt: 'A pixel art office at sunset, with desks, monitors, a chair and a wall clock.',
};

export const icons = [
  { rel: 'icon', href: '/favicon.ico', sizes: '16x16' },
  { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
  { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
];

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
      { property: 'og:image', content: preview.url },
      { property: 'og:image:type', content: preview.type },
      { property: 'og:image:width', content: String(preview.width) },
      { property: 'og:image:height', content: String(preview.height) },
      { property: 'og:image:alt', content: preview.alt },
      { name: 'twitter:card', content: 'summary_large_image' },
      ...(placeholderRoutes.includes(route)
        ? [{ name: 'robots', content: 'noindex' }]
        : []),
    ],
  };
}

// Published facts only. Escaping "<" keeps the text from closing its script.
export function personData({ name, Role }: Content, route: string) {
  if (route !== '/' && route !== '/about/') return;
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Person',
    name,
    jobTitle: Role,
    url: origin + '/',
    sameAs: ['https://github.com/essarebano'],
  }).replaceAll('<', '\\u003c');
}

export function sitemap(content: Content) {
  const urls = Object.keys(describe(content))
    .filter((route) => !placeholderRoutes.includes(route))
    .map((route) => `  <url><loc>${origin + route}</loc></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`;
}

export const robots = `User-agent: *
Allow: /

Sitemap: ${origin}/sitemap.xml
`;
