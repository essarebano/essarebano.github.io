import { resolve } from 'node:path';
import { portfolioPages } from '../../apps/web/build/pages.tsx';
import config from '../../apps/web/vite.config.ts';

// The same site with fictional content. Only browser tests build it. The
// published build has no switch for it, and this one writes to its own folder.
const sample = portfolioPages(resolve(import.meta.dirname, 'portfolio.md'));

export default {
  ...config,
  build: {
    ...config.build,
    outDir: resolve(import.meta.dirname, '../../dist/sample'),
    emptyOutDir: true,
    rolldownOptions: { input: ['desktop.html', 'terminal.html'] },
  },
  plugins: config.plugins?.map((plugin) =>
    plugin && 'name' in plugin && plugin.name === sample.name ? sample : plugin,
  ),
};
