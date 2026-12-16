import { test, expect } from '@playwright/test';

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
