import { expect, test, type Page } from '@playwright/test';
import { allowSoftware3D } from './software-3d';

/** The average brightness and a fingerprint of the picture on the canvas */
const picture = (page: Page) =>
  page.locator('.desk-wallpaper').evaluate((element) => {
    const canvas = element as HTMLCanvasElement;
    const { data } = canvas
      .getContext('2d')!
      .getImageData(0, 0, canvas.width, canvas.height);
    let sum = 0;
    let print = 0;
    for (let i = 0; i < data.length; i++) {
      sum += data[i];
      print = (print * 31 + data[i]) | 0;
    }
    return { light: sum / data.length, print };
  });

async function chooseTheme(page: Page, theme: 'Light' | 'Dark') {
  await page.getByLabel('Theme').selectOption(theme);
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    sessionStorage.setItem('portfolio.boot.v1', 'done'),
  );
});

test('the live wallpaper moves and follows the theme into the evening', async ({
  page,
}) => {
  await page.goto('/desktop.html');
  const morning = await picture(page);
  await expect
    .poll(async () => (await picture(page)).print)
    .not.toBe(morning.print);
  const settings = page.getByRole('button', { name: 'Settings', exact: true });
  await settings.first().click();
  await chooseTheme(page, 'Dark');
  // A full-size window pauses the picture, so return to the desktop.
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect
    .poll(async () => (await picture(page)).light, { timeout: 15_000 })
    .toBeLessThan(morning.light * 0.75);
});

test('the wallpaper switches between 3D and 2D and remembers the choice', async ({
  page,
}) => {
  await allowSoftware3D(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  await page.goto('/desktop.html');
  const wallpaper = page.locator('.desk-wallpaper');
  await expect(wallpaper).toHaveAttribute('data-view', '3d', {
    timeout: 20_000,
  });
  const solid = await picture(page);
  expect(solid.light).toBeGreaterThan(90);
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const choice = page.getByLabel('Wallpaper');
  await expect(choice).toHaveValue('3d');
  await choice.selectOption('2d');
  await expect(wallpaper).toHaveAttribute('data-view', '2d');
  expect((await picture(page)).print).not.toBe(solid.print);
  await page.reload();
  await expect(wallpaper).toHaveAttribute('data-view', '2d');
  expect(problems).toEqual([]);
});

test('the wallpaper stays in 2D without a graphics card', async ({ page }) => {
  const scripts: string[] = [];
  page.on('request', (request) => scripts.push(request.url()));
  await page.goto('/desktop.html');
  await expect(page.locator('.desk-wallpaper')).toHaveAttribute(
    'data-view',
    '2d',
  );
  expect((await picture(page)).light).toBeGreaterThan(90);
  expect(scripts.filter((url) => /three|solid/.test(url))).toEqual([]);
});

test('Reduce motion holds a still picture for each theme', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/desktop.html');
  const day = await picture(page);
  await page.waitForTimeout(400);
  expect((await picture(page)).print).toBe(day.print);
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await chooseTheme(page, 'Dark');
  await expect
    .poll(async () => (await picture(page)).light)
    .toBeLessThan(day.light * 0.75);
});

test('a maximized window pauses the wallpaper until it can be seen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/desktop.html');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Maximize Settings' }).click();
  const restore = page.getByRole('button', { name: 'Restore Settings size' });
  await expect(restore).toBeVisible();
  const paused = await picture(page);
  await page.waitForTimeout(400);
  expect((await picture(page)).print).toBe(paused.print);
  await restore.click();
  await expect
    .poll(async () => (await picture(page)).print)
    .not.toBe(paused.print);
});
