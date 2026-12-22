import { test, expect } from '@playwright/test';
import { gzipSync } from 'node:zlib';

// About a tenth above today's first visit. docs/portfolio-os/TESTING.md has
// the breakdown.
const homepageBudget = 256 * 1024;

test('a first visit to the homepage stays within its download budget', async ({
  page,
}) => {
  const loaded = new Map<string, number>();
  function add(url: string, body: Buffer, type: string) {
    // GitHub Pages compresses text. Images and fonts arrive as they are.
    const text = /^text\/|javascript|json|svg|xml/.test(type);
    loaded.set(
      new URL(url).pathname,
      text ? gzipSync(body).length : body.length,
    );
  }
  const pending: Promise<void>[] = [];
  page.on('response', (response) => {
    pending.push(
      response
        .body()
        .then((body) =>
          add(response.url(), body, response.headers()['content-type']!),
        ),
    );
  });
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.locator('#scene canvas')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  // Test browsers skip the tab icon that visitors' browsers fetch.
  const icon = await page.request.get('/favicon.svg');
  await add(icon.url(), await icon.body(), icon.headers()['content-type']!);
  await Promise.all(pending);

  const files = [...loaded]
    .sort(([, a], [, b]) => b - a)
    .map(([path, bytes]) => `${bytes} ${path}`);
  const total = [...loaded.values()].reduce((sum, bytes) => sum + bytes, 0);
  // The office must load without waiting for the desktop.
  expect(files.join()).not.toContain('desktop');
  expect(total, files.join('\n')).toBeLessThanOrEqual(homepageBudget);
});

test('initial desktop scripts stay local and within the 200 KiB gzip budget', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const scripts = new Set<string>();
  page.on('request', (request) => {
    if (request.resourceType() === 'script') scripts.add(request.url());
  });
  await page.goto('/desktop.html');
  await expect(
    page.getByRole('navigation', { name: 'Applications' }),
  ).toBeVisible();
  expect(scripts.size).toBeGreaterThan(0);
  let bytes = 0;
  for (const url of scripts) {
    expect(new URL(url).origin).toBe(new URL(page.url()).origin);
    expect(new URL(url).pathname).toMatch(/^\/assets\//);
    const response = await page.request.get(url);
    expect(response.ok()).toBe(true);
    bytes += await page.evaluate(
      async (source) => {
        const stream = new Blob([source])
          .stream()
          .pipeThrough(new CompressionStream('gzip'));
        return (await new Response(stream).arrayBuffer()).byteLength;
      },
      await response.text(),
    );
  }
  expect(bytes).toBeLessThanOrEqual(200 * 1024);
});
