import tailwind from '@tailwindcss/vite';
import { policy, portfolioPages } from './build/pages.tsx';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { build, defineConfig, type ResolvedConfig } from 'vite';

// The theme has to be known before the first paint, and the policy allows no
// inline script. One small classic script shares the desktop's own modules.
async function firstPaint(root: string) {
  const result = await build({
    configFile: false,
    logLevel: 'silent',
    root,
    build: {
      write: false,
      lib: {
        entry: resolve(root, 'src/desktop/first-paint.ts'),
        formats: ['iife'],
        name: 'firstPaint',
      },
    },
  });
  const [output] = Array.isArray(result) ? result : [result];
  if (!('output' in output)) throw new Error('No first paint script');
  return output.output[0].code;
}
let config: ResolvedConfig;
let firstPaintFile = 'first-paint.js';

export default defineConfig({
  appType: 'mpa',
  build: {
    rolldownOptions: {
      input: ['index.html', 'desktop.html', 'terminal.html', 'race.html'],
    },
  },
  plugins: [
    tailwind(),
    portfolioPages(resolve(import.meta.dirname, '../../content/portfolio.md')),
    {
      name: 'portfolio-pages-preview',
      configurePreviewServer(server) {
        const dist = resolve(server.config.root, server.config.build.outDir);
        const page = readFileSync(resolve(dist, '404.html'));
        // GitHub Pages serves this file for missing URLs after static routing.
        return () => {
          server.middlewares.use((request, response, next) => {
            if (request.method !== 'GET' && request.method !== 'HEAD') {
              next();
              return;
            }
            // Vite has rewritten directory URLs to their index.html here,
            // but serves those HTML files after this hook.
            let file: string | undefined;
            try {
              const path = decodeURIComponent(
                request.url?.split('?', 1)[0] ?? '/',
              );
              file = resolve(dist, '.' + path);
            } catch {
              // A malformed URL has no matching page.
            }
            if (
              file?.startsWith(dist + sep) &&
              file.endsWith('.html') &&
              existsSync(file)
            ) {
              next();
              return;
            }
            response.writeHead(404, {
              'Content-Type': 'text/html; charset=utf-8',
            });
            response.end(request.method === 'HEAD' ? undefined : page);
          });
        };
      },
    },
    {
      name: 'portfolio-first-paint',
      configResolved(resolved) {
        config = resolved;
      },
      async buildStart() {
        if (config.command !== 'build') return;
        const source = await firstPaint(config.root);
        const hash = createHash('sha256').update(source).digest('hex');
        firstPaintFile = `assets/first-paint-${hash.slice(0, 8)}.js`;
        this.emitFile({ type: 'asset', fileName: firstPaintFile, source });
      },
      configureServer(server) {
        server.middlewares.use('/first-paint.js', (_, response, next) => {
          firstPaint(server.config.root).then((source) => {
            response.setHeader('Content-Type', 'text/javascript');
            response.end(source);
          }, next);
        });
      },
      transformIndexHtml(_, { path }) {
        if (path !== '/desktop.html') return;
        const src = config.base + firstPaintFile;
        // Run it after the stylesheet links, so they load meanwhile. Browsers
        // do not look past a script in a page with its policy in a meta tag.
        return [
          {
            tag: 'link',
            attrs: { rel: 'preload', as: 'script', href: src },
            injectTo: 'head-prepend',
          },
          { tag: 'script', attrs: { src }, injectTo: 'head' },
        ];
      },
    },
    {
      name: 'portfolio-content-security-policy',
      apply: 'build',
      transformIndexHtml() {
        return [
          {
            tag: 'meta',
            attrs: {
              'http-equiv': 'Content-Security-Policy',
              content: policy,
            },
            injectTo: 'head-prepend',
          },
        ];
      },
    },
    {
      name: 'portfolio-next-pages',
      apply: 'build',
      enforce: 'post',
      // List the files of the pages that the office leads to. Links inside a
      // template stay inert until the office moves them into the document.
      generateBundle(_, bundle) {
        // The sample site in tests/sample has no office.
        if (!bundle['index.html']) return;
        const page = (name: string) => {
          const file = bundle[name];
          if (file?.type !== 'asset') throw new Error('Missing ' + name);
          return file;
        };
        const filesOf = (name: string) => {
          const links = String(page(name + '.html').source)
            .match(
              /<link rel="(?:stylesheet|modulepreload)"[^>]*>|<script (?:type="module"|src=)[^>]*>/g,
            )
            ?.map((tag) =>
              tag
                .replace('rel="stylesheet"', 'rel="preload" as="style"')
                .replace('<script type="module"', '<link rel="modulepreload"')
                .replace('<script', '<link rel="preload" as="script"')
                .replace(' src=', ' href='),
            );
          if (!links?.length) throw new Error(name + '.html loads no files');
          return `<template id="${name}-files">${links.join('')}</template>`;
        };
        const office = page('index.html');
        office.source = String(office.source).replace(
          '</body>',
          filesOf('desktop') + filesOf('race') + '</body>',
        );
      },
    },
  ],
});
