import { test, expect } from '@playwright/test';

test.describe('direct Pages entry points', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 625 } });
  test('serve real documents, including on nested refresh', async ({
    page,
  }) => {
    for (const [route, heading] of [
      ['/about/', 'Essa Rebano'],
      ['/experience/', 'Experience'],
      ['/projects/', 'Projects'],
      ['/projects/portfolio-os/', 'Portfolio OS'],
      ['/resume/', 'CV'],
    ]) {
      expect((await page.goto(route))?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
      await expect(
        page.getByRole('navigation', { name: 'Portfolio' }).getByRole('link'),
      ).toHaveText(['Profile', 'Projects', 'CV', 'Desktop']);
      // Structured data is inert; no page script runs here.
      await expect(
        page.locator('script:not([type="application/ld+json"]),[download]'),
      ).toHaveCount(0);
      await expect(page.locator('main')).toHaveCSS('border-top-width', '2px');
      expect(await page.locator('html').evaluate((el) => el.scrollWidth)).toBe(
        320,
      );
      for (const href of await page
        .locator('a[href^="/"]')
        .evaluateAll((links) =>
          links.map((link) => link.getAttribute('href')!),
        )) {
        expect((await page.request.head(href)).status()).toBe(200);
      }
    }
    await page.getByRole('link', { name: 'Projects' }).click();
    await page
      .getByRole('listitem')
      .getByRole('link', { name: 'Portfolio OS' })
      .click();
    await expect(page).toHaveURL('/projects/portfolio-os/');
    // Firefox exposes the 304 when Pages revalidates the cached document.
    expect([200, 304]).toContain((await page.reload())?.status());
    await expect(
      page.getByRole('link', { name: 'Projects', exact: true }),
    ).toHaveAttribute('aria-current', 'location');
    await expect(
      page.getByText('cat /portfolio/Projects/PortfolioOS.txt'),
    ).toBeVisible();
    await expect(page.locator('main')).toHaveCSS('border-top-width', '2px');
  });
});

test('opens both portfolio apps with usable profile and source links', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/desktop.html');
  await page
    .getByRole('navigation', { name: 'Applications' })
    .getByRole('button', { name: 'Profile' })
    .press('Enter');
  await expect(
    page.getByRole('heading', { name: 'Essa Rebano' }),
  ).toBeVisible();
  await expect(
    page.getByText('A downloadable CV is not available yet.'),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Profile web page (new tab)' }),
  ).toHaveAttribute('href', '/about/');
  await expect(
    page.getByRole('link', { name: 'github.com/essarebano (new tab)' }),
  ).toHaveAttribute('target', '_blank');
  await page.getByRole('button', { name: 'Close Profile' }).click();
  await page
    .getByRole('navigation', { name: 'Applications' })
    .getByRole('button', { name: 'Projects' })
    .click();
  await expect(
    page.getByText('cat /portfolio/Projects/PortfolioOS.txt'),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: /View source/ })).toHaveAttribute(
    'href',
    'https://github.com/essarebano/essarebano.github.io',
  );
});

test('loads Storybook manager and a styled story at the Pages subpath', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1120, height: 800 });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await page.goto('/storybook/?path=/story/controls-button--primary');
  const save = page
    .frameLocator('#storybook-preview-iframe')
    .getByRole('button', { name: 'Save', exact: true });
  await expect(save).toHaveCSS('background-color', 'rgb(25, 38, 51)');
  await page.reload();
  await expect(save).toHaveCSS('min-height', '44px');
  await page.goto('/storybook/?path=/docs/controls-button--docs');
  await expect(
    page
      .frameLocator('#storybook-preview-iframe')
      .getByRole('heading', { name: 'Button', exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
