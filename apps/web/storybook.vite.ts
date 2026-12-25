import tailwind from '@tailwindcss/vite';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { parsePortfolio } from './build/content.ts';

// Storybook shares an origin with the site. Its stories show a made-up person,
// and their files live in memory, so an example never reads or changes what a
// visitor has saved.
const workshop = resolve(import.meta.dirname, 'src/workshop');
const guestFiles = resolve(import.meta.dirname, 'src/adapters/guest-files');
/** Whatever these files know belongs to a visitor. */
const saved = [
  'src/adapters/guest-files.ts',
  'src/desktop/storage.ts',
  'src/terminal/progress.ts',
].map((file) => {
  const path = resolve(import.meta.dirname, file);
  if (!existsSync(path)) throw new Error('Update the guard for ' + file);
  return path;
});
const sample = resolve(workshop, 'sample');

export default defineConfig({
  define: {
    __PORTFOLIO__: JSON.stringify(
      parsePortfolio(
        readFileSync(resolve(sample, 'portfolio.md'), 'utf8'),
        (name) =>
          existsSync(resolve(sample, name))
            ? readFileSync(resolve(sample, name))
            : undefined,
      ),
    ),
  },
  plugins: [
    tailwind(),
    {
      name: 'workshop-guest-files',
      enforce: 'pre',
      resolveId(source, importer) {
        if (!importer || !source.startsWith('.')) return;
        const path = resolve(importer, '..', source).replace(/\.ts$/, '');
        if (path === guestFiles) return resolve(workshop, 'sample/files.ts');
      },
      load(id) {
        if (saved.includes(id.split('?')[0]))
          throw new Error('A story reaches saved data through ' + id);
      },
    },
  ],
});
