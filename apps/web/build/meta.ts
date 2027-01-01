import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  caseStudyRoute,
  demoSlug,
  projectRoute,
} from '../src/portfolio/demo.ts';
import { profiles } from '../src/portfolio/profiles.ts';
import type { Content } from './content.ts';

export const origin = 'https://essarebano.github.io';

// The static pages load the shared tokens as a file of their own.
export const tokens = resolve(
  import.meta.dirname,
  '../../../packages/ui/src/tokens.css',
);
// Hammy greets visitors on the profile too. pnpm sprites draws him.
export const hammy = resolve(
  import.meta.dirname,
  '../src/office/hamster/portrait.png',
);
/** The missing page's policy refuses fonts, so its copy never asks for one. */
export const plainTokens = () =>
  readFileSync(tokens, 'utf8').replace(/@font-face \{[^}]*\}\n/g, '');

/** Pages that hold one sentence, such as how to ask for the CV. They stay out
 * of the menu, the sitemap and search results unless portfolio.md has entries. */
export const placeholderRoutes = ({ Experience, CV }: Content) => [
  ...(typeof Experience === 'string' ? ['/experience/'] : []),
  ...(typeof CV === 'string' ? ['/resume/'] : []),
];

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

// Titles use this font, so fetch it beside the styles.
export const lettering = {
  rel: 'preload',
  as: 'font',
  type: 'font/woff2',
  href: '/fonts/jersey-10-latin.woff2',
  crossOrigin: 'anonymous',
} as const;

// One source for search results and shared links on every page.
function describe({
  name,
  Role,
  Projects,
  Skills,
  Experience,
  CV,
  caseStudies,
}: Content): Record<string, string> {
  const role = Role.toLowerCase();
  // Say what the page holds today, including when it is still in preparation.
  const pending = (text: string) => text.slice(0, 120);
  const list = new Intl.ListFormat('en-GB');
  return {
    '/': `The portfolio of ${name}, ${role}. Explore an interactive office, a browser desktop and the projects behind them.`,
    '/desktop.html': `A browser desktop with the profile, projects and Terminal of ${name}, ${role}.`,
    '/race.html': `Skyway HEX, a pixel art racing game by ${name}, ${role}. Drive a hamster’s convertible through the Philippines and outmaneuver six rivals.`,
    '/terminal.html': `Ask questions or type commands to explore the work of ${name}, ${role}.`,
    // Promise skills and experience only once the page holds them.
    '/about/': `${list.format([
      'Profile',
      ...(typeof Skills === 'string' ? [] : ['skills']),
      ...(typeof Experience === 'string' ? [] : ['experience']),
    ])} of ${name}, ${role}.`,
    '/experience/':
      typeof Experience === 'string'
        ? `${name}, ${role}. ${pending(Experience)}`
        : `Work history of ${name}, ${role}.`,
    '/projects/': `Projects by ${name}, ${role}, with source code and a working demo.`,
    ...Object.fromEntries(
      Projects.map((project) => [
        projectRoute(project),
        `${project.title} by ${name}. ${list.format([
          'Project notes',
          ...(project.source ? ['source code'] : []),
          ...(project.demo || project.slug === demoSlug
            ? ['a demo to run in the browser']
            : []),
        ])}.`,
      ]),
    ),
    '/resume/':
      typeof CV === 'string'
        ? `${name}, ${role}. ${pending(CV)}`
        : `Download the CV of ${name}, ${role}.`,
    ...(typeof caseStudies === 'object' &&
      Object.fromEntries(
        caseStudies.map((item) => [
          caseStudyRoute(item),
          `${item.title}, a case study by ${name}. ${item.summary}`,
        ]),
      )),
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
      ...(placeholderRoutes(content).includes(route)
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
    sameAs: Object.values(profiles),
  }).replaceAll('<', '\\u003c');
}

export function sitemap(content: Content) {
  const pending = placeholderRoutes(content);
  const urls = Object.keys(describe(content))
    .filter((route) => !pending.includes(route))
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
