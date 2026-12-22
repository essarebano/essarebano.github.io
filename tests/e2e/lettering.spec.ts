import { expect, test, type Page } from '@playwright/test';

const pages = ['/about/', '/projects/', '/projects/portfolio-os/', '/resume/'];

/** Each visible text in the pixel font, with its size and letter spacing. */
const lettering = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('body *')]
      .filter(
        (el) =>
          el.checkVisibility() &&
          [...el.childNodes].some(
            (node) => node.nodeType === 3 && node.textContent!.trim(),
          ),
      )
      .map((el) => ({ el, style: getComputedStyle(el) }))
      .filter(({ style }) => /Jersey|Pixelify/.test(style.fontFamily))
      .map(({ el, style }) => ({
        text: el.textContent!.trim().slice(0, 40),
        family: style.fontFamily.split(',')[0].replaceAll('"', ''),
        size: parseFloat(style.fontSize),
        spacing: parseFloat(style.letterSpacing) || 0,
      })),
  );

/** One design pixel is a sixteenth of the size, so it must divide evenly. */
async function expectSharp(page: Page, state: string) {
  const found = await lettering(page);
  expect(found.length, state).toBeGreaterThan(0);
  expect(
    found.filter(
      ({ family, size, spacing }) =>
        family !== 'Jersey Grid' || size % 16 || spacing % 1,
    ),
    state,
  ).toEqual([]);
}

test('page titles and labels use the pixel lettering at sharp sizes', async ({
  page,
}) => {
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of pages) {
      await page.goto(path);
      await expectSharp(page, path + ' at ' + width);
      const names = (await lettering(page)).map(({ text }) => text);
      for (const heading of await page.locator('h1, h2').allTextContents())
        expect(names).toContain(heading);
    }
  }
});

test('the desktop uses it for titles, menus, icons and buttons', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/desktop.html');
    const icons = page.getByRole('navigation', { name: 'Applications' });
    await expect(icons).toBeVisible();
    await expectSharp(page, 'launcher at ' + width);
    for (const app of ['Settings', 'Architecture', 'Projects']) {
      await page.goto('/desktop.html');
      await icons.getByRole('button', { name: app }).click();
      const content = page
        .getByRole('region', { name: app + ' window' })
        .locator('.desk-content');
      await expect(content.getByRole('heading').first()).toBeVisible();
      await page.getByRole('button', { name: 'View', exact: true }).click();
      await expectSharp(page, app + ' at ' + width);
      const names = (await lettering(page)).map(({ text }) => text);
      expect(names).toEqual(expect.arrayContaining([app, 'Portfolio', 'Dark']));
      expect(names).toContain(
        await content.getByRole('heading').first().textContent(),
      );
    }
  }
});

test('late lettering moves nothing on the page', async ({ page }) => {
  let deliver = () => {};
  await page.route('**/jersey-10-latin.woff2', async (route) => {
    await new Promise<void>((resolve) => (deliver = resolve));
    await route.continue();
  });
  const font = () =>
    page.evaluate(
      () =>
        [...document.fonts].find((face) => face.family.includes('Jersey Grid'))
          ?.status,
    );
  const boxes = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('main, h1, h2, p, nav a')].map((el) => {
        const box = el.getBoundingClientRect();
        return [box.top, box.height];
      }),
    );
  for (const width of [1440, 412, 390, 360])
    for (const path of pages) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path, { waitUntil: 'commit' });
      await expect.poll(font).toBe('loading');
      // Text already shows in the system font.
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await page.waitForFunction(() => document.readyState !== 'loading');
      const before = await boxes();
      deliver();
      await expect.poll(font).toBe('loaded');
      expect(await boxes(), path + ' at ' + width).toEqual(before);
    }
});

test('the missing page draws its lettering, because its policy allows no font', async ({
  page,
}) => {
  await page.goto('/missing');
  await expect(
    page.getByRole('banner').getByRole('img', { name: 'Essa’s desktop' }),
  ).toBeVisible();
  expect(await lettering(page)).toEqual([]);
  const icon = await (await page.request.get('/favicon.svg')).text();
  const shapes = (svg: string) => svg.match(/ d="[^"]+"/g);
  expect(
    shapes(await page.locator('.logo').evaluate((el) => el.outerHTML)),
  ).toEqual(shapes(icon));
});
