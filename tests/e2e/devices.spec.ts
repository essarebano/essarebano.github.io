import { expect, test, type Page } from '@playwright/test';

// Chromium stands in for every device. It shows the layout, not the speed.
const devices = [
  ['small phone', 320, 568, true],
  ['phone', 393, 852, true],
  ['large phone', 430, 932, true],
  ['phone sideways', 844, 390, true],
  ['folded phone', 344, 882, true],
  ['open foldable', 853, 1280, true],
  ['half-open foldable', 853, 610, true],
  ['tablet', 1024, 768, true],
  ['laptop', 1366, 768, false],
  ['ultrawide monitor', 3440, 1440, false],
  ['4K TV', 3840, 2160, false],
] as const;

/** Controls that stick out of the screen or cover each other */
const problems = (page: Page, controls: string) =>
  page.evaluate((selector) => {
    const found: string[] = [];
    const root = document.documentElement;
    if (root.scrollWidth > root.clientWidth) found.push('scrolls sideways');
    const all = [...document.querySelectorAll<HTMLElement>(selector)].filter(
      (el) => el.checkVisibility({ visibilityProperty: true }),
    );
    if (!all.length) found.push('no controls');
    const boxes = all.map((el) => el.getBoundingClientRect());
    const name = (i: number) =>
      all[i].id || all[i].className || all[i].textContent;
    boxes.forEach((a, i) => {
      if (a.left < -1 || a.right > innerWidth + 1)
        found.push(name(i) + ' sticks out');
      boxes.slice(i + 1).forEach((b, j) => {
        if (
          a.left < b.right - 1 &&
          b.left < a.right - 1 &&
          a.top < b.bottom - 1 &&
          b.top < a.bottom - 1
        )
          found.push(name(i) + ' covers ' + name(i + 1 + j));
      });
    });
    return found;
  }, controls);

test.beforeEach(() => {
  test.skip(test.info().project.name !== 'desktop', 'It sets its own screens.');
});

for (const [name, width, height, finger] of devices)
  test.describe(name, () => {
    test.use({
      viewport: { width, height },
      hasTouch: finger,
      isMobile: finger,
    });
    test('fits the office, login, desktop and pages', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');
      const guide = page.locator('#guide');
      await expect(guide).toBeVisible();
      const around =
        '.brand, .controls > button, #ways > *, #look > button, #guide';
      expect(await problems(page, around)).toEqual([]);
      for (const way of await page.locator('#ways > *').all()) {
        await expect(way).toBeInViewport({ ratio: 1 });
        expect((await way.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      }
      await guide.getByRole('button').click();
      expect(await problems(page, around + ', .hint')).toEqual([]);

      await page.locator('#enter').click();
      const guest = page.getByRole('link', { name: 'Continue as guest' });
      await expect(guest).toBeInViewport({ ratio: 1 });
      expect(await problems(page, '.lock-time, .account, .back')).toEqual([]);
      await guest.click();

      const card = page.locator('.desk-start');
      await expect(card).toBeInViewport({ ratio: 0.5 });
      expect(
        await problems(page, '.desk-start, .desk-launcher button'),
      ).toEqual([]);
      const work = page.getByRole('button', { name: 'View profile' });
      await expect(work).toBeInViewport({ ratio: 0.95 });
      await work.click();
      await expect(page.locator('#window-profile')).toBeInViewport({
        ratio: 0.95,
      });
      for (const path of ['/about/', '/projects/portfolio-os/']) {
        await page.goto(path);
        expect(await problems(page, 'nav a'), path).toEqual([]);
      }
    });
  });

test('a 4K screen without scaling doubles the lettering and the windows', async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 3840, height: 2160 },
    reducedMotion: 'reduce',
  });
  await page.goto('/desktop.html#app=profile');
  await expect(page.locator('html')).toHaveCSS('font-size', '32px');
  const box = (await page.locator('#window-profile').boundingBox())!;
  expect(box.width).toBeGreaterThanOrEqual(1060);
  await page.close();
});
