import { test, expect, type Page } from '@playwright/test';

const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });
const routes = [
  '/',
  '/desktop.html',
  '/terminal.html',
  '/about/',
  '/experience/',
  '/projects/',
  '/projects/portfolio-os/',
  '/resume/',
];

test('every page describes itself to search results and shared links', async ({
  request,
}) => {
  const descriptions = new Set<string>();
  for (const route of routes) {
    const html = await (await request.get(route)).text();
    const meta = (key: string) =>
      html.match(
        new RegExp(`<meta (?:name|property)="${key}" content="([^"]+)"`),
      )?.[1];
    const description = meta('description');
    expect(description, route).toContain('Essa Rebano');
    descriptions.add(description!);
    // Browsers look for the encoding in the first 1024 bytes only.
    expect(html.search(/<meta charset/i), route).toBeLessThan(600);
    expect(meta('og:description'), route).toBe(description);
    expect(meta('og:title'), route).toBeTruthy();
    expect(meta('og:url'), route).toBe('https://essarebano.github.io' + route);
    expect(meta('theme-color'), route).toBeTruthy();
    expect(html.match(/rel="canonical"/g), route).toHaveLength(1);
    expect(html.match(/name="description"/g), route).toHaveLength(1);
  }
  expect(descriptions.size).toBe(routes.length);
});

test('the homepage stays light, including its images and fonts', async ({
  page,
}) => {
  const sizes: Promise<number>[] = [];
  page.on('response', (response) => {
    if (['image', 'font'].includes(response.request().resourceType()))
      sizes.push(response.body().then((body) => body.byteLength));
  });
  await page.goto('/');
  await expect(button(page, 'Start computer')).toBeVisible();
  // goto waits for images. On a busy runner the networkidle event may never
  // fire, even after every request has finished.
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  const total = (await Promise.all(sizes)).reduce((sum, n) => sum + n, 0);
  expect(total).toBeGreaterThan(0);
  expect(total).toBeLessThan(100 * 1024);
});

test('the office remembers the sound choice after a reload', async ({
  page,
}) => {
  await page.goto('/');
  await button(page, 'Unmute sound').click();
  await page.reload();
  await button(page, 'Mute sound').click();
  await page.reload();
  await expect(button(page, 'Unmute sound')).toBeVisible();
});

test('keyboard focus stays visible from the office to login and back', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const start = button(page, 'Start computer');
  await start.focus();
  await page.keyboard.press('Enter');
  const login = page.getByRole('link', { name: 'Continue as guest' });
  await expect(login).toBeFocused();
  await expect(login).toHaveCSS('outline-style', 'dashed');
  await page.keyboard.press('Escape');
  await expect(start).toBeFocused();
  await expect(start).toHaveCSS('outline-style', 'dashed');
});

test('starting with a double-click shows no focus ring', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const monitor = (await page.locator('[data-object=computer]').boundingBox())!;
  await page.mouse.dblclick(
    monitor.x + monitor.width / 2,
    monitor.y + monitor.height / 2,
  );
  const login = page.getByRole('link', { name: 'Continue as guest' });
  await expect(login).toBeFocused();
  await expect(login).not.toHaveCSS('outline-style', 'dashed');
});

test('Back to office stays clear of the guest panel on a short narrow screen', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 480 });
  await page.goto('/');
  await button(page, 'Start computer').click();
  const login = (await page
    .getByRole('link', { name: 'Continue as guest' })
    .boundingBox())!;
  const back = (await page
    .getByRole('button', { name: /Back to office/ })
    .boundingBox())!;
  expect(back.y).toBeGreaterThanOrEqual(login.y + login.height);
});

test('room settings show every option on a landscape phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 750, height: 340 });
  await page.goto('/');
  await button(page, 'Room settings').click();
  for (const option of await page.locator('#lighting button').all())
    await expect(option).toBeInViewport({ ratio: 1 });
});

test('Terminal leads to the project in two choices and links its pages', async ({
  page,
}) => {
  await page.goto('/desktop.html');
  await button(page, 'Terminal').click();
  await button(page, 'Browse projects').click();
  await button(page, 'Read PortfolioOS.txt').click();
  const log = page.getByRole('log');
  await expect(log).toContainText('A browser desktop that started');
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  await input.fill('projects');
  await input.press('Enter');
  await expect(
    log.getByRole('link', { name: '/projects/portfolio-os/ (new tab)' }),
  ).toHaveAttribute('target', '_blank');
});

test('controls that reach their limit keep keyboard focus', async ({
  page,
}) => {
  await page.goto('/desktop.html');
  await button(page, 'Architecture').click();
  await button(page, 'Diagrams').click();
  await button(page, 'Zoom in').click();
  const out = button(page, 'Zoom out');
  await out.focus();
  await page.keyboard.press('Enter');
  await expect(out).toBeDisabled();
  await expect(out).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Zoom level')).toHaveText('1×');
});

test('the desktop leads back to the office', async ({ page }) => {
  await page.goto('/desktop.html');
  await button(page, 'About PortfolioOS').click();
  await page.getByRole('link', { name: 'Back to office' }).click();
  await expect(page).toHaveURL('/');
  await expect(button(page, 'Start computer')).toBeVisible();
});

test('a slow desktop start matches the desktop and holds back its links', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date(2026, 5, 1, 10));
  await page.route('**/assets/desktop-*.js', (route) => route.abort());
  await page.goto('/desktop.html');
  await expect(page.locator('.desktop-fallback')).toHaveCSS(
    'background-color',
    'rgb(174, 206, 214)',
  );
  const recovery = page.getByRole('link', {
    name: 'View profile and projects',
  });
  await expect(recovery).toBeHidden();
  await expect(recovery).toBeVisible({ timeout: 6000 });
  for (const text of [recovery, page.getByRole('heading', { level: 1 })])
    await expect(text).toHaveCSS('color', 'rgb(25, 38, 51)');
});

test('a printed profile starts with the name and drops site navigation', async ({
  page,
}) => {
  await page.goto('/about/');
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('navigation')).toBeHidden();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('main')).toHaveCSS('border-top-width', '0px');
});

test('page links are easy to tap and the page menu fits one row', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/about/');
  const nav = page.getByRole('navigation');
  // The menu uses the visitor's system font, so check a wide one too.
  for (const font of ['system-ui', '"DejaVu Sans", Verdana, sans-serif']) {
    const tops = await nav.evaluate((element, family) => {
      element.style.fontFamily = family;
      return [...element.children].map(
        (link) => link.getBoundingClientRect().top,
      );
    }, font);
    expect(new Set(tops).size, font).toBe(1);
  }
  for (const link of await page.getByRole('link').all())
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
});
