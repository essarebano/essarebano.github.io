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
  await page.goto('/desktop.html');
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
  await page.goto('/desktop.html');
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

test('the wall clock follows real seconds and midnight during a lighting preview', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-12-05T04:59:00Z') });
  await page.clock.pauseAt(new Date('2026-12-05T04:59:59.650Z'));
  await page.goto('/');
  const wall = page.getByRole('button', { name: 'Wall clock', exact: true });
  const digital = page.locator('#time span');
  await expect(digital).toHaveText('11:59 PM');
  await page.getByRole('button', { name: 'Room lighting' }).press('Enter');
  await page
    .getByRole('button', { name: 'Morning', exact: true })
    .press('Enter');
  await page.clock.fastForward(350);
  await expect(digital).toHaveText('12:00 AM');
  await expect(page.locator('body')).toHaveAttribute('data-time', 'morning');
  await wall.press('Enter');
  const detail = page.locator('dialog time');
  await expect(detail).toHaveText('12:00:00 AM');
  const dial = page.locator('dialog canvas');
  const pixels = () =>
    dial.evaluate((el) => (el as HTMLCanvasElement).toDataURL());
  const midnight = await pixels();
  // At twelve all three hands align. Each must remain visible.
  expect(
    await dial.evaluate((el) => {
      const ctx = (el as HTMLCanvasElement).getContext('2d')!;
      return [
        [19, 16],
        [20, 16],
        [21, 16],
      ]
        .map(([x, y]) => {
          const [r, g] = ctx.getImageData(x, y, 1, 1).data;
          return r > g * 2 ? 'second' : g > r ? 'minute' : 'hour';
        })
        .sort();
    }),
  ).toEqual(['hour', 'minute', 'second']);
  await page.clock.fastForward(1000);
  await expect(detail).toHaveText('12:00:01 AM');
  expect(await pixels()).not.toEqual(midnight);
  await page.clock.setSystemTime(new Date('2026-12-05T20:30:45Z'));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(detail).toHaveText('3:30:45 PM');
  await expect(detail).toHaveAttribute('datetime', '15:30:45');
  // Relative to the dial's center, the hands should point left, down and just below three.
  const hands = await dial.evaluate((el) => {
    const ctx = (el as HTMLCanvasElement).getContext('2d')!;
    const pixel = (x: number, y: number) => {
      const [r, g, b] = ctx.getImageData(20 + x, 21 + y, 1, 1).data;
      return r > 2 * g ? 'red' : b > r ? 'dark' : 'face';
    };
    return [pixel(-9, 0), pixel(-1, 10), pixel(6, 2)];
  });
  expect(hands).toEqual(['red', 'dark', 'dark']);
  await expect(digital).toHaveText('3:30 PM');
  await expect(wall).toHaveAccessibleDescription('3:30:45 PM');
  await page
    .getByRole('button', { name: 'Local time', exact: true })
    .press('Enter');
  await expect(page.locator('body')).toHaveAttribute('data-time', 'day');
});

test('the corkboard tracks local midnight, leap day and a restored tab', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2028-02-29T04:59:00Z') });
  await page.clock.pauseAt(new Date('2028-02-29T04:59:59Z'));
  await page.goto('/');
  const calendar = page.getByRole('button', { name: 'Calendar', exact: true });
  await expect(calendar).toHaveAccessibleDescription(
    'Monday, February 28, 2028',
  );
  await calendar.press('Enter');
  const today = page.locator('dialog time');
  const current = page.locator('td[aria-current="date"]');
  await expect(today).toHaveText('Monday, February 28, 2028');
  await page.clock.fastForward(1000);
  await expect(today).toHaveText('Tuesday, February 29, 2028');
  await expect(today).toHaveAttribute('datetime', '2028-02-29');
  await expect(current).toHaveText('29');
  await expect(current).toHaveJSProperty('cellIndex', 2);
  await expect(
    page
      .getByRole('table', { name: 'February 2028' })
      .getByRole('cell', { name: '30' }),
  ).toHaveCount(0);
  await page.clock.fastForward(86400000);
  await expect(today).toHaveText('Wednesday, March 1, 2028');
  await expect(current).toHaveText('1');
  await expect(
    page
      .getByRole('table', { name: 'March 2028' })
      .getByRole('cell', { name: '31' }),
  ).toBeVisible();
  await page.clock.setSystemTime(new Date('2029-01-01T05:05:00Z'));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(today).toHaveText('Monday, January 1, 2029');
  await page.keyboard.press('Escape');
  await expect(calendar).toHaveAccessibleDescription('Monday, January 1, 2029');
});
