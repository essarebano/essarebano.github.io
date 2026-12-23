import { test, expect, type Page } from '@playwright/test';
import { allowSoftware3D } from './software-3d';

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
  const choice = page.getByLabel('Wallpaper');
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
