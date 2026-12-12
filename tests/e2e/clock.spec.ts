import { expect, test } from '@playwright/test';

test.use({
  timezoneId: 'America/New_York',
  locale: 'en-US',
  reducedMotion: 'reduce',
});

test('updates the local date at midnight and supports pause, resume and reset', async ({
  page,
}) => {
  const start = new Date('2026-12-05T04:59:00Z');
  await page.clock.install({ time: start });
  await page.clock.pauseAt(start);
  await page.goto('/');
  const date = page.locator('time');
  await expect(date).toHaveText(/Dec 4, 2026.*11:59 PM/);
  const timer = page.getByRole('button', { name: 'Timer' });
  await timer.press('Enter');
  await expect(timer).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('spinbutton', { name: 'Minutes' }).fill('2');
  await page.getByRole('button', { name: 'Start' }).press('Enter');
  const remaining = page.getByRole('timer');
  await expect(remaining).toHaveText('2:00');
  await page.clock.fastForward(30_000);
  await expect(remaining).toHaveText('1:30');
  await page.getByRole('button', { name: 'Pause' }).press('Enter');
  await expect(page.getByRole('button', { name: 'Resume' })).toBeFocused();
  await page.clock.fastForward(60_000);
  await expect(date).toHaveText(/Dec 5, 2026.*12:00 AM/);
  await expect(remaining).toHaveText('1:30');
  await page.getByRole('button', { name: 'Resume' }).press('Enter');
  await timer.press('Enter');
  await expect(timer).toHaveAttribute('aria-expanded', 'false');
  await expect(timer).toContainText('1:30');
  await page.clock.fastForward(90_000);
  await expect(page.getByRole('status')).toHaveText('Time is up.');
  await page.clock.setSystemTime(start);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(date).toHaveText(/Dec 4, 2026.*11:59 PM/);
  await expect(page.getByRole('status')).toHaveText('Time is up.');
  await timer.press('Enter');
  await expect(remaining).toHaveText('0:00');
  await page.getByRole('button', { name: 'Reset', exact: true }).press('Enter');
  await expect(remaining).toHaveCount(0);
  await expect(page.getByRole('status')).toBeEmpty();
  await page.getByRole('button', { name: 'Start' }).press('Enter');
  await page.reload();
  await expect(timer).toHaveAttribute('aria-expanded', 'false');
  await timer.press('Enter');
  await expect(remaining).toHaveCount(0);
});

test('fits the timer and mobile Home controls at 320 CSS pixels', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Essa’s desktop',
  );
  await page.getByRole('button', { name: 'Timer' }).click();
  await expect(page.getByRole('button', { name: 'Home' })).toBeInViewport();
  await expect(
    page.getByRole('spinbutton', { name: 'Minutes' }),
  ).toBeInViewport();
  await expect(
    page.getByRole('button', { name: 'Reset', exact: true }),
  ).toBeInViewport();
  expect(
    await page.locator('html').evaluate((element) => element.scrollWidth),
  ).toBe(320);
  await page.setViewportSize({ width: 320, height: 225 });
  const settings = page.getByRole('region', { name: 'Settings window' });
  await expect
    .poll(async () => (await settings.boundingBox())?.height)
    .toBeGreaterThan(100);
});
