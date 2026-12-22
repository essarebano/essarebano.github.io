import { test, expect, type Page } from '@playwright/test';

// The taskbar entry of the active app minimizes it too, under the same name.
const minimizeButton = (page: Page, name: string) =>
  page.locator('.desk-title').getByRole('button', { name: 'Minimize ' + name });
test.use({ viewport: { width: 1320, height: 850 }, reducedMotion: 'reduce' });
test('migrates legacy preferences and round-trips two windows without saving tile positions', async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      'portfolio.preferences.v1',
      JSON.stringify({ theme: 'dark', reduceMotion: true }),
    ),
  );
  await page.goto('/desktop.html');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const layout = page.getByLabel('Window layout');
  await expect(layout).toHaveValue('floating');
  await expect(page.getByLabel('Theme')).toHaveValue('dark');
  await expect(page.getByLabel('Reduce motion')).toBeChecked();
  await page.getByRole('button', { name: 'Move Settings' }).press('ArrowRight');
  await page.getByRole('button', { name: 'Open Terminal' }).click();
  await page
    .getByRole('button', { name: 'Resize Terminal' })
    .press('ArrowLeft');
  const terminal = page.getByRole('region', { name: 'Terminal window' });
  const settings = page.getByRole('region', { name: 'Settings window' });
  const floating = [await terminal.boundingBox(), await settings.boundingBox()];
  await page.getByRole('button', { name: 'Focus Settings' }).click();
  await layout.selectOption('tiled');
  await expect(page.getByRole('button', { name: 'Move Settings' })).toHaveCount(
    0,
  );
  const tile = await terminal.boundingBox();
  expect(tile!.width).toBe(660);
  expect((await settings.boundingBox())!.x).toBe(tile!.width);
  await page.getByRole('button', { name: 'Focus Terminal' }).click();
  expect(await terminal.boundingBox()).toEqual(tile);
  await page.setViewportSize({ width: 390, height: 650 });
  await expect
    .poll(async () => (await terminal.boundingBox())?.width)
    .toBe(390);
  await expect(settings).toBeHidden();
  await page.setViewportSize({ width: 1320, height: 850 });
  await expect.poll(() => terminal.boundingBox()).toEqual(tile);
  await layout.selectOption('floating');
  await expect
    .poll(async () => [
      await terminal.boundingBox(),
      await settings.boundingBox(),
    ])
    .toEqual(floating);
  await layout.selectOption('tiled');
  await page.reload();
  await expect(page.getByText('No open windows')).toBeVisible();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(layout).toHaveValue('tiled');
  await layout.selectOption('floating');
  await page.getByRole('button', { name: 'Open Terminal' }).click();
  await expect
    .poll(async () => [
      await terminal.boundingBox(),
      await settings.boundingBox(),
    ])
    .toEqual(floating);
});

test('rejects invalid layout records and warns without deleting the record', async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      'portfolio.preferences.v2',
      '{"layout":"broken","theme":"dark","reduceMotion":true}',
    ),
  );
  await page.goto('/desktop.html');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.getByLabel('Window layout')).toHaveValue('floating');
  await expect(page.getByLabel('Theme')).toHaveValue('light');
  await expect(page.getByText(/Local storage failed/)).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.getItem('portfolio.preferences.v2')),
  ).toContain('broken');
});

test('falls back to the active app when minimum sizes cannot fit, then tiles again', async ({
  page,
}) => {
  await page.goto('/desktop.html');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByLabel('Window layout').selectOption('tiled');
  for (const name of ['Terminal', 'Profile & CV', 'Architecture']) {
    await page
      .getByRole('button', { name: 'Open ' + name, exact: true })
      .click();
  }
  await page.setViewportSize({ width: 900, height: 405 });
  await expect(page.locator('.desk-frame:visible')).toHaveCount(1);
  await page.getByRole('button', { name: 'Focus Terminal' }).click();
  await expect(
    page.getByRole('button', { name: 'Close Terminal' }),
  ).toBeInViewport();
  await page.setViewportSize({ width: 1320, height: 850 });
  await expect(page.locator('.desk-frame:visible')).toHaveCount(4);
  await minimizeButton(page, 'Terminal').click();
  await expect(page.locator('.desk-frame:visible')).toHaveCount(3);
  await page
    .getByRole('button', { name: 'Restore Terminal', exact: true })
    .click();
  await expect(page.locator('.desk-frame:visible')).toHaveCount(4);
});
