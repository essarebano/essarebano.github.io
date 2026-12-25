import { expect, test, type Page } from '@playwright/test';
import { allowSoftware3D } from './software-3d';

/**
 * The average brightness and a fingerprint of the picture on the screen. The
 * 3D canvas lies below the 2D one, which stays clear except for dissolves.
 */
const picture = (page: Page) =>
  page.locator('.desk-wallpaper').evaluate((element) => {
    const top = element as HTMLCanvasElement;
    const canvas = document.createElement('canvas');
    canvas.width = top.width;
    canvas.height = top.height;
    const context = canvas.getContext('2d')!;
    for (const layer of document.querySelectorAll<HTMLCanvasElement>(
      '.desk-scene canvas, .desk-wallpaper',
    ))
      context.drawImage(layer, 0, 0, canvas.width, canvas.height);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    let sum = 0;
    let print = 0;
    for (let i = 0; i < data.length; i++) {
      // Alpha is always full, so it would hide how dark the picture is.
      if (i % 4 < 3) sum += data[i];
      print = (print * 31 + data[i]) | 0;
    }
    return { light: sum / (data.length * 0.75), print };
  });

async function chooseTheme(page: Page, theme: 'Light' | 'Dark') {
  await page.getByLabel('Theme').selectOption(theme);
}

test.beforeEach(async ({ page }) => {
  // The Auto theme is light at this hour.
  await page.clock.setFixedTime(new Date(2026, 5, 1, 10));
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
  const choice = page.getByLabel('Style');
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

test('the Auto theme starts the wallpaper in the evening at night', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/desktop.html');
  const day = await picture(page);
  await page.clock.setFixedTime(new Date(2026, 5, 1, 21));
  await page.reload();
  expect((await picture(page)).light).toBeLessThan(day.light * 0.75);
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

test('Settings holds an hour, an event and the weather', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/desktop.html');
  const usual = await picture(page);
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const change = async (label: string, option: string) => {
    const before = await picture(page);
    await page.getByLabel(label).selectOption(option);
    await expect
      .poll(async () => (await picture(page)).print)
      .not.toBe(before.print);
  };
  await change('Time of day', 'Evening');
  expect((await picture(page)).light).toBeLessThan(usual.light * 0.75);
  await expect(page.getByLabel('Length of a day')).toBeDisabled();
  await change('Event', 'Concert');
  await change('Weather', 'Rain');
  await change('Streets', 'Calm');

  // A refresh keeps Settings open.
  await page.reload();
  expect((await picture(page)).light).toBeLessThan(usual.light * 0.75);
  await expect(page.getByLabel('Event')).toHaveValue('concert');
  await expect(page.getByLabel('Weather')).toHaveValue('rain');

  await page
    .getByRole('button', { name: 'Restore wallpaper defaults' })
    .click();
  await expect(page.getByLabel('Time of day')).toHaveValue('cycle');
  await expect(page.getByLabel('Event')).toHaveValue('random');
  await expect
    .poll(async () => (await picture(page)).light)
    .toBeGreaterThan(usual.light * 0.9);
});

test('a chosen hour stays while the city keeps moving', async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      'portfolio.wallpaper.options.v1',
      JSON.stringify({
        time: 'evening',
        minutes: '5',
        weather: 'clear',
        event: 'none',
        streets: 'busy',
        christmas: 'off',
      }),
    ),
  );
  await page.goto('/desktop.html');
  const evening = await picture(page);
  await expect
    .poll(async () => (await picture(page)).print)
    .not.toBe(evening.print);
  // The light theme would bring the morning back in a cycle.
  await page.waitForTimeout(1500);
  const later = (await picture(page)).light;
  expect(Math.abs(later - evening.light)).toBeLessThan(6);
});

test('unknown wallpaper settings fall back to the defaults', async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      'portfolio.wallpaper.options.v1',
      '{"time":"midnight","event":7}',
    ),
  );
  await page.goto('/desktop.html');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.getByLabel('Time of day')).toHaveValue('cycle');
  await expect(page.getByLabel('Event')).toHaveValue('random');
});

test('a pastel gradient replaces the city and keeps day and night', async ({
  page,
}) => {
  await page.goto('/desktop.html');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByLabel('Style').selectOption('gradient');
  const wallpaper = page.locator('.desk-wallpaper');
  await expect(wallpaper).toHaveAttribute('data-view', 'gradient');
  await expect(page.getByLabel('Weather')).toHaveCount(0);
  await expect(page.getByLabel('Length of a day')).toBeEnabled();
  /** The average brightness of the colors */
  const light = () =>
    wallpaper.evaluate((element) => {
      const colors =
        getComputedStyle(element).backgroundImage.match(/\d+(?=[,) ])/g)!;
      return colors.reduce((sum, one) => sum + Number(one), 0) / colors.length;
    });
  expect(await light()).toBeGreaterThan(170);
  await page.getByLabel('Theme').selectOption('Dark');
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(light, { timeout: 15_000 }).toBeLessThan(110);
  await page.getByLabel('Time of day').selectOption('Morning');
  await expect.poll(light, { timeout: 15_000 }).toBeGreaterThan(170);

  await page.reload();
  await expect(wallpaper).toHaveAttribute('data-view', 'gradient');
  await page.getByLabel('Style').selectOption('2d');
  await expect(wallpaper).toHaveAttribute('data-view', '2d');
  await expect(page.getByLabel('Weather')).toHaveCount(1);
});

test('the 3D wallpaper appears even if the browser never reports its shaders ready', async ({
  page,
}) => {
  await allowSoftware3D(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    const { getExtension, getProgramParameter } =
      WebGL2RenderingContext.prototype;
    // The test renderer lacks KHR_parallel_shader_compile, which Safari has.
    WebGL2RenderingContext.prototype.getExtension = function (
      this: WebGL2RenderingContext,
      name: string,
    ) {
      return name === 'KHR_parallel_shader_compile'
        ? { COMPLETION_STATUS_KHR: 0x91b1 }
        : (getExtension.call(this, name as 'WEBGL_multi_draw') as unknown);
    } as typeof getExtension;
    WebGL2RenderingContext.prototype.getProgramParameter = function (
      program,
      name,
    ) {
      return name === 0x91b1
        ? false
        : (getProgramParameter.call(this, program, name) as unknown);
    };
  });
  await page.goto('/desktop.html');
  await expect(page.locator('.desk-wallpaper')).toHaveAttribute(
    'data-view',
    '3d',
    { timeout: 20_000 },
  );
  expect((await picture(page)).light).toBeGreaterThan(90);
});

test('a graphics context lost while 3D loads leaves a moving 2D wallpaper', async ({
  page,
}) => {
  await allowSoftware3D(page);
  await page.addInitScript(() => {
    const { linkProgram } = WebGL2RenderingContext.prototype;
    let lost = false;
    WebGL2RenderingContext.prototype.linkProgram = function (program) {
      linkProgram.call(this, program);
      if (lost) return;
      lost = true;
      setTimeout(() => this.getExtension('WEBGL_lose_context')!.loseContext());
    };
  });
  await page.goto('/desktop.html');
  await expect(page.locator('.desk-wallpaper')).toHaveAttribute(
    'data-view',
    '2d',
  );
  // The shaders can still report that they are ready after the loss.
  await page.waitForTimeout(1500);
  await expect(page.locator('.desk-wallpaper')).toHaveAttribute(
    'data-view',
    '2d',
  );
  const before = await picture(page);
  await expect
    .poll(async () => (await picture(page)).print)
    .not.toBe(before.print);
});

test('a still picture by the local clock is right after a window covered it', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/desktop.html');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await chooseTheme(page, 'Light');
  await page.getByLabel('Time of day').selectOption('My local time');
  const morning = await picture(page);
  await page.getByRole('button', { name: 'Maximize Settings' }).click();
  const restore = page.getByRole('button', { name: 'Restore Settings size' });
  await expect(restore).toBeVisible();
  await page.clock.setFixedTime(new Date(2026, 5, 1, 22));
  await restore.click();
  await expect
    .poll(async () => (await picture(page)).light)
    .toBeLessThan(morning.light * 0.75);
});
