// Draw the icons and the link preview in apps/web/public.
// Run `pnpm share-art` after changing the office or its monitor icon.
import { chromium, devices } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { preview as serve } from '../apps/web/node_modules/vite/dist/node/index.js';
import { preview } from '../apps/web/build/meta.ts';
import { icon } from '../apps/web/src/office/icons.js';

const web = fileURLToPath(new URL('../apps/web', import.meta.url));
const out = (name) => web + '/public/' + name;
const drawn = icon('pc');
// One path per colour, so the file stays small.
const paths = new Map();
for (const [, x, y, fill] of drawn.matchAll(
  /x="(\d+)" y="(\d+)" width="1" height="1" fill="(#\w+)"/g,
))
  paths.set(fill, (paths.get(fill) ?? '') + `M${x} ${y}h1v1h-1z`);
const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">' +
  [...paths].map(([fill, d]) => `<path fill="${fill}" d="${d}"/>`).join('') +
  '</svg>';
writeFileSync(out('favicon.svg'), svg + '\n');

const server = await serve({ root: web, logLevel: 'error' });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
try {
  const page = await browser.newPage();
  // iOS rounds the corners and needs an opaque square. Ten pixels per cell.
  await page.setViewportSize({ width: 180, height: 180 });
  await page.setContent(
    '<body style="margin:0;background:#aeced6">' +
      svg.replace('<svg', '<svg width="160" height="160" style="margin:10px"'),
  );
  await page.screenshot({ path: out('apple-touch-icon.png') });

  const room = await browser.newPage({
    ...devices['Desktop Chrome'],
    viewport: { width: preview.width, height: preview.height },
    // The page's own policy would refuse the capture-only style below.
    bypassCSP: true,
    reducedMotion: 'reduce',
  });
  await room.clock.setFixedTime(new Date(2026, 5, 1, 18, 30));
  await room.goto(server.resolvedUrls.local[0]);
  await room.locator('#scene canvas').waitFor();
  if ((await room.locator('body').getAttribute('data-view')) !== '3d')
    throw new Error('The 3D office did not start');
  await room.addStyleTag({
    content:
      '#room > :not(#sky, #scene) { visibility: hidden !important; }' +
      '* { cursor: none !important; }',
  });
  await room.evaluate(() => document.fonts.ready);
  await room.waitForTimeout(3000);
  await room.screenshot({ path: out('preview.jpg'), quality: 88 });
} finally {
  await browser.close();
  await server.close();
}
