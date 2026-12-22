import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Plugin } from 'vite';
import { Article, routes, type Route } from '../src/portfolio/Article.tsx';
import { parsePortfolio } from './content.ts';
import { icons, pageMeta, personData, robots, sitemap } from './meta.ts';

export const policy =
  "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'";

export function portfolioPages(file: string): Plugin {
  const content = parsePortfolio(readFileSync(file, 'utf8'));
  const pages = new Map<string, string>();
  for (const route of Object.keys(routes) as Route[]) {
    const title = routes[route] + ' · ' + content.name;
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
          <link rel="stylesheet" href="/portfolio.css" />
          {person && (
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: person }}
            />
          )}
        </head>
        <body className="portfolio-page">
          <main>
            <nav aria-label="Portfolio">
              <a href="/desktop.html">Desktop</a>
              {Object.entries(routes).map(([href, title]) =>
                href === '/projects/portfolio-os/' ? null : (
                  <a
                    key={href}
                    aria-current={
                      href === route
                        ? 'page'
                        : href === '/projects/' &&
                            route === '/projects/portfolio-os/'
                          ? 'location'
                          : undefined
                    }
                    href={href}
                  >
                    {title}
                  </a>
                ),
              )}
            </nav>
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
      ])
        this.emitFile({ type: 'asset', fileName, source });
    },
    configureServer(server) {
      server.watcher.add(file);
      server.watcher.on('change', (path) => {
        if (path === file) void server.restart();
      });
      server.middlewares.use((req, res, next) => {
        const page = pages.get(
          req.url?.split('?')[0].replace(/index\.html$/, '') ?? '',
        );
        if (!page) return next();
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(page);
      });
    },
  };
}
