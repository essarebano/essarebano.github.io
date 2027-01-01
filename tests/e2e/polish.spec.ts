import { test, expect, type Page } from '@playwright/test';

const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });
const routes = [
  '/',
  '/desktop.html',
  '/terminal.html',
  '/race.html',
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
  // The profile promises skills and experience only once it holds them.
  expect(descriptions).toContain(
    'Profile and skills of Essa Rebano, software engineer.',
  );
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

for (const [width, height, text] of [
  [430, 320, 16],
  [421, 400, 16],
  [390, 664, 24],
  [390, 844, 32],
  [1366, 650, 32],
  [430, 525, 16],
  [600, 521, 16],
  [320, 521, 16],
  [320, 256, 16],
  [320, 568, 32],
  [640, 360, 16],
  [844, 390, 16],
  [844, 390, 24],
  [1280, 800, 32],
  [390, 844, 16],
  [768, 1024, 16],
  [1440, 900, 16],
])
  test(`login keeps both ways on in reach at ${width}x${height} with ${text}px text`, async ({
    page,
  }) => {
    // A browser's own text size, which also counts in media queries.
    const session = await page.context().newCDPSession(page);
    await session.send('Page.setFontSizes', {
      fontSizes: { standard: text, fixed: text },
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.locator('#enter').dispatchEvent('click');
    const guest = page.getByRole('link', { name: 'Continue as guest' });
    const back = page.getByRole('button', { name: 'Back to office' });
    await expect(guest).toBeVisible();
    const box = (selector: string) =>
      page.locator(selector).evaluate((el) => {
        const { left, top, right, bottom } = el.getBoundingClientRect();
        return { left, top, right, bottom };
      });
    const parts = await Promise.all(
      ['.lock-time', '.account', '.back'].map(box),
    );
    parts.forEach((a, i) => {
      expect(a.left).toBeGreaterThanOrEqual(0);
      expect(a.right).toBeLessThanOrEqual(width);
      for (const b of parts.slice(i + 1))
        expect(
          a.right <= b.left ||
            b.right <= a.left ||
            a.bottom <= b.top ||
            b.bottom <= a.top,
          JSON.stringify([a, b]),
        ).toBe(true);
    });
    for (const control of [guest, back, page.locator('.lock-time')]) {
      await control.scrollIntoViewIfNeeded();
      // Rounding can leave a hundredth of a pixel outside.
      await expect(control).toBeInViewport({ ratio: 0.99 });
    }
    // Ordinary screens show everything at once, with Back in its corner.
    if (text === 16 && (height > 640 || width > 800)) {
      expect(
        await page
          .locator('#login')
          .evaluate((el) => el.scrollHeight - el.clientHeight),
      ).toBe(0);
      const { left, bottom } = await box('.back');
      expect([left, height - bottom]).toEqual(
        height > 520 ? [24, 24] : [10, 12],
      );
    }
    await back.click();
    await expect(page.locator('#room')).toBeVisible();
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
  await expect(log).toContainText('engineering notes');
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
  await button(page, 'About Portfolio OS').click();
  await page.getByRole('link', { name: 'Back to office' }).click();
  // The URL changes before the office module takes over the link.
  await page.waitForURL('/', { waitUntil: 'load' });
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
