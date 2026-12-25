import { expect, test } from '@playwright/test';

test('opens a clean desktop through the office or directly', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const path of ['/', '/desktop.html']) {
    expect((await page.goto(path))?.status()).toBe(200);
    if (path === '/') {
      await page.getByRole('button', { name: 'Main monitor' }).press('Enter');
      await expect(page.locator('#boot')).toBeHidden();
      await page.getByRole('link', { name: 'Continue as guest' }).click();
      await expect(page).toHaveURL('/desktop.html');
    }
    await expect(page.getByText('No open windows')).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Terminal', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('textbox', { name: 'Terminal command' }),
    ).toHaveCount(0);
  }
});

test('serves the dedicated page at missing paths with a real 404', async ({
  page,
}) => {
  for (const path of [
    '/missing',
    '/projects/unavailable/deep/',
    '/old/link.html?source=bookmark',
  ]) {
    const result = await page.goto(path);
    expect(result?.status()).toBe(404);
    await expect(page).toHaveURL(path);
    await expect(page).toHaveTitle('Page not found · Essa Rebano');
    await expect(
      page.getByRole('main').getByRole('heading', { name: 'Page not found' }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Skip startup' }),
    ).toHaveCount(0);
  }
  const head = await page.request.head('/old/link.html');
  expect(head.status()).toBe(404);
  expect(head.headers()['content-type']).toContain('text/html');
  expect(await head.text()).toBe('');
  const css = await page.request.get('/404.css');
  expect(css.ok()).toBe(true);
  expect(css.headers()['content-type']).toContain('text/css');
});

test('offers visible keyboard recovery and a working standalone Terminal', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/broken/nested/link/');
  const home = page.getByRole('link', { name: 'Open desktop' });
  await page.keyboard.press('Tab');
  await expect(home).toBeFocused();
  await expect(home).toHaveCSS('outline-style', 'solid');
  await home.press('Enter');
  await expect(page).toHaveURL('/desktop.html');
  await expect(page.getByText('No open windows')).toBeVisible();
  await page.goBack();
  await page.getByRole('link', { name: 'Open standalone Terminal' }).click();
  await expect(page).toHaveURL('/terminal.html');
  await expect(
    page.getByRole('textbox', { name: 'Terminal command' }),
  ).toBeVisible();
});

test.describe('with JavaScript disabled', () => {
  test.use({ javaScriptEnabled: false });

  test('keeps the error and recovery options readable at 320 CSS pixels', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    expect((await page.goto('/nested/missing/page/'))?.status()).toBe(404);
    await expect(
      page.getByRole('heading', { name: 'Page not found' }),
    ).toBeVisible();
    const desktop = page.getByRole('link', { name: 'Open desktop' });
    await expect(desktop).toHaveAttribute('href', '/desktop.html');
    await expect(page.getByRole('link', { name: 'Projects' })).toHaveAttribute(
      'href',
      '/projects/',
    );
    await expect(page.getByRole('link', { name: 'Profile' })).toHaveAttribute(
      'href',
      '/about/',
    );
    await expect(
      page.getByRole('link', { name: 'Open standalone Terminal' }),
    ).toHaveAttribute('href', '/terminal.html');
    expect(
      await page.locator('html').evaluate((element) => element.scrollWidth),
    ).toBeLessThanOrEqual(320);
    await desktop.click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Essa’s desktop',
    );
    await expect(
      page.getByRole('link', { name: 'Open the standalone Terminal' }),
    ).toBeVisible();
  });
});

test.describe('Terminal with JavaScript disabled', () => {
  test.use({ javaScriptEnabled: false });

  test('explains itself and leads to the plain pages', async ({ page }) => {
    await page.goto('/terminal.html');
    const main = page.getByRole('main');
    await expect(main).toHaveCount(1);
    await expect(main.getByRole('heading', { level: 1 })).toHaveText(
      'Essa’s terminal',
    );
    await expect(
      main.getByRole('link', { name: 'Browse projects' }),
    ).toBeVisible();
    await main.getByRole('link', { name: 'Read the profile' }).click();
    await expect(page).toHaveURL('/about/');
  });
});
