import { expect, test, type Page } from '@playwright/test';
import { allowSoftware3D } from './software-3d';

const guide = (page: Page) =>
  page.getByRole('complementary', { name: 'Tips from Hammy' });
const start = (page: Page) =>
  page.getByRole('button', { name: 'Start computer', exact: true });

test('the office names Essa, and the work comes before the objects', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    /Essa,\s+Software Engineer/,
  );
  const order = await page
    .locator('#room')
    .evaluate((room) =>
      [...room.querySelectorAll<HTMLElement>('a, button')]
        .filter((el) => el.checkVisibility() && el.tabIndex >= 0)
        .map((el) => el.id || el.textContent!.trim() || el.title),
    );
  const [profile, projects, enter] = ['Profile', 'Projects', 'enter'].map(
    (name) => order.indexOf(name),
  );
  expect(profile).toBeGreaterThan(-1);
  expect([projects, enter]).toEqual([profile + 1, profile + 2]);
  const object = await page
    .locator('#hotspots button')
    .first()
    .evaluate((el: HTMLElement) => el.id || el.textContent!.trim() || el.title);
  expect(enter).toBeLessThan(order.indexOf(object));
  await page.getByRole('link', { name: 'Projects', exact: true }).click();
  await expect(page).toHaveURL(/\/projects\/$/);
});

for (const [width, height] of [
  [1366, 768],
  [844, 390],
  [390, 844],
  [360, 640],
])
  test(`the ways in stay put when the room arrives at ${width}×${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    let arrive = () => {};
    const held = new Promise<void>((resolve) => (arrive = resolve));
    await page.route('**/assets/index-*.js', async (route) => {
      await held;
      await route.continue();
    });
    const places = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('h1, a, button')]
          .filter((el) => el.checkVisibility({ visibilityProperty: true }))
          .map((el) => {
            const { x, y, width, height } = el.getBoundingClientRect();
            const name = el.textContent!.replace(/\s+/g, ' ').trim();
            return { name, box: [x, y, width, height].map(Math.round) };
          }),
      );
    await page.goto('/', { waitUntil: 'commit' });
    const enter = page.locator('#enter');
    await expect(enter).toBeVisible();
    // The page exists before its stylesheet, but nothing is on the screen yet.
    await page.waitForFunction(
      () => performance.getEntriesByName('first-contentful-paint').length,
    );
    await page.evaluate(() => document.fonts.ready);
    const before = await places();
    expect(before.map(({ name }) => name)).toEqual([
      'Essa, Software Engineer',
      'Profile',
      'Projects',
      'Start computer',
    ]);
    await page.getByRole('link', { name: 'Projects' }).focus();

    arrive();
    await expect(start(page)).toBeVisible();
    await expect(page.locator('#scene canvas')).toBeVisible();
    expect((await places()).slice(0, before.length)).toEqual(before);
    await expect(page.getByRole('link', { name: 'Projects' })).toBeFocused();
  });

test('Space starts the computer as well as Enter', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await start(page).press('Space');
  await expect(
    page.getByRole('link', { name: 'Continue as guest' }),
  ).toBeFocused();
});

test.describe('with JavaScript disabled', () => {
  test.use({ javaScriptEnabled: false });

  test('the office still shows the name and the ways in', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      /Essa,\s+Software Engineer/,
    );
    for (const [name, href] of [
      ['Profile', '/about/'],
      ['Projects', '/projects/'],
      ['Start computer', './desktop.html'],
    ])
      await expect(page.getByRole('link', { name })).toHaveAttribute(
        'href',
        href,
      );
    await expect(page.getByRole('button')).toHaveCount(0);
  });
});

test('three tips follow what a first visitor does and then stay away', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() =>
    localStorage.setItem('portfolio.office.view.v1', '"2d"'),
  );
  await page.goto('/');
  await expect(guide(page)).toContainText('1 of 3');
  // They take no focus and leave the room in use.
  await expect(page.locator('body')).toBeFocused();
  // Drag from the edge. At night Hammy can run across the centre and
  // dragging him counts as touching an object instead of looking around.
  const { width, height } = page.viewportSize()!;
  await page.mouse.move(width - 60, height / 2);
  await page.mouse.down();
  await page.mouse.move(width - 260, height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(guide(page)).toContainText('1 of 3');
  await page.locator('[data-object=robot]').press('Enter');
  await expect(guide(page)).toContainText('3 of 3');
  await expect(guide(page)).toContainText('on the computer');
  await page.keyboard.press('Escape');
  await guide(page).getByRole('button', { name: 'Close tips' }).press('Enter');
  await expect(guide(page)).toBeHidden();
  await expect(start(page)).toBeFocused();
  await expect(page.locator('.hint')).toBeVisible();
  await page.reload();
  await expect(start(page)).toBeVisible();
  await expect(guide(page)).toBeHidden();
  // Room settings bring them back.
  await page.getByRole('button', { name: 'Room settings' }).press('Enter');
  await page.getByRole('button', { name: 'Show tips' }).press('Enter');
  await expect(guide(page)).toContainText('1 of 3');
});

test('a returning guest gets no tips, and starting the computer ends them', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(guide(page)).toBeVisible();
  await start(page).click();
  await page.getByRole('button', { name: 'Back to office' }).click();
  await expect(start(page)).toBeVisible();
  await expect(guide(page)).toBeHidden();
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('portfolio.office.guest.v1', 'true');
  });
  await page.reload();
  await expect(start(page)).toBeVisible();
  await expect(guide(page)).toBeHidden();
});

test('the desktop opens at the hour of the room, on the same picture', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  // While the 3D code is on its way, the still picture stays.
  await allowSoftware3D(page);
  await page.route('**/assets/solid-*.js', () => {});
  await page.clock.setFixedTime(new Date(2026, 5, 1, 9));
  await page.goto('/');
  await page.getByRole('button', { name: 'Room settings' }).click();
  await page.locator('[data-mode=sunset]').click();
  await page.locator('#enter').click();
  await page.getByRole('link', { name: 'Continue as guest' }).click();
  await expect(page).toHaveURL(/desktop\.html/);
  const scene = page.locator('.desk-scene');
  await expect(scene).toHaveAttribute('data-still', 'sunset');
  await expect(scene).toHaveCSS('background-image', /sunset-[^/]+\.png/);
  // The hour is handed over once. Later visits follow the visitor's clock.
  await page.reload();
  await expect(scene).toHaveAttribute('data-still', 'morning');
});

test('two desktop tips wait for real windows and end for good', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/desktop.html');
  const tips = page.getByRole('complementary', { name: 'Desktop tips' });
  const profile = page.locator('#launch-profile');
  await expect(profile).toBeVisible();
  await expect(tips).toHaveCount(0);
  await profile.click();
  await expect(tips).toContainText('side of the screen');
  const title = page.locator('#window-profile .desk-title').first();
  const box = (await title.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(2, 400, { steps: 8 });
  await page.mouse.up();
  await expect(tips).toContainText('any app, window or document');
  await page.getByRole('button', { name: /^Commands/ }).click();
  await page.keyboard.press('Escape');
  await expect(tips).toHaveCount(0);
  await page.reload();
  await expect(page.locator('#window-profile')).toBeVisible();
  await expect(tips).toHaveCount(0);
});
