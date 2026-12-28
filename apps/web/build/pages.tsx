import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Plugin } from 'vite';
import { Article, articles, pageTitles } from '../src/portfolio/Article.tsx';
import { caseStudyRoute, projectRoute } from '../src/portfolio/demo.ts';
import { parsePortfolio } from './content.ts';
import {
  hammy,
  icons,
  lettering,
  pageMeta,
  personData,
  plainTokens,
  robots,
  sitemap,
  tokens,
} from './meta.ts';

export const policy =
  "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'";

export function portfolioPages(file: string): Plugin {
  // The CV sits beside the text and is published with it.
  const beside = (name: string) => resolve(dirname(file), name);
  const content = parsePortfolio(readFileSync(file, 'utf8'), (name) =>
    existsSync(beside(name)) ? readFileSync(beside(name)) : undefined,
  );
  const files = [
    ...(typeof content.CV === 'string' ? [] : [content.CV.file]),
    ...content.Projects.flatMap(({ image }) => image?.file ?? []),
  ];
  const titles = pageTitles(content);
  // Work history is one step below the profile, and a project below the list.
  const parents: Record<string, string> = {
    '/experience/': '/about/',
    ...Object.fromEntries(
      content.Projects.map((project) => [projectRoute(project), '/projects/']),
    ),
    ...Object.fromEntries(
      articles(content).map((item) => [
        caseStudyRoute(item),
        '/about/#case-studies',
      ]),
    ),
  };
  // The menu names only what is there to see.
  const menu = [
    ['/about/', titles['/about/']],
    ['/projects/', titles['/projects/']],
    ...(articles(content).length
      ? [['/about/#case-studies', 'Case studies']]
      : []),
    ...(typeof content.CV === 'string'
      ? []
      : [['/resume/', titles['/resume/']]]),
    ['/desktop.html', 'Desktop'],
  ];
  const pages = new Map<string, string>();
  for (const [route, page] of Object.entries(titles)) {
    const title = page + ' · ' + content.name;
    const meta = pageMeta(content, route, title);
    const person = personData(content, route);
    const html = renderToStaticMarkup(
      <html lang="en">
        <head>
          <meta charSet="utf-8" />
          <meta httpEquiv="Content-Security-Policy" content={policy} />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta name="referrer" content="no-referrer" />
          <meta name="theme-color" content="#aeced6" />
          <title>{title}</title>
          {meta.tags.map((tag) => (
            <meta key={tag.name ?? tag.property} {...tag} />
          ))}
          <link rel="canonical" href={meta.url} />
          {icons.map((icon) => (
            <link key={icon.href} {...icon} />
          ))}
          <link {...lettering} />
          <link rel="stylesheet" href="/tokens.css" />
          <link rel="stylesheet" href="/portfolio.css" />
          {person && (
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: person }}
            />
          )}
        </head>
        <body className="portfolio-page">
          <header className="portfolio-header">
            <a className="site-name" href="/">
              <img src="/favicon.svg" alt="" width="32" height="32" />
              {content.name}
            </a>
            <nav aria-label="Portfolio">
              {menu.map(([href, label]) => (
                <a
                  key={href}
                  aria-current={
                    href === route
                      ? 'page'
                      : href === parents[route]
                        ? 'location'
                        : undefined
                  }
                  href={href}
                >
                  {label}
                </a>
              ))}
            </nav>
          </header>
          <main>
            <Article content={content} route={route} />
          </main>
        </body>
      </html>,
    );
    pages.set(route, '<!doctype html>' + html);
  }
  return {
    name: 'portfolio-pages',
    config: () => ({ define: { __PORTFOLIO__: JSON.stringify(content) } }),
    transformIndexHtml(html, { path }) {
      const route = path.replace(/index\.html$/, '');
      const title = html.match(/<title>(.*?)<\/title>/)?.[1] ?? content.name;
      const meta = pageMeta(content, route, title);
      const person = personData(content, route);
      return [
        ...meta.tags.map((attrs) => ({
          tag: 'meta',
          attrs,
          injectTo: 'head' as const,
        })),
        {
          tag: 'link',
          attrs: { rel: 'canonical', href: meta.url },
          injectTo: 'head' as const,
        },
        ...icons.map((attrs) => ({
          tag: 'link',
          attrs,
          injectTo: 'head' as const,
        })),
        ...(person
          ? [
              {
                tag: 'script',
                attrs: { type: 'application/ld+json' },
                children: person,
                injectTo: 'head' as const,
              },
            ]
          : []),
      ];
    },
    generateBundle() {
      for (const [route, source] of pages)
        this.emitFile({
          type: 'asset',
          fileName: route.slice(1) + 'index.html',
          source,
        });
      for (const [fileName, source] of [
        ['sitemap.xml', sitemap(content)],
        ['robots.txt', robots],
        ['tokens.css', readFileSync(tokens)],
        ['hammy.png', readFileSync(hammy)],
        ['404-tokens.css', plainTokens()],
        ...[...new Set(files)].map(
          (name) => [name, readFileSync(beside(name))] as const,
        ),
      ] as const)
        this.emitFile({ type: 'asset', fileName, source });
    },
    configureServer(server) {
      const watched = [file, ...files.map(beside)];
      server.watcher.add(watched);
      server.watcher.on('change', (path) => {
        if (watched.includes(path)) void server.restart();
      });
      server.middlewares.use((req, res, next) => {
        const path = req.url?.split('?')[0] ?? '';
        const name = files.find((name) => path === '/' + name);
        if (name) {
          res.setHeader(
            'Content-Type',
            name.endsWith('.pdf') ? 'application/pdf' : 'image/webp',
          );
          res.end(readFileSync(beside(name)));
          return;
        }
        if (path === '/hammy.png') {
          res.setHeader('Content-Type', 'image/png');
          res.end(readFileSync(hammy));
          return;
        }
        if (path === '/tokens.css') {
          res.setHeader('Content-Type', 'text/css');
          res.end(readFileSync(tokens));
          return;
        }
        if (path === '/404-tokens.css') {
          res.setHeader('Content-Type', 'text/css');
          res.end(plainTokens());
          return;
        }
        const page = pages.get(path.replace(/index\.html$/, ''));
        if (!page) return next();
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(page);
      });
    },
  };
}
