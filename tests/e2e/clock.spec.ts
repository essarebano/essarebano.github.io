import { expect, test } from '@playwright/test';

test.use({
  timezoneId: 'America/New_York',
  locale: 'en-US',
  reducedMotion: 'reduce',
});

test('updates the local date at midnight without a countdown control', async ({
  page,
}) => {
  const start = new Date('2026-12-05T04:59:00Z');
  await page.clock.install({ time: start });
  await page.clock.pauseAt(start);
  await page.goto('/');
  const date = page.locator('time');
  await expect(date).toHaveText(/Dec 4, 2026.*11:59 PM/);
  await expect(page.getByRole('button', { name: 'Timer' })).toHaveCount(0);
  await page.clock.fastForward(60_000);
  await expect(date).toHaveText(/Dec 5, 2026.*12:00 AM/);
  await page.clock.setSystemTime(start);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(date).toHaveText(/Dec 4, 2026.*11:59 PM/);
});

test('fits the mobile Home control at 320 CSS pixels', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Essa’s desktop',
  );
  await expect(page.getByRole('button', { name: 'Home' })).toBeInViewport();
  expect(
    await page.locator('html').evaluate((element) => element.scrollWidth),
  ).toBe(320);
  await page.setViewportSize({ width: 320, height: 225 });
  const settings = page.getByRole('region', { name: 'Settings window' });
  await expect
    .poll(async () => (await settings.boundingBox())?.height)
    .toBeGreaterThan(100);
});
