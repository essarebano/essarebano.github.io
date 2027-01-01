import { test, expect, type Page } from '@playwright/test';
import { gzipSync } from 'node:zlib';
import { allowSoftware3D } from './software-3d';

// Little enough above today's first visit to notice the race coming back into
// it. docs/portfolio-os/TESTING.md has the breakdown.
const homepageBudget = 250 * 1024;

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
  // The race brings its own controls and pictures when it opens.
  expect(files.join()).not.toContain('arcade');
  expect(total, files.join('\n')).toBeLessThanOrEqual(homepageBudget);
});

/** The gzip size of scripts, which must all come from this site */
async function weigh(page: Page, scripts: Iterable<string>) {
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
  return bytes;
}

test('opening the race downloads at most 24 KiB', async ({ page }) => {
  // The 3D room may still be fetching Hammy's model when the race opens.
  await page.addInitScript(() =>
    localStorage.setItem('portfolio.office.view.v1', '"2d"'),
  );
  await page.goto('/', { waitUntil: 'networkidle' });
  const files = new Map<string, number>();
  const pending: Promise<void>[] = [];
  page.on('response', (response) => {
    if (!['script', 'stylesheet'].includes(response.request().resourceType()))
      return;
    pending.push(
      response.body().then((body) => {
        files.set(new URL(response.url()).pathname, gzipSync(body).length);
      }),
    );
  });
  await page.locator('[data-object=ps4]').press('Enter');
  const race = page.getByRole('region', { name: 'Racing game' });
  await expect(race.getByRole('button', { name: 'Start' })).toBeFocused();
  await Promise.all(pending);
  expect(files.size).toBeGreaterThan(0);
  const total = [...files.values()].reduce((sum, bytes) => sum + bytes, 0);
  expect(total, [...files].join('\n')).toBeLessThanOrEqual(24 * 1024);
});

test('initial desktop scripts stay local and within the 200 KiB gzip budget', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // The 3D wallpaper loads later, on a graphics card only. It is weighed below.
  await page.addInitScript(() =>
    localStorage.setItem('portfolio.wallpaper.view.v1', '"2d"'),
  );
  const scripts = new Set<string>();
  page.on('request', (request) => {
    if (request.resourceType() === 'script') scripts.add(request.url());
  });
  await page.goto('/desktop.html');
  await expect(
    page.getByRole('navigation', { name: 'Applications' }),
  ).toBeVisible();
  expect(scripts.size).toBeGreaterThan(0);
  expect(await weigh(page, scripts)).toBeLessThanOrEqual(200 * 1024);
});

test('the 3D wallpaper adds at most 150 KiB gzip after the desktop shows', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() =>
    localStorage.setItem('portfolio.wallpaper.view.v1', '"2d"'),
  );
  await allowSoftware3D(page);
  await page.goto('/desktop.html');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const choice = page.getByLabel('Style');
  await expect(choice).toHaveValue('2d');
  const scripts = new Set<string>();
  page.on('request', (request) => {
    if (request.resourceType() === 'script') scripts.add(request.url());
  });
  await choice.selectOption('3d');
  await expect(page.locator('.desk-wallpaper')).toHaveAttribute(
    'data-view',
    '3d',
    { timeout: 20_000 },
  );
  expect(scripts.size).toBeGreaterThan(0);
  expect(await weigh(page, scripts)).toBeLessThanOrEqual(150 * 1024);
});
