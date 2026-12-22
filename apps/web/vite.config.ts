import tailwind from '@tailwindcss/vite';
import { policy, portfolioPages } from './build/pages.tsx';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  appType: 'mpa',
  build: {
    rolldownOptions: { input: ['index.html', 'desktop.html', 'terminal.html'] },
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
      name: 'portfolio-desktop-preload',
      apply: 'build',
      enforce: 'post',
      // List the files desktop.html loads in the office page. Links inside a
      // template stay inert until the office moves them into the document.
      generateBundle(_, bundle) {
        // The sample site in tests/sample has no office.
        if (!bundle['index.html']) return;
        const page = (name: string) => {
          const file = bundle[name];
          if (file?.type !== 'asset') throw new Error('Missing ' + name);
          return file;
        };
        const links = String(page('desktop.html').source)
          .match(
            /<link rel="(?:stylesheet|modulepreload)"[^>]*>|<script type="module"[^>]*>/g,
          )
          ?.map((tag) =>
            tag
              .replace('rel="stylesheet"', 'rel="preload" as="style"')
              .replace('<script type="module"', '<link rel="modulepreload"')
              .replace(' src=', ' href='),
          );
        if (!links?.length) throw new Error('desktop.html loads no files');
        const office = page('index.html');
        office.source = String(office.source).replace(
          '</body>',
          `<template id="desktop-files">${links.join('')}</template></body>`,
        );
      },
    },
  ],
});
