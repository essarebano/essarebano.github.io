import { expect, test, type Page } from '@playwright/test';

async function interact(page: Page, x: number, y: number) {
  const { width, height } = page.viewportSize()!;
  const scale = Math.min(
    (height - (height > 640 ? 112 : 60)) / 418,
    width / 510,
  );
  const point = [
    width / 2 + (x - 250) * scale,
    height / 2 + (y - 209) * scale,
  ] as const;
  if (test.info().project.name === 'touch')
    await page.touchscreen.tap(...point);
  else await page.mouse.click(...point);
}

for (const [device, x, y] of [
  ['monitor', 132, 130],
  ['laptop', 77, 191],
] as const) {
  test(`office ${device} enters the existing desktop once`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    await expect(page.locator('#scene canvas')).toBeVisible();
    await interact(page, x, y);
    const skip = page.getByRole('button', { name: 'Skip startup' });
    if (device === 'laptop') await skip.press('Enter');
    else
      await expect(
        page.getByRole('img', { name: 'Steaming sweet potato' }),
      ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Guest' })).toBeVisible();
    await expect(page.locator('input')).toHaveCount(0);
    await page.getByRole('link', { name: 'Log In' }).click();
    await expect(page).toHaveURL('/desktop.html');
    await expect(skip).toHaveCount(0);
    await page.getByRole('button', { name: 'Terminal', exact: true }).click();
    await expect(
      page.getByRole('textbox', { name: 'Terminal command' }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });
}
test('return to the room and start another device', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('#enter').click();
  await page.getByRole('button', { name: 'Back to office' }).click();
  await page.getByRole('button', { name: 'Start laptop' }).press('Enter');
  await expect(page.getByRole('link', { name: 'Log In' })).toBeVisible();
});

test('blocked audio cannot prevent startup', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'AudioContext', {
      value: class {
        constructor() {
          throw new Error('Audio disabled');
        }
      },
    });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Play music' }).press('Enter');
  await expect(page.getByRole('status')).toHaveText('Audio unavailable');
  await page.getByRole('button', { name: 'Start monitor' }).press('Enter');
  await page.getByRole('link', { name: 'Log In' }).click();
  await expect(
    page.getByRole('navigation', { name: 'Applications' }),
  ).toBeVisible();
});

test('office follows stored motion preference and changes during startup', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.locator('#enter').click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('#loginButton')).toBeVisible();
  await page.evaluate(() =>
    localStorage.setItem(
      'portfolio.preferences.v2',
      JSON.stringify({
        theme: 'light',
        layout: 'floating',
        reduceMotion: true,
      }),
    ),
  );
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.reload();
  await page.locator('#enter').click();
  await expect(page.locator('#skip')).toBeHidden();
  await expect(page.locator('#loginButton')).toBeVisible();
});

test('office bundle failure leaves a working portfolio route', async ({
  page,
}) => {
  await page.route('**/assets/index-*.js', (route) => route.abort());
  await page.goto('/');
  await expect(
    page.getByRole('link', { name: 'Open desktop' }),
  ).toHaveAttribute('href', './desktop.html');
  await page.getByRole('link', { name: 'View profile and projects' }).click();
  await expect(
    page.getByRole('heading', { name: 'Essa Rebano' }),
  ).toBeVisible();
});

test('explores the office without leaving the room', async ({ page }) => {
  await page.goto('/');
  const use = (name: string) =>
    page.getByRole('button', { name, exact: true }).press('Enter');
  await use('Explore corkboard');
  await expect(page.getByText('Weekend list')).toBeVisible();
  const next = page.getByRole('button', { name: /Next/ });
  const previous = page.getByRole('button', { name: /Previous/ });
  await next.press('Enter');
  await expect(page.locator('dialog canvas')).toBeVisible();
  await expect(next).toBeFocused();
  await previous.press('Enter');
  await expect(previous).toBeFocused();
  await expect(page.getByText('Weekend list')).toBeVisible();
  await page.keyboard.press('Escape');
  await use('Room lighting');
  await page.getByRole('button', { name: 'Sunset' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-time', 'sunset');
  await use('Toggle lights');
  await use('Room lighting');
  await page.getByRole('button', { name: 'Switch lamp on' }).click();
  await use('Hug Dedenne');
  await expect(page.locator('#toast')).toContainText('Dedenne');
  await use('Sip coffee');
  await expect(page.locator('#toast')).toContainText('coffee');
  await use('Sip coffee');
  await use('Sip coffee');
  await expect(page.locator('#tooltip')).toHaveText('Refill coffee');
  await use('Refill coffee');
  await expect(page.locator('#tooltip')).toHaveText('Sip coffee');
  await use('Play music');
  await expect(page.locator('#toast')).toContainText('After Hours');
  await expect(page.locator('#tooltip')).toHaveText('Pause music');
  await use('Pause music');
  await expect(page.locator('#tooltip')).toHaveText('Play music');
  await expect(page).toHaveURL('/');
});

test('login still skips the second boot with storage disabled', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'sessionStorage', {
      get() {
        throw new Error('Blocked');
      },
    });
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.locator('#enter').click();
  await page.locator('#skip').press('Enter');
  await page.getByRole('link', { name: 'Log In' }).click();
  await expect(page).toHaveURL('/desktop.html#office');
  await expect(page.getByRole('button', { name: 'Skip startup' })).toHaveCount(
    0,
  );
  await expect(
    page.getByRole('navigation', { name: 'Applications' }),
  ).toBeVisible();
});

test('the TV follows the local clock and the consoles select game mode', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install({ time: new Date(2026, 5, 1, 8, 0, 0) });
  await page.goto('/');
  const body = page.locator('body');
  await expect(page).toHaveTitle('The Office · Essa Rebano');
  await expect(body).toHaveAttribute('data-tv', 'news');
  await expect(body).toHaveAttribute('data-activity', 'work');
  const sky = () =>
    page.locator('#sky').evaluate((el) => getComputedStyle(el).backgroundImage);
  const morning = await sky();
  await page.clock.fastForward(4 * 3600000);
  await expect(body).toHaveAttribute('data-activity', 'meeting');
  const afternoon = await sky();
  await expect(body).toHaveAttribute('data-tv', 'off');
  await page.clock.fastForward(5 * 3600000);
  await expect(body).toHaveAttribute('data-activity', 'evening');
  const dusk = await sky();
  await expect(body).toHaveAttribute('data-tv', 'game');
  await page.clock.fastForward(4 * 3600000);
  await expect(body).toHaveAttribute('data-time', 'night');
  expect(new Set([morning, afternoon, dusk, await sky()]).size).toBe(4);
  await expect(body).toHaveAttribute('data-tv', 'game');
  const use = (name: string) =>
    page.getByRole('button', { name, exact: true }).press('Enter');
  for (const device of ['Steam Deck', 'Play on PS4', 'Game controller']) {
    await use('Controller pegboard');
    await use('TV off');
    await expect(body).toHaveAttribute('data-tv', 'off');
    await use(device);
    await expect(body).toHaveAttribute('data-tv', 'game');
  }
  await use('Controller pegboard');
  await use('Morning news');
  await expect(body).toHaveAttribute('data-tv', 'news');
  await use('Controller pegboard');
  await use('Follow time of day');
  await expect(body).toHaveAttribute('data-tv', 'game');
});

test('portrait monitor shows the active workspace without starting the desktop', async ({
  page,
}) => {
  await page.goto('/');
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true });
  const preview = async (time: string) => {
    await interact(page, 432, 151);
    await button(time).click();
    await interact(page, 199, 113);
  };
  await preview('Morning');
  await expect(page.getByRole('dialog', { name: 'Code editor' })).toBeVisible();
  await button('sky.css').click();
  await expect(page.locator('pre')).toContainText('linear-gradient');
  await button('Close').click();
  await preview('Afternoon');
  await expect(page.getByRole('dialog', { name: 'Team chat' })).toBeVisible();
  await button('# coffee').click();
  const heart = page.getByRole('button', { name: /React to/ }).first();
  await heart.click();
  await expect(heart).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await preview('Night');
  await expect(
    page.getByRole('heading', { name: 'Catching the last light' }),
  ).toBeVisible();
  await page.getByRole('button', { name: /Next article/ }).click();
  await expect(
    page.getByRole('heading', { name: 'A window after dark' }),
  ).toBeVisible();
  await button('Close').click();
  await expect(page.locator('#login')).toBeHidden();
  await expect(page).toHaveURL('/');
});

test('switching KVM inputs, opening the briefcase and cycling the TV work on the canvas', async ({
  page,
}) => {
  await page.goto('/');
  const body = page.locator('body');
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true });
  await button('Room lighting').click();
  await button('Morning').click();
  await expect(body).toHaveAttribute('data-source', 'mini');
  await interact(page, 182, 164);
  await expect(body).toHaveAttribute('data-source', 'laptop');
  await interact(page, 199, 113);
  await expect(button('sky.css')).toHaveAttribute('aria-pressed', 'true');
  await button('Close').click();
  await interact(page, 128, 177);
  await button('Connect Mac mini').click();
  await expect(body).toHaveAttribute('data-source', 'mini');
  await interact(page, 147, 266);
  await expect(button('Close laptop bag')).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await interact(page, 147, 266);
  await expect(button('Open laptop bag')).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  for (const channel of ['off', 'game', 'news']) {
    await interact(page, 401, 203);
    await expect(body).toHaveAttribute('data-tv', channel);
  }
});

test('sunset to night keeps the current portrait article and focus', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install({ time: new Date(2026, 5, 1, 19, 58) });
  await page.goto('/');
  await page
    .getByRole('button', { name: 'View portrait monitor' })
    .press('Enter');
  await page.getByRole('button', { name: /Next article/ }).press('Enter');
  const second = page.getByRole('heading', { name: 'A window after dark' });
  await expect(second).toBeFocused();
  await page.clock.fastForward(3 * 60000);
  await expect(page.locator('body')).toHaveAttribute('data-time', 'night');
  await expect(second).toBeFocused();
  await page.clock.fastForward(9 * 3600000);
  await expect(page.getByRole('dialog', { name: 'Code editor' })).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Close', exact: true }),
  ).toBeFocused();
});

test('the canvas fallback supports the wall clock and monitor without WebGL', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = new Proxy(original, {
      apply(target, canvas, args) {
        return args[0] === 'webgl2'
          ? null
          : Reflect.apply(target, canvas, args);
      },
    });
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await interact(page, 252, 68);
  await expect(
    page.getByRole('heading', { name: 'A little reminder' }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await interact(page, 276, 105);
  await expect(page.getByRole('table')).toBeVisible();
  await page.keyboard.press('Escape');
  await interact(page, 432, 151);
  await expect(page.getByRole('dialog', { name: 'Wall clock' })).toBeVisible();
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await interact(page, 132, 130);
  await expect(page.getByRole('link', { name: 'Log In' })).toBeVisible();
});
