import { expect, test, type Page } from '@playwright/test';
import { outputMeter } from './output-meter';

// The tips of a first visit have their own tests in guide.spec.ts.
test.beforeEach(({ page }) =>
  page.addInitScript(() =>
    localStorage.setItem('portfolio.office.guided.v1', 'true'),
  ),
);

function point(page: Page, x: number, y: number) {
  const { width, height } = page.viewportSize()!;
  const scale = Math.min(
    (height - (height > 640 ? 112 : 60)) / 502,
    width / 685,
  );
  return [
    width / 2 + (x - 206) * scale,
    height / 2 + (y - 251) * scale,
  ] as const;
}
async function interact(page: Page, x: number, y: number) {
  const position = point(page, x, y);
  if (test.info().project.name === 'touch')
    await page.touchscreen.tap(...position);
  else await page.mouse.click(...position);
}

// A high roll keeps Hammy from starting work in the middle of another test.
test.beforeEach(({ page }) =>
  page.addInitScript(() => (Math.random = () => 0.99)),
);

// Keep startup and toast deadlines independent of slow software rendering.
// Once login appears, Enter would follow its focused link instead of Skip.
async function pauseOfficeClock(page: Page) {
  await page.clock.install({ time: new Date(2026, 5, 1, 9) });
  await page.clock.pauseAt(new Date(2026, 5, 1, 9, 0, 1));
}

/**
 * Move a paused clock on with 20 pictures a second. runFor draws all 60, which
 * takes too long for the 3D room without a GPU.
 */
async function pass(page: Page, time: number) {
  for (let at = 0; at < time; at += 50) await page.clock.fastForward(50);
}

for (const [device, x, y] of [
  ['monitor', 132, 130],
  ['button', 0, 0],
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
    await pauseOfficeClock(page);
    await page.goto('/');
    await expect(page.locator('#scene canvas')).toBeVisible();
    if (device === 'monitor') {
      await interact(page, x, y);
      await expect(page.locator('#toast')).toContainText(/Double-(click|tap)/);
      await expect(page.locator('#skip')).toBeHidden();
      await page.clock.fastForward(180);
      await interact(page, x, y);
      // Stop inside the short boot screen.
      await pass(page, 1100);
    } else await page.locator('#enter').click();
    const skip = page.getByRole('button', { name: 'Skip startup' });
    if (device === 'button') await skip.press('Enter');
    else
      await expect(
        page.getByRole('img', { name: 'Steaming sweet potato' }),
      ).toBeVisible();
    await page.clock.resume();
    await expect(page.getByRole('heading', { name: 'Guest' })).toBeVisible();
    // Login asks for nothing. The race behind it has a gear lever.
    await expect(page.locator('input:visible')).toHaveCount(0);
    await page.getByRole('link', { name: 'Continue as guest' }).click();
    await expect(page).toHaveURL('/desktop.html');
    await expect(skip).toHaveCount(0);
    await page.getByRole('button', { name: 'Terminal', exact: true }).click();
    await expect(
      page.getByRole('textbox', { name: 'Terminal command' }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });
}
test('return to the room and start the main monitor with the keyboard', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('#enter').click();
  await page.getByRole('button', { name: 'Back to office' }).click();
  await page.getByRole('button', { name: 'Main monitor' }).press('Enter');
  await expect(
    page.getByRole('link', { name: 'Continue as guest' }),
  ).toBeVisible();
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
  await expect(page.locator('#toast')).toHaveText(
    'Headphones · Audio unavailable',
  );
  await page.getByRole('button', { name: 'Main monitor' }).press('Enter');
  await page.getByRole('link', { name: 'Continue as guest' }).click();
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
  // Reloading keeps the visitor at login.
  await page.getByRole('button', { name: 'Back to office' }).click();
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
    page.getByRole('link', { name: 'Start computer' }),
  ).toHaveAttribute('href', './desktop.html');
  await page.getByRole('link', { name: 'Profile' }).click();
  await expect(
    page.getByRole('heading', { name: 'Essa Rebano' }),
  ).toBeVisible();
});

test('explores the office without leaving the room', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 5, 1, 9) });
  await page.clock.pauseAt(new Date(2026, 5, 1, 9, 0, 1));
  await page.goto('/');
  const use = (name: string) =>
    page.getByRole('button', { name, exact: true }).press('Enter');
  const board = page.locator('[data-object=board]');
  const close = page.getByRole('button', { name: 'Close note' });
  await use('Corkboard · Read a note');
  await expect(page.locator('#detail')).toContainText('Weekend list');
  await expect(page.locator('#tooltip')).toBeHidden();
  await expect(close).toBeFocused();
  await close.press('Enter');
  await expect(board).toBeFocused();
  await use('Corkboard · Read a note');
  await expect(page.locator('#detail canvas')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#detail')).toBeHidden();
  await expect(board).toBeFocused();
  await use('Room settings');
  await page.getByRole('button', { name: 'Morning', exact: true }).click();
  await use('Monitor lamp · On');
  await use('Room settings');
  const lamp = page.locator('#barLight');
  await expect(lamp).toHaveAttribute('aria-pressed', 'false');
  await lamp.click();
  await expect(lamp).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await use('Coffee · Take a sip');
  await expect(page.locator('#toast')).toHaveText('Coffee · A warm sip ♡');
  await use('Coffee · Take a sip');
  await use('Coffee · Take a sip');
  await expect(page.locator('#tooltip')).toHaveText('Coffee · Refill');
  await use('Coffee · Refill');
  await expect(page.locator('#tooltip')).toHaveText('Coffee · Take a sip');
  await use('Headphones · Play music · Turns sound on');
  await expect(page.locator('#toast')).toContainText('After Hours');
  await expect(page.locator('#tooltip')).toHaveText('Headphones · Pause music');
  await use('Headphones · Pause music');
  await expect(page.locator('#tooltip')).toHaveText('Headphones · Play music');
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
  await pauseOfficeClock(page);
  await page.goto('/');
  await page.locator('#enter').click();
  await page.locator('#skip').press('Enter');
  await page.clock.resume();
  await page.getByRole('link', { name: 'Continue as guest' }).click();
  await expect(page).toHaveURL('/desktop.html#office');
  await expect(page.getByRole('button', { name: 'Skip startup' })).toHaveCount(
    0,
  );
  await expect(
    page.getByRole('navigation', { name: 'Applications' }),
  ).toBeVisible();
});

test('the TV and coffee follow local time without resetting evening choices at night', async ({
  page,
}) => {
  await page.clock.install({ time: new Date(2026, 5, 1, 8) });
  await page.clock.pauseAt(new Date(2026, 5, 1, 8, 0, 1));
  await page.goto('/');
  const body = page.locator('body');
  const coffee = page.locator('[data-object=coffee]');
  const deck = page.locator('[data-object=handheld]');
  const sky = () =>
    page.locator('#sky').evaluate((el) => getComputedStyle(el).backgroundImage);
  await expect(page).toHaveTitle('The Office · Essa Rebano');
  await expect(body).toHaveAttribute('data-activity', 'work');
  await expect(coffee).toBeVisible();
  const morning = await sky();
  for (let i = 0; i < 3; i++) await interact(page, 231, 151);
  await expect(coffee).toHaveAccessibleName('Coffee · Refill');
  await page.clock.fastForward(4 * 3600000);
  await expect(body).toHaveAttribute('data-activity', 'meeting');
  const afternoon = await sky();
  await expect(coffee).toBeHidden();
  // Hammy's show is on. Only in the afternoon can the TV be switched off.
  for (const channel of ['series', 'movie', 'off', 'news']) {
    await expect(body).toHaveAttribute('data-tv', channel);
    if (channel !== 'news') await interact(page, 401, 203);
  }
  await page.clock.fastForward(5 * 3600000);
  await expect(body).toHaveAttribute('data-activity', 'evening');
  const dusk = await sky();
  await expect(body).toHaveAttribute('data-tv', 'game');
  await expect(deck).toHaveAttribute('aria-pressed', 'true');
  await interact(page, 306, 186);
  await expect(body).toHaveAttribute('data-tv', 'news');
  await interact(page, 401, 203);
  await page.clock.fastForward(4 * 3600000);
  await expect(body).toHaveAttribute('data-time', 'night');
  await expect(deck).toHaveAttribute('aria-pressed', 'false');
  await expect(body).toHaveAttribute('data-tv', 'reality');
  expect(new Set([morning, afternoon, dusk, await sky()]).size).toBe(4);
  await expect(coffee).toBeHidden();
  await page.clock.fastForward(8 * 3600000);
  await expect(coffee).toBeVisible();
  await expect(coffee).toHaveAccessibleName('Coffee · Take a sip');
  await expect(body).toHaveAttribute('data-tv', 'news');
});

test('the bag, desk inputs, monitor power and room objects work without opening login or a modal', async ({
  page,
}) => {
  // Keep the room in one lighting period and the camera at rest while
  // checking the fixed positions of the small desk controls.
  await page.clock.install({ time: new Date(2026, 5, 1, 9) });
  await page.clock.pauseAt(new Date(2026, 5, 1, 9, 0, 1));
  await page.goto('/');
  const body = page.locator('body');
  const portrait = page.locator('[data-object=portrait]');
  const bag = page.locator('[data-object=bag]');
  await interact(page, 157, 146);
  await interact(page, 157, 146);
  await expect(page.locator('#room')).not.toHaveClass(/zoom/);
  await interact(page, 77, 191);
  await expect(body).toHaveAttribute('data-source', 'laptop');
  await interact(page, 128, 177);
  await expect(body).toHaveAttribute('data-source', 'mini');
  await interact(page, 177, 162);
  await expect(body).toHaveAttribute('data-source', 'laptop');
  for (const [x, y] of [
    [176, 190],
    [213, 171],
  ] as const) {
    await interact(page, x, y);
    await expect(page.locator('#toast')).toContainText(/Double-(tap|click)/);
  }
  for (const value of ['false', 'true']) {
    await interact(page, 199, 113);
    await expect(portrait).toHaveAttribute('aria-pressed', value);
  }
  for (const value of ['true', 'false']) {
    await bag.press('Enter');
    await expect(bag).toHaveAttribute('aria-expanded', value);
  }
  for (const key of [
    'board',
    'calendar',
    'clock',
    'robot',
    'window',
    'pegboard',
    'ps4',
    'gamepad',
  ]) {
    await page.locator('[data-object=' + key + ']').press('Enter');
    await expect(page.locator('dialog,[aria-modal=true]')).toHaveCount(0);
    await expect(page.locator('#room')).not.toHaveClass(/zoom/);
  }
  await expect(body).toHaveAttribute('data-tv', 'game');
  await page.keyboard.press('Escape');
  await interact(page, 306, 186);
  await expect(page.locator('[data-object=ps4]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(body).toHaveAttribute('data-tv', 'game');
  await expect(page).toHaveURL('/');
});

test('chair and plush share the nudge, spin and four-second flight sequence', async ({
  page,
}) => {
  await page.clock.install({ time: new Date(2026, 5, 1, 10) });
  await page.clock.pauseAt(new Date(2026, 5, 1, 10, 0, 1));
  await page.addInitScript(() => {
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (when) {
      document.body.dataset.tones = String(
        Number(document.body.dataset.tones || 0) + 1,
      );
      start.call(this, when);
    };
    localStorage.setItem('portfolio.office.muted.v1', 'false');
  });
  await page.goto('/');
  await page
    .locator('.avatar')
    .evaluate((img) => (img as HTMLImageElement).decode());
  const body = page.locator('body');
  const chair = (kind: string) =>
    expect(body).toHaveAttribute('data-chair', kind);
  const hamster = (mood: string) =>
    expect(body).toHaveAttribute('data-hamster', mood);
  await hamster('asleep');
  await interact(page, 240, 192);
  await chair('nudge');
  await hamster('stir');
  await page.clock.fastForward(150);
  await interact(page, 250, 201);
  await chair('spin');
  await hamster('startled');
  await page.clock.fastForward(200);
  await interact(page, 240, 192);
  await chair('flight');
  await hamster('braced');
  await page.clock.fastForward(1600);
  // With the seat in the air the same hotspot is now above the desk.
  await page.mouse.move(...point(page, 252, 121));
  await expect(page.locator('#tooltip')).toContainText('Desk chair');
  await page.clock.fastForward(1999);
  await hamster('braced');
  await page.clock.fastForward(1);
  await hamster('dizzy');
  await page.clock.fastForward(399);
  await chair('flight');
  await page.clock.fastForward(1);
  await chair('still');
  await expect(body).toHaveAttribute('data-tones', '18');
  await page.locator('#sound').press('Enter');
  // The headrest rotates out from under the pointer before the third tap.
  for (const step of ['nudge', 'spin', 'flight']) {
    await interact(page, 240, 192);
    await chair(step);
    await page.clock.fastForward(210);
  }
  await page.clock.fastForward(4000);
  await chair('still');
  await hamster('dizzy');
  await page.clock.fastForward(3000);
  await hamster('cross');
  await page.clock.fastForward(3400);
  await hamster('groom');
  await page.clock.fastForward(2400);
  await hamster('sigh');
  await page.clock.fastForward(1800);
  await hamster('asleep');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(body).toHaveClass(/reduce-motion/);
  await interact(page, 240, 192);
  await chair('nudge');
  await expect(page.locator('#toast')).toContainText('nudge');
  await hamster('stir');
  await page.clock.fastForward(1500);
  await hamster('asleep');
  await expect(body).toHaveAttribute('data-tones', '18');
});

test('Hammy watches TV in the afternoon and runs around in the evening', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.clock.install({ time: new Date(2026, 5, 1, 16, 59) });
  await page.clock.pauseAt(new Date(2026, 5, 1, 16, 59, 1));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const body = page.locator('body');
  const chair = page.locator('[data-object=chair]');
  const hammy = page.locator('[data-object=hamster]');
  const tv = page.locator('[data-object=tv]');
  const mood = (value: string) =>
    expect(body).toHaveAttribute('data-hamster', value);
  await mood('watch');
  await expect(body).toHaveAttribute('data-hammy-place', 'chair');
  await expect(hammy).toBeVisible();
  await tv.press('Enter');
  await mood('wow');
  await page.clock.fastForward(1300);
  await mood('watch');
  await tv.press('Enter');
  await expect(body).toHaveAttribute('data-tv', 'off');
  await mood('glare');

  // At five his control follows him off the chair.
  await page.clock.fastForward(60000);
  await expect(body).toHaveAttribute('data-hammy-place', 'floor');
  await expect(hammy).toHaveAccessibleName('Hammy · Pet or drag me');
  await page.locator('[data-mode=night]').evaluate((el) => {
    (el as HTMLButtonElement).click();
  });
  await expect(body).toHaveAttribute('data-hammy-place', 'floor');
  // A click lands on him wherever he has run to, and so does the keyboard.
  await page.clock.fastForward(4100);
  await page.clock.runFor(300);
  const at = await hammy.evaluate((el) => [
    parseFloat((el as HTMLElement).style.left),
    parseFloat((el as HTMLElement).style.top),
  ]);
  if (test.info().project.name === 'touch')
    await page.touchscreen.tap(at[0], at[1]);
  else await page.mouse.click(at[0], at[1]);
  await mood('happy');
  await page.clock.fastForward(1600);
  await hammy.press('Enter');
  await mood('happy');
  await expect(page.locator('#toast')).toContainText('ear scratcher');
  await page.clock.fastForward(1920);
  await expect(body).toHaveAttribute('data-hamster', /run|sniff|groom|stretch/);
  await chair.press('Enter');
  await mood('startled');
  await page.clock.fastForward(150);
  await chair.press('Enter');
  await mood('cross');
  await page.clock.fastForward(150);
  await chair.press('Enter');
  await expect(body).toHaveAttribute('data-chair', 'flight');
  await mood('run');
  await page.clock.fastForward(2500);
  await mood('braced');
  // He stays hidden while the chair flies, even when he is found.
  await hammy.press('Enter');
  await mood('braced');
  await page.clock.fastForward(2200);
  await mood('startled');
  await page.clock.fastForward(1400);
  await mood('cross');

  // Switching to morning puts him straight back to bed.
  await page.locator('[data-mode=morning]').evaluate((el) => {
    (el as HTMLButtonElement).click();
  });
  await mood('asleep');
  await expect(body).toHaveAttribute('data-hammy-place', 'chair');
  await expect(hammy).toBeVisible();
  expect(errors).toEqual([]);
});

test('Hammy sometimes works at the desk and wakes the screens', async ({
  page,
}) => {
  // The lowest roll sends him to work as early as possible.
  await page.addInitScript(() => (Math.random = () => 0));
  await page.clock.install({ time: new Date(2026, 5, 1, 13) });
  await page.clock.pauseAt(new Date(2026, 5, 1, 13, 0, 1));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const body = page.locator('body');
  const place = (value: string) =>
    expect(body).toHaveAttribute('data-hammy-place', value);
  const mood = (value: string) =>
    expect(body).toHaveAttribute('data-hamster', value);
  await place('chair');
  await page.clock.fastForward(20000);
  await place('desk');
  await page.clock.fastForward(800);
  await mood('type');
  await page.locator('[data-object=hamster]').press('Enter');
  await mood('happy');
  await page.clock.fastForward(1920);
  await mood('type');
  // The screens stay awake for as long as he is working.
  await page.clock.fastForward(11000);
  await expect(body).toHaveAttribute('data-screens', 'awake');
  await place('desk');
  await page.clock.fastForward(8000);
  await place('chair');
  await mood('watch');
  // He is back at it a minute later, even when the screens are asleep.
  await page.clock.fastForward(45000);
  await expect(body).toHaveAttribute('data-screens', 'asleep');
  await page.clock.fastForward(16000);
  await place('desk');
  await expect(body).toHaveAttribute('data-screens', 'awake');

  // A new time of day sends him home. He still comes back for another shift.
  await page.locator('[data-mode=morning]').evaluate((el) => {
    (el as HTMLButtonElement).click();
  });
  await place('chair');
  await mood('asleep');
  await page.clock.fastForward(61000);
  await place('desk');

  // No surprises for visitors who prefer less motion.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await place('chair');
  await mood('asleep');
  await page.reload();
  await page.clock.fastForward(130000);
  await place('chair');
  await mood('watch');
});

async function useCanvasFallback(page: Page) {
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
}

test('the canvas fallback supports the wall clock and monitor without WebGL', async ({
  page,
}) => {
  await useCanvasFallback(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await interact(page, 476, 180);
  await expect(page.locator('#detail')).toContainText('A little reminder');
  await interact(page, 500, 217);
  await expect(page.locator('#detail.calendar canvas')).toBeVisible();
  await page.keyboard.press('Escape');
  await interact(page, 432, 151);
  await expect(page.locator('#detail.clock canvas')).toBeVisible();
  await interact(page, 132, 130);
  await expect(page.locator('#login')).toBeHidden();
  await interact(page, 132, 130);
  await expect(
    page.getByRole('link', { name: 'Continue as guest' }),
  ).toBeVisible();
});

test('the TV cycles through broadcasts and only includes the game with power', async ({
  page,
}) => {
  await page.clock.install({ time: new Date(2026, 5, 1, 8) });
  await page.goto('/');
  const body = page.locator('body');
  const deck = page.locator('[data-object=handheld]');
  const tv = () => interact(page, 401, 203);
  const power = () => interact(page, 306, 186);
  const channel = (value: string) =>
    expect(body).toHaveAttribute('data-tv', value);
  await channel('news');
  await expect(deck).toHaveAttribute('aria-pressed', 'false');
  for (const value of ['reality', 'series', 'movie', 'news']) {
    await tv();
    await channel(value);
  }
  await power();
  await expect(deck).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#toast')).toHaveText('Steam Deck · On');
  await channel('news');
  await page.clock.fastForward(3000);
  await expect(page.locator('#toast')).toBeEmpty();
  for (const value of ['reality', 'series', 'movie', 'game', 'news']) {
    await tv();
    await channel(value);
  }
  await power();
  await expect(deck).toHaveAttribute('aria-pressed', 'false');
  await tv();
  await channel('reality');
});

test('closing a race that is still loading keeps it closed', async ({
  page,
}) => {
  let arrive = () => {};
  const held = new Promise<void>((resolve) => (arrive = resolve));
  await page.route('**/assets/arcade-*.js', async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/');
  const race = page.getByRole('region', { name: 'Racing game' });
  const ps4 = page.locator('[data-object=ps4]');
  const asked = page.waitForRequest('**/assets/arcade-*.js');
  await ps4.press('Enter');
  await asked;
  await page.keyboard.press('Escape');
  const loaded = page.waitForResponse('**/assets/arcade-*.js');
  arrive();
  await (await loaded).finished();
  // A second try opens it once.
  await expect(race).toBeHidden();
  await ps4.press('Enter');
  await expect(race).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(race).toBeHidden();
  await expect(ps4).toBeFocused();
});

test('the race takes held keys, a second finger and one key press at a time', async ({
  page,
  context,
}, { project }) => {
  // The room in 3D would take the time that the race needs here.
  await page.addInitScript(() =>
    localStorage.setItem('portfolio.office.view.v1', '"2d"'),
  );
  await page.goto('/');
  const race = page.getByRole('region', { name: 'Racing game' });
  const phase = (name: string) =>
    expect(race).toHaveAttribute('data-phase', name);
  const wheel = race.getByRole('slider', { name: 'Steering wheel' });
  await page.locator('[data-object=ps4]').press('Enter');
  await expect(race.getByRole('button', { name: 'Start' })).toBeFocused();

  // Focus moves to Pause, which a held Enter must not press as well.
  await page.keyboard.down('Enter');
  await phase('driving');
  for (let i = 0; i < 5; i++) await page.keyboard.down('Enter');
  await phase('driving');
  await page.keyboard.up('Enter');

  // Letting go of one direction goes back to the one still held.
  await page.keyboard.down('ArrowLeft');
  await expect(wheel).toHaveAttribute('aria-valuenow', '-90');
  await page.keyboard.down('ArrowRight');
  await expect(wheel).toHaveAttribute('aria-valuetext', /right/);
  await page.keyboard.up('ArrowRight');
  await expect(wheel).toHaveAttribute('aria-valuenow', '-90');
  await page.keyboard.up('ArrowLeft');

  if (project.name !== 'touch') return;
  const cdp = await context.newCDPSession(page);
  const center = async (locator: typeof wheel) => {
    const box = (await locator.boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const hub = await center(wheel);
  const thumb = { x: hub.x, y: hub.y - 50, id: 1 };
  const finger = {
    ...(await center(race.getByRole('button', { name: 'Pause' }))),
    id: 2,
  };
  const touch = (
    type: 'touchStart' | 'touchEnd',
    touchPoints: (typeof thumb)[],
  ) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  await touch('touchStart', [thumb]);
  await touch('touchStart', [thumb, finger]);
  await touch('touchEnd', [finger]);
  await phase('paused');
  await touch('touchEnd', []);
});

test('the room holds still while Hammy drives', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('portfolio.office.view.v1', '"2d"');
    // The room clears its canvas once for each picture.
    const { clearRect } = CanvasRenderingContext2D.prototype;
    CanvasRenderingContext2D.prototype.clearRect = function (...area) {
      const scene = this.canvas.closest<HTMLElement>('#scene');
      if (scene)
        scene.dataset.pictures = String(
          Number(scene.dataset.pictures ?? 0) + 1,
        );
      return clearRect.apply(this, area);
    };
  });
  await page.goto('/');
  /** How often the whole room is drawn in two seconds */
  const pictures = () =>
    page.locator('#scene').evaluate(async (scene) => {
      const before = Number(scene.dataset.pictures);
      await new Promise((resolve) => setTimeout(resolve, 2000));
      return Number(scene.dataset.pictures) - before;
    });
  await page.locator('[data-object=ps4]').press('Enter');
  const race = page.getByRole('region', { name: 'Racing game' });
  await race.getByRole('button', { name: 'Start' }).press('Enter');
  await expect(race.locator('[data-race=score]')).not.toHaveText('0');
  // Hammy may move once. The clock and the other screens wait.
  expect(await pictures()).toBeLessThanOrEqual(2);
  // It comes back to life as soon as the race stops.
  await race.getByRole('button', { name: 'Pause' }).press('Enter');
  expect(await pictures()).toBeGreaterThan(4);
});

test('the dashboard fits small screens and leaves Room settings in reach', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() =>
    localStorage.setItem('portfolio.office.view.v1', '"2d"'),
  );
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  await page.locator('[data-object=ps4]').press('Enter');
  const race = page.getByRole('region', { name: 'Racing game' });
  const wheel = race.getByRole('slider', { name: 'Steering wheel' });
  const ticker = race.locator('[data-race=ticker]');
  const say = (text: string) =>
    ticker.evaluate((line, text) => (line.textContent = text), text);
  await say('Jump!');
  const before = await wheel.boundingBox();
  // A longer message must not move the wheel under the driver's hand.
  await say('Nico blocks center! · Shortcut tayo!');
  expect(await wheel.boundingBox()).toEqual(before);
  expect(
    await ticker.evaluate((line) => line.scrollWidth <= line.clientWidth),
  ).toBe(true);
  // The last number is the least that the road may shrink to.
  for (const [width, height, least] of [
    [320, 568, 220],
    [480, 320, 240],
    [568, 320, 290],
    [768, 1024, 650],
    [1024, 768, 440],
    [1200, 900, 540],
    [1280, 720, 435],
  ]) {
    await page.setViewportSize({ width, height });
    const size = `${width} × ${height}`;
    await expect(wheel, size).toBeInViewport({ ratio: 1 });
    await expect(race.getByRole('button', { name: 'Start' })).toBeInViewport({
      ratio: 1,
    });
    expect(
      await race.evaluate((panel) => panel.scrollHeight - panel.clientHeight),
      size,
    ).toBe(0);
    const road = (await race.locator('[data-race=screen]').boundingBox())!;
    expect(road.width, size).toBeGreaterThanOrEqual(least);
    // Phones in landscape have no room for both.
    if (height > 580) await page.locator('#time').click({ trial: true });
  }
  await race.getByRole('button', { name: 'Start' }).press('Enter');
  await page.locator('#time').click();
  await expect(race.getByRole('status')).toHaveText('Paused');
});

test('the office says so when the race cannot load', async ({ page }) => {
  await page.route('**/assets/arcade-*.js', (route) => route.abort());
  await page.goto('/');
  await page.locator('[data-object=ps4]').press('Enter');
  await expect(page.locator('#toast')).toContainText('Race unavailable');
  await expect(page.getByRole('region', { name: 'Racing game' })).toBeHidden();
});

for (const view of ['2d', '3d'])
  test(`the PS4 plays a race that ends in a crash in ${view}`, async ({
    page,
  }) => {
    // Without a GPU, drawing the race in 3D can take most of a minute.
    test.slow(view === '3d');
    await page.addInitScript((value) => {
      localStorage.setItem('portfolio.office.view.v1', JSON.stringify(value));
      // Seed 13 starts with an orange truck and then a bus, both on the right.
      Math.random = () => 13 / 2 ** 32;
    }, view);
    await pauseOfficeClock(page);
    await page.goto('/');
    const race = page.getByRole('region', { name: 'Racing game' });
    const score = async () =>
      Number(await race.locator('[data-race=score]').textContent());
    const status = race.getByRole('status');
    const button = (name: string) =>
      race.getByRole('button', { name, exact: true });
    const ps4 = page.locator('[data-object=ps4]');
    await expect(race).toBeHidden();
    await ps4.press('Enter');
    const title = race.getByRole('heading');
    await expect(title).toHaveText('Skyway HEX');
    await expect(button('Start')).toBeFocused();
    const gear = race.getByRole('slider', { name: 'Gear' });
    await expect(gear).toBeDisabled();
    await expect(race.getByText('Hammy’s Expressway')).toBeVisible();
    await expect(page.locator('dialog,[aria-modal=true]')).toHaveCount(0);
    await expect(race).toBeInViewport({ ratio: 1 });
    // Nothing moves before the visitor starts.
    await page.clock.runFor(300);
    expect(await score()).toBe(0);
    await page.keyboard.press('Enter');
    await page.clock.runFor(500);
    const early = await score();
    expect(early).toBeGreaterThan(0);
    await expect(race.locator('[data-race=destination]')).toHaveText(
      /Rice fields\s+1[45]\.\d km/,
    );
    await button('Pause').press('Enter');
    await expect(status).toHaveText('Paused');
    await expect(title).toHaveText('Paused');
    await expect(gear).toBeDisabled();
    const camera = race.locator('[data-race=camera]');
    await expect(camera).toHaveText(view === '2d' ? '3D' : '2D');
    await camera.press('Enter');
    await expect(camera).toHaveText(view.toUpperCase());
    await expect(status).toHaveText('Paused');
    await page.clock.runFor(500);
    expect(await score()).toBe(early);
    await button('Resume').press('Enter');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    await expect(gear).toHaveValue('3');
    await pass(page, 2100);
    // The other lanes are open, so the race goes on past several cars.
    const wheel = race.getByRole('slider', { name: 'Steering wheel' });
    const box = (await wheel.boundingBox())!;
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2,
      radius = box.width * 0.4;
    await page.mouse.move(x, y - radius);
    await page.mouse.down();
    await page.mouse.move(x - radius, y, { steps: 5 });
    await page.mouse.up();
    await pass(page, 50);
    await expect(wheel).toHaveAttribute('aria-valuetext', /left/);
    await expect(race).toHaveAttribute('data-signal', 'left');
    await pass(page, 500);
    await page.mouse.down();
    await page.mouse.move(x, y - radius, { steps: 5 });
    await page.mouse.up();
    await pass(page, 50);
    await expect(wheel).toHaveAttribute('aria-valuetext', 'Straight');
    for (let i = 0; i < 14 && (await score()) < 150; i++) await pass(page, 400);
    await expect(race).toHaveAttribute('data-signal', '');
    // The orange truck has passed on our right. It should now
    // appear on the right side of the mirror in either camera.
    const reflected = await race
      .locator('[data-race=screen]')
      .evaluate((canvas: HTMLCanvasElement) => {
        const pixels = canvas
          .getContext('2d')!
          .getImageData(175, 10, 60, 28).data;
        for (let i = 0; i < pixels.length; i += 4)
          if (
            pixels[i] === 255 &&
            pixels[i + 1] === 154 &&
            pixels[i + 2] === 61
          )
            return true;
        return false;
      });
    expect(reflected).toBe(true);
    await expect(button('Pause')).toBeVisible();
    expect(await score()).toBeGreaterThan(early);
    await page.keyboard.down('d');
    await pass(page, 350);
    await page.keyboard.up('d');
    await expect(wheel).toHaveAttribute('aria-valuetext', /right/);
    await expect(race).toHaveAttribute('data-signal', 'right');
    for (let i = 0; i < 10 && (await button('Pause').isVisible()); i++)
      await pass(page, 400);
    const end = await score();
    await expect(status).toHaveText(`Game over. You scored ${end}.`);
    await expect(title).toHaveText('Game Over');
    await expect(button('Play again')).toBeVisible();
    await button('Play again').press('Enter');
    await expect(gear).toHaveValue('1');
    await expect(title).toBeHidden();
    await page.clock.runFor(100);
    expect(await score()).toBeLessThan(end);
    await expect(race.locator('[data-race=best]')).toHaveText(String(end));
    await page.keyboard.press('Escape');
    await expect(race).toBeHidden();
    await expect(ps4).toBeFocused();
    await expect(page.locator('body')).toHaveAttribute('data-tv', 'game');
  });

test('desk screens sleep after 30 seconds and wake together without starting login', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install({ time: new Date(2026, 5, 1, 9) });
  await page.clock.pauseAt(new Date(2026, 5, 1, 9, 0, 1));
  await page.goto('/');
  const portrait = page.locator('[data-object=portrait]');
  const main = () => interact(page, 132, 130);
  const screens = (value: string) =>
    expect(page.locator('body')).toHaveAttribute('data-screens', value);
  await page.clock.fastForward(29999);
  await screens('awake');
  await interact(page, 147, 266);
  // The open bag's note lies over the laptop until it is dismissed.
  await page.keyboard.press('Escape');
  await page.clock.fastForward(29999);
  await screens('awake');
  await page.clock.fastForward(1);
  await screens('asleep');
  await interact(page, 77, 191);
  await screens('awake');
  await expect(page.locator('#login')).toBeHidden();
  await interact(page, 199, 113);
  await expect(portrait).toHaveAttribute('aria-pressed', 'false');
  await page.clock.fastForward(30000);
  await screens('asleep');
  await main();
  await screens('awake');
  await expect(portrait).toHaveAttribute('aria-pressed', 'false');
  await page.clock.fastForward(800);
  await main();
  await expect(page.locator('#login')).toBeHidden();
  await page.clock.fastForward(800);
  await main();
  await expect(page.locator('#login')).toBeHidden();
  await main();
  await expect(page.locator('#loginButton')).toBeVisible();
});

// Sample the actual rendered artwork. Keep the clock, hover labels and sky
// outside the probes and use Canvas 2D so readback works after compositing.
function sampleRoom(page: Page, regions: Record<string, number[]>) {
  return page
    .locator('#scene canvas')
    .evaluate((canvas: HTMLCanvasElement, rects) => {
      const ctx = canvas.getContext('2d')!;
      const k = Number(canvas.dataset.enlarged);
      return Object.fromEntries(
        Object.entries(rects).map(([name, [x, y, w, h]]) => {
          const pixels = ctx.getImageData(
            Math.round(canvas.width / k / 2 + x - 206) * k,
            Math.round(canvas.height / k / 2 + y - 251) * k,
            w * k,
            h * k,
          ).data;
          return [name, String.fromCharCode(...pixels)];
        }),
      );
    }, regions);
}

test('office animation stays inside powered screens and follows reduced motion', async ({
  page,
}) => {
  await page.clock.install({ time: new Date(2026, 5, 1, 9) });
  await page.clock.pauseAt(new Date(2026, 5, 1, 9, 0, 1));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await useCanvasFallback(page);
  await page.goto('/');
  const use = (name: string) =>
    page.locator('[data-object=' + name + ']').press('Enter');
  const pixels = () =>
    sampleRoom(page, {
      main: [106, 120, 52, 19],
      side: [184, 93, 30, 41],
      tv: [374, 195, 53, 18],
      window: [54, 118, 32, 40],
      lamp: [140, 165, 50, 22],
    });
  async function changes() {
    await page.clock.fastForward(250);
    const first = await pixels();
    await page.clock.fastForward(1420);
    const second = await pixels();
    return Object.fromEntries(
      Object.keys(first).map((key) => [key, first[key] !== second[key]]),
    );
  }
  const allOn = { main: true, side: true, tv: true, window: true, lamp: true };
  await expect(changes()).resolves.toEqual(allOn);
  for (const channel of ['reality', 'series', 'movie', 'game']) {
    await use(channel === 'game' ? 'ps4' : 'tv');
    await expect(page.locator('body')).toHaveAttribute('data-tv', channel);
    expect((await changes()).tv).toBe(true);
  }
  await use('window');
  await expect(changes()).resolves.toEqual(allOn);
  // The afternoon show can be switched off.
  for (let i = 0; i < 2; i++) await use('tv');
  await expect(changes()).resolves.toEqual({ ...allOn, tv: false });
  await use('window');
  await expect(changes()).resolves.toEqual(allOn);
  await use('window');
  await use('portrait');
  await use('lights');
  await expect(changes()).resolves.toEqual({
    ...allOn,
    side: false,
    lamp: false,
  });
  await page.clock.fastForward(30000);
  await expect(changes()).resolves.toEqual({
    ...allOn,
    main: false,
    side: false,
    lamp: false,
  });
  await use('computer');
  await use('portrait');
  await use('lights');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('body')).toHaveClass(/reduce-motion/);
  expect(Object.values(await changes())).not.toContain(true);
});

test('the chair and Hammy swivel above stationary casters and settle back at rest', async ({
  page,
}) => {
  await page.clock.install({ time: new Date(2026, 5, 1, 9) });
  await page.clock.pauseAt(new Date(2026, 5, 1, 9, 0, 1));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await useCanvasFallback(page);
  await page.goto('/');
  await page
    .locator('.avatar')
    .evaluate((image: HTMLImageElement) => image.decode());
  const chair = page.locator('[data-object=chair]');
  // Focus would outline the chair, which is not what these pixels check.
  const push = () => chair.dispatchEvent('click');
  const capture = async (ms: number) => {
    await page.clock.fastForward(ms);
    return sampleRoom(page, {
      headrest: [232, 192, 30, 14],
      hamster: [240, 226, 28, 34],
      wheels: [215, 286, 74, 30],
    });
  };
  const still = await capture(200);
  await push();
  await page.clock.fastForward(150);
  await push();
  const spinning = await capture(300);
  expect(spinning.wheels).toEqual(still.wheels);
  expect(spinning.headrest).not.toEqual(still.headrest);
  expect(spinning.hamster).not.toEqual(still.hamster);
  const settled = await capture(1250);
  expect(settled.wheels).toEqual(still.wheels);
  // Startled fur fills the same spot with a different face.
  expect(settled.hamster).not.toEqual(still.hamster);
  // Once the dizzy stars clear, the chair is back where it started.
  const asleep = await capture(9000);
  expect(asleep.headrest).toEqual(still.headrest);
  expect(asleep.wheels).toEqual(still.wheels);
  await push();
  // Without animation each mood is a single still picture.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('body')).toHaveClass(/reduce-motion/);
  const startled = await capture(100);
  expect(await capture(400)).toEqual(startled);
  expect((await capture(9000)).hamster).not.toEqual(startled.hamster);
});

async function loadDiorama(page: Page) {
  await page.clock.install({ time: new Date(2026, 5, 1, 9) });
  await page.clock.pauseAt(new Date(2026, 5, 1, 9, 0, 1));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const scene = page.locator('#scene canvas');
  await expect(scene).toBeVisible();
  test.skip(
    !(await scene.evaluate((el: HTMLCanvasElement) =>
      Boolean(el.getContext('webgl2')),
    )),
    'WebGL 2 is unavailable',
  );
}

async function swipe(page: Page, from: number[], dx: number, dy = 0) {
  const [x, y] = from;
  if (test.info().project.name === 'touch') {
    const session = await page.context().newCDPSession(page);
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', at = 0) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints:
          type === 'touchEnd' ? [] : [{ x: x + dx * at, y: y + dy * at }],
      });
    await send('touchStart');
    for (const at of [0.25, 0.5, 0.75, 1]) await send('touchMove', at);
    await page.waitForTimeout(730);
    await send('touchEnd');
    await session.detach();
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, { steps: 4 });
    await page.waitForTimeout(730);
    await page.mouse.up();
  }
  await page.waitForTimeout(730);
}
const hotspot = (page: Page, name: string) =>
  page
    .locator('[data-object=' + name + ']')
    .evaluate((el) => [parseFloat(el.style.left), parseFloat(el.style.top)]);
async function press(page: Page, x: number, y: number) {
  if (test.info().project.name === 'touch') await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

// Queue both taps at once. Waiting for a slow page between them would turn a
// double tap into two separate taps.
async function doubleTap(page: Page, x: number, y: number) {
  const session = await page.context().newCDPSession(page);
  const touch = test.info().project.name === 'touch';
  const sent = [1, 2].flatMap((clickCount) =>
    touch
      ? [
          session.send('Input.dispatchTouchEvent', {
            type: 'touchStart',
            touchPoints: [{ x, y }],
          }),
          session.send('Input.dispatchTouchEvent', {
            type: 'touchEnd',
            touchPoints: [],
          }),
        ]
      : (['mousePressed', 'mouseReleased'] as const).map((type) =>
          session.send('Input.dispatchMouseEvent', {
            type,
            x,
            y,
            button: 'left',
            clickCount,
          }),
        ),
  );
  await Promise.all(sent);
  await session.detach();
}

for (const view of ['3d', '2d'] as const) {
  test(`pet Hammy, drag him onto objects and call him back in ${view}`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    if (view === '2d') await useCanvasFallback(page);
    await pauseOfficeClock(page);
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.clock.fastForward(150);
    const body = page.locator('body');
    await expect(body).toHaveAttribute('data-view', view);
    // The room shows before Hammy has loaded. A paused clock draws him only in
    // a later frame, and until then a press would land on his empty chair.
    let [x, y] = await hotspot(page, 'hamster');
    await expect(async () => {
      await page.mouse.move(0, 0);
      await page.clock.fastForward(50);
      [x, y] = await hotspot(page, 'hamster');
      await page.mouse.move(x, y);
      await expect(page.locator('#scene canvas')).toHaveCSS('cursor', 'grab', {
        timeout: 100,
      });
    }).toPass({ timeout: 10_000 });
    await press(page, x, y);
    await expect(body).toHaveAttribute('data-hamster', 'happy');
    await expect(body).not.toHaveAttribute('data-chair', 'nudge');
    await page.clock.fastForward(530);
    const [u, v] = await hotspot(page, 'coffee');
    await swipe(page, [x, y], u - x, v - y);
    await expect(body).toHaveAttribute('data-hammy-place', 'coffee');
    await expect(body).toHaveAttribute('data-hamster', 'boss');
    await expect(page.locator('#toast')).toContainText('Drink your coffee');
    await page.clock.fastForward(400);
    await press(page, u, v);
    await expect(body).toHaveAttribute('data-hamster', 'happy');
    await expect(page.locator('#toast')).toContainText('A warm sip');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('#lookRight').press('Enter');
    if (view === '3d') await page.locator('#lookRight').press('Enter');
    await page.locator('#time').press('Enter');
    await page.locator('#callHammy').press('Enter');
    await expect(body).toHaveAttribute('data-hamster', 'stare');
    await page.clock.fastForward(100);
    const [a, b] = await hotspot(page, 'hamster');
    const [c, d] = await hotspot(page, 'cabinet');
    await swipe(page, [a, b], c - a, d - b);
    await expect(body).toHaveAttribute('data-hammy-place', 'cabinet');
    await expect(page.locator('#collection')).toBeHidden();
    await expect(page.locator('#toast')).toContainText('Pick a book');
    await page.locator('[data-object=hamster]').press('ArrowUp');
    await expect(body).not.toHaveAttribute('data-hammy-place', 'cabinet');
    await page.locator('#time').press('Enter');
    await page.locator('#feedHammy').press('Enter');
    await expect(body).toHaveAttribute('data-hamster', 'pouch');
    await page.clock.fastForward(5000);
    await expect(body).toHaveAttribute('data-hamster', 'stare');
    await page.clock.fastForward(3500);
    await expect(body).toHaveAttribute('data-hamster', 'scrub');
    await page.locator('#time').press('Enter');
    await page.locator('#sunbathe').press('Enter');
    await expect(body).toHaveAttribute('data-hamster', 'sunbathe');
    await expect(body).toHaveAttribute('data-hammy-place', 'window');
    await page.clock.fastForward(5000);
    await expect(body).toHaveAttribute('data-hamster', 'sunbathe');
    expect(errors).toEqual([]);
  });

  test(`dragging the ${view} room holds the angle until a double tap recenters it`, async ({
    page,
  }) => {
    if (view === '2d') await useCanvasFallback(page);
    await page.setViewportSize({ width: 1024, height: 1279 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    // Real time throughout. Chromium can drop a tap's click under a paused clock.
    const body = page.locator('body');
    test.skip(
      view === '3d' && (await body.getAttribute('data-view')) !== '3d',
      'WebGL 2 is unavailable',
    );
    const rest = await hotspot(page, 'clock');
    // Start on top of the chair. A drag there turns the room, not the chair.
    const [chairX, chairY] = await hotspot(page, 'chair');
    await swipe(page, [chairX, chairY + 60], -260);
    await expect(page.locator('body')).not.toHaveAttribute(
      'data-chair',
      'nudge',
    );
    const angled = await hotspot(page, 'clock');
    expect(
      Math.hypot(angled[0] - rest[0], angled[1] - rest[1]),
    ).toBeGreaterThan(8);
    await page.waitForTimeout(800);
    // A mouse still adds a slight parallax as it hovers.
    const held = await hotspot(page, 'clock');
    expect(Math.hypot(held[0] - angled[0], held[1] - angled[1])).toBeLessThan(
      12,
    );
    await press(page, held[0], held[1]);
    await expect(page.locator('#detail.clock')).toBeVisible();
    await page.keyboard.press('Escape');
    await doubleTap(page, 40, 1100);
    await expect
      .poll(async () => {
        const settled = await hotspot(page, 'clock');
        return Math.hypot(settled[0] - rest[0], settled[1] - rest[1]);
      })
      .toBeLessThan(view === '3d' ? 32 : 8);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page.locator('body')).toHaveClass(/reduce-motion/);
    const locked = await hotspot(page, 'clock');
    await swipe(page, [512, 1100], -260);
    expect(await hotspot(page, 'clock')).toEqual(locked);
    await expect(page.locator('#login')).toBeHidden();
  });
}

test('Hammy changes expression in 3D and a flight survives a switch to 2D', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const model = page.waitForResponse(/\/plush-[^/]+\.js$/);
  await loadDiorama(page);
  await model;
  const body = page.locator('body');
  // The chair itself keeps still with reduced motion, so only Hammy can
  // change these pixels.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(body).toHaveClass(/reduce-motion/);
  const push = () =>
    page
      .locator('[data-object=chair]')
      .evaluate((button: HTMLButtonElement) => button.click());
  const [x, y] = await hotspot(page, 'chair');
  const seat = async () => {
    await page.clock.fastForward(100);
    return page.screenshot({
      clip: { x: x - 45, y: y - 45, width: 90, height: 90 },
    });
  };
  const asleep = await seat();
  expect(asleep.equals(await seat())).toBe(true);
  await push();
  await expect(body).toHaveAttribute('data-hamster', 'stir');
  expect(asleep.equals(await seat())).toBe(false);
  await page.clock.fastForward(9000);
  await expect(body).toHaveAttribute('data-hamster', 'asleep');
  expect(asleep.equals(await seat())).toBe(true);

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(body).not.toHaveClass(/reduce-motion/);
  for (let i = 0; i < 3; i++) {
    await push();
    await page.clock.fastForward(150);
  }
  await page.clock.fastForward(1000);
  await page.getByRole('button', { name: 'Switch to 2D view' }).click();
  await expect(body).toHaveAttribute('data-view', '2d');
  await expect(body).toHaveAttribute('data-hamster', 'braced');
  await page.clock.fastForward(3000);
  await expect(body).toHaveAttribute('data-chair', 'still');
  await expect(body).toHaveAttribute('data-hamster', 'dizzy');
  expect(errors).toEqual([]);
});

test('the view switch swaps rooms in place and is remembered', async ({
  page,
}) => {
  await loadDiorama(page);
  const body = page.locator('body');
  await expect(body).toHaveAttribute('data-view', '3d');
  await page.locator('[data-object=lights]').press('Enter');
  await page.getByRole('button', { name: 'Switch to 2D view' }).click();
  await expect(body).toHaveAttribute('data-view', '2d');
  await expect(page.locator('#scene canvas')).toHaveCount(1);
  await expect(page.locator('[data-object=lights]')).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await page.reload();
  await expect(body).toHaveAttribute('data-view', '2d');
  await page.getByRole('button', { name: 'Switch to 3D view' }).click();
  await expect(body).toHaveAttribute('data-view', '3d');
  await page.locator('[data-object=clock]').press('Enter');
  await expect(page.locator('#detail.clock')).toBeVisible();
});

test('a lost graphics context recovers or falls back to the 2D room', async ({
  page,
}) => {
  await loadDiorama(page);
  const body = page.locator('body');
  const lose = () =>
    page.locator('#scene canvas').evaluateHandle((el: HTMLCanvasElement) => {
      const loss = el.getContext('webgl2')!.getExtension('WEBGL_lose_context')!;
      loss.loseContext();
      return loss;
    });
  const lost = await lose();
  await page.waitForFunction(
    () =>
      document
        .querySelector<HTMLCanvasElement>('#scene canvas')!
        .getContext('webgl2')!
        .isContextLost(),
    undefined,
    { polling: 50 },
  );
  await lost.evaluate(
    (loss) =>
      new Promise<void>((done) => {
        document
          .querySelector('#scene canvas')!
          .addEventListener('webglcontextrestored', () => done(), {
            once: true,
          });
        loss.restoreContext();
      }),
  );
  await page.clock.fastForward(3000);
  await expect(body).toHaveAttribute('data-view', '3d');
  await page.locator('#scene canvas').evaluate((el) => {
    el.addEventListener('webglcontextlost', () => {
      document.body.dataset.lost = 'yes';
    });
  });
  await lose();
  await expect(body).toHaveAttribute('data-lost', 'yes');
  await page.clock.fastForward(2100);
  await expect(body).toHaveAttribute('data-view', '2d');
  await page.locator('[data-object=clock]').press('Enter');
  await expect(page.locator('#detail.clock')).toBeVisible();
});

test('animations can be enabled in the room when the system reduces motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const body = page.locator('body');
  await expect(body).toHaveClass(/reduce-motion/);
  await expect(page.locator('.hint')).toContainText('Motion is off');
  await page.getByRole('button', { name: 'Room settings' }).click();
  const motion = page.getByRole('button', { name: 'Animations' });
  await expect(motion).toHaveAttribute('aria-pressed', 'false');
  await motion.click();
  await expect(motion).toHaveAttribute('aria-pressed', 'true');
  await expect(body).not.toHaveClass(/reduce-motion/);
  await page.reload();
  await expect(body).not.toHaveClass(/reduce-motion/);
});

test('a finger near a small object still selects it on a tablet', async ({
  page,
}) => {
  test.skip(test.info().project.name !== 'touch', 'Touch only');
  await page.setViewportSize({ width: 1024, height: 1279 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  // Just past the upper right of the clock, on the bare wall.
  const [x, y] = await hotspot(page, 'clock');
  const edge = await page.evaluate(
    ([x, y]) => {
      // Walk outward until a mouse-sized target no longer counts as the clock.
      const canvas =
        document.querySelector<HTMLCanvasElement>('#scene canvas')!;
      const at = (type: string, d: number, pointerType: string) =>
        canvas.dispatchEvent(
          new PointerEvent(type, {
            clientX: x,
            clientY: y - d,
            pointerType,
            isPrimary: true,
            bubbles: true,
          }),
        );
      for (let d = 20; d < 160; d++) {
        at('pointerdown', d, 'mouse');
        at('pointermove', d, 'mouse');
        if (canvas.style.cursor === 'default') return d;
      }
      return 0;
    },
    [x, y],
  );
  expect(edge).toBeGreaterThan(0);
  await page.touchscreen.tap(x, y - edge - 6);
  await expect(page.locator('#detail.clock')).toBeVisible();
});

test('the 3D television animates its program and holds the picture with reduced motion', async ({
  page,
}) => {
  await loadDiorama(page);
  const [x, y] = point(page, 361, 179),
    [right, bottom] = point(page, 440, 229);
  const tv = () =>
    page.screenshot({ clip: { x, y, width: right - x, height: bottom - y } });
  const moving = async () => {
    await page.clock.fastForward(250);
    const a = await tv();
    await page.clock.fastForward(1420);
    return !a.equals(await tv());
  };
  expect(await moving()).toBe(true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('body')).toHaveClass(/reduce-motion/);
  expect(await moving()).toBe(false);
});

const start = (page: Page) =>
  page.getByRole('button', { name: 'Start computer', exact: true });
const guest = (page: Page) =>
  page.getByRole('link', { name: 'Continue as guest' });

test('a first start reaches login in about 1.3 seconds', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await pauseOfficeClock(page);
  await page.goto('/');
  await start(page).click();
  await pass(page, 850);
  await expect(page.locator('#boot')).toBeHidden();
  await pass(page, 350);
  await expect(page.locator('#boot')).toBeVisible();
  await expect(guest(page)).toBeHidden();
  await pass(page, 200);
  await expect(guest(page)).toBeVisible();
});

test('login needs no account and shows the desktop’s city for the room time', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await pauseOfficeClock(page);
  await page.goto('/');
  for (const [mode, lit] of [
    ['auto', /morning-[^/]+\.png/],
    ['morning', /morning-[^/]+\.png/],
    ['day', /day-[^/]+\.png/],
    ['sunset', /sunset-[^/]+\.png/],
    ['night', /night-[^/]+\.png/],
  ] as const) {
    await page.getByRole('button', { name: 'Room settings' }).click();
    await page.locator(`[data-mode=${mode}]`).click();
    await start(page).click();
    await expect(guest(page)).toHaveAccessibleDescription('No account needed');
    await expect(page.getByText('No account needed')).toBeVisible();
    await expect(page.locator('#login')).toHaveCSS('background-image', lit);
    for (const control of [
      guest(page),
      page.getByRole('button', { name: 'Back to office' }),
    ])
      expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await page.keyboard.press('Escape');
    await expect(start(page)).toBeFocused();
  }
});

for (const reducedMotion of ['reduce', 'no-preference'] as const)
  test(
    'Back at login shows the office and a second Back leaves, motion ' +
      reducedMotion,
    async ({ page }) => {
      await page.emulateMedia({ reducedMotion });
      // Step through each zoom. Drawing it live takes too long without a GPU.
      await pauseOfficeClock(page);
      const zoomUntil = (arrived: () => Promise<void>) =>
        expect(async () => {
          await page.clock.fastForward(1000);
          await arrived();
        }).toPass();
      const atLogin = () => expect(guest(page)).toBeVisible({ timeout: 250 });
      const inOffice = () => expect(start(page)).toBeFocused({ timeout: 250 });
      await page.goto('/about/');
      await page.goto('/');
      const entries = () => page.evaluate(() => history.length);
      const before = await entries();
      const leave = {
        button: () =>
          page.getByRole('button', { name: 'Back to office' }).click(),
        escape: async () => {
          // A second press while leaving must not go back twice.
          await page.keyboard.press('Escape');
          await page.keyboard.press('Escape');
        },
        browser: () => page.evaluate(() => history.back()),
      };
      for (const way of ['button', 'escape', 'browser'] as const) {
        await start(page).click();
        await zoomUntil(atLogin);
        expect(await entries()).toBe(before + 1);
        await leave[way]();
        await zoomUntil(inOffice);
        await expect(page).toHaveURL('/');
        expect(await entries()).toBe(before + 1);
      }
      // Forward returns to the same login, and it survives a reload.
      await page.evaluate(() => history.forward());
      await expect(guest(page)).toBeVisible();
      await page.reload();
      await expect(guest(page)).toBeVisible();
      expect(await entries()).toBe(before + 1);
      await page.evaluate(() => history.back());
      await zoomUntil(inOffice);
      await page.goBack();
      await expect(page).toHaveURL('/about/');
    },
  );

/**
 * Startup ends by itself in about a second, so hold time still for Skip. The
 * clock can only pause ahead of the page, and a minute outlasts a slow machine.
 */
async function skipStartup(page: Page) {
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 60_000);
  await start(page).click();
  await page.locator('#skip').click();
  await page.clock.resume();
}

test('a returning visitor starts the desktop in one click', async ({
  page,
  context,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install();
  await page.goto('/about/');
  await page.goto('/');
  await skipStartup(page);
  await guest(page).click();
  await expect(page).toHaveURL('/desktop.html');
  await expect(
    page.getByRole('navigation', { name: 'Applications' }),
  ).toBeVisible();
  // The desktop replaced login, so one step back is the office.
  await page.goBack();
  await expect(page).toHaveURL('/');
  await expect(start(page)).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL('/about/');

  // A new tab has no record of an earlier desktop boot.
  const tab = await context.newPage();
  await tab.emulateMedia({ reducedMotion: 'no-preference' });
  await tab.goto('/');
  // Record screens that would flash past between two checks.
  await tab.addInitScript(() => {
    new MutationObserver(() => {
      if (document.querySelector('.desk-boot'))
        sessionStorage.setItem('saw-boot', 'yes');
    }).observe(document, { childList: true, subtree: true });
  });
  const before = await tab.evaluate(() => history.length);
  await start(tab).click();
  await expect(tab).toHaveURL('/desktop.html');
  await expect(
    tab.getByRole('navigation', { name: 'Applications' }),
  ).toBeVisible();
  expect(await tab.evaluate(() => sessionStorage.getItem('saw-boot'))).toBe(
    null,
  );
  expect(await tab.evaluate(() => history.length)).toBe(before + 1);
  await tab.goBack();
  await expect(start(tab)).toBeVisible();
  // Clearing site data restores the first trip.
  await tab.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await tab.reload();
  await skipStartup(tab);
  await expect(guest(tab)).toBeVisible();
  await expect(tab).toHaveURL('/');
  expect(errors).toEqual([]);
});

test('a page restored from the back-forward cache matches its history entry', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await start(page).click();
  await expect(guest(page)).toBeVisible();
  const restore = () =>
    window.dispatchEvent(
      new PageTransitionEvent('pageshow', { persisted: true }),
    );
  await page.evaluate(restore);
  await expect(guest(page)).toBeVisible();
  // Login left through the desktop, then the browser restored the office.
  await page.evaluate(() => history.replaceState(null, ''));
  await page.evaluate(restore);
  await expect(start(page)).toBeFocused();
  await start(page).click();
  await expect(guest(page)).toBeVisible();
});

test('blocked storage repeats the first trip without failing', async ({
  page,
}) => {
  await page.addInitScript(() => {
    for (const name of ['localStorage', 'sessionStorage'])
      Object.defineProperty(window, name, {
        get() {
          throw new Error('Blocked');
        },
      });
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (let visit = 0; visit < 2; visit++) {
    await start(page).click();
    await guest(page).click();
    await expect(
      page.getByRole('navigation', { name: 'Applications' }),
    ).toBeVisible();
    await page.goto('/');
  }
});

test('the desktop downloads once, after Start computer', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  const requested = new Set<string>();
  page.on('request', (request) =>
    requested.add(new URL(request.url()).pathname),
  );
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const files = await page
    .locator('#desktop-files')
    .evaluate((template: HTMLTemplateElement) =>
      [...template.content.querySelectorAll('link')].map(
        (link) =>
          new URL(link.getAttribute('href')!, document.baseURI).pathname,
      ),
    );
  expect(files.length).toBeGreaterThan(3);
  // The office shares its storage module with the desktop.
  const own = files.filter((file) => !requested.has(file));
  expect(own).toContainEqual(expect.stringMatching(/desktop-[^/]+\.js$/));
  expect(own).toContainEqual(expect.stringMatching(/desktop-[^/]+\.css$/));
  await page.getByRole('button', { name: 'Robot figurine' }).press('Enter');
  await page.waitForLoadState('networkidle');
  for (const file of [...own, 'morning-', 'day-', 'sunset-', 'night-'])
    expect([...requested].join(' ')).not.toContain(file);

  await start(page).click();
  await expect(guest(page)).toBeVisible();
  await expect
    .poll(() => own.filter((file) => !requested.has(file)))
    .toEqual([]);
  await page.waitForLoadState('networkidle');
  await guest(page).click();
  await expect(
    page.getByRole('navigation', { name: 'Applications' }),
  ).toBeVisible();
  const loaded = await page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .map((entry) => entry as PerformanceResourceTiming)
      .filter(({ name }) => /\.(js|css)$/.test(name))
      .map(({ name, transferSize }) => ({
        file: new URL(name).pathname,
        transferSize,
      })),
  );
  expect(loaded.map(({ file }) => file).sort()).toEqual([...files].sort());
  for (const { file, transferSize } of loaded) {
    // The preview server asks browsers to check for changes. An unchanged
    // file counts as 300 bytes of headers. GitHub Pages skips even that.
    expect(transferSize, file).toBeLessThanOrEqual(300);
  }
  expect(problems).toEqual([]);
});

// Count notes and playback claims, and keep when the last note stops.
async function listen(page: Page) {
  await page.addInitScript(() => {
    const { start, stop } = OscillatorNode.prototype;
    const heard = { notes: 0, end: 0, contexts: 0, session: { type: 'auto' } };
    OscillatorNode.prototype.start = function (when) {
      heard.notes++;
      start.call(this, when);
    };
    OscillatorNode.prototype.stop = function (when = 0) {
      heard.end = Math.max(heard.end, when - this.context.currentTime);
      stop.call(this, when);
    };
    window.AudioContext = class extends AudioContext {
      constructor() {
        super();
        heard.contexts++;
      }
    };
    Object.defineProperty(navigator, 'audioSession', { value: heard.session });
    Object.assign(window, { heard });
  });
  return () =>
    page.evaluate(() => {
      const { notes, end, contexts, session } = (
        window as unknown as {
          heard: {
            notes: number;
            end: number;
            contexts: number;
            session: { type: string };
          };
        }
      ).heard;
      return { notes, end, contexts, session: session.type };
    });
}

test('a first visit stays silent through the room, startup and login', async ({
  page,
}) => {
  const heard = await listen(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await pauseOfficeClock(page);
  await page.goto('/');
  await expect(page.locator('#sound')).toHaveAccessibleName('Unmute sound');
  for (const name of ['Monitor lamp', 'Robot figurine', 'Desk chair'])
    await page.getByRole('button', { name }).press('Enter');
  await page.locator('#enter').click();
  await pass(page, 3000);
  await expect(page.locator('#loginButton')).toBeVisible();
  expect(await heard()).toEqual({
    notes: 0,
    end: 0,
    contexts: 0,
    session: 'auto',
  });
});

test('the startup chord ends within two seconds', async ({ page }) => {
  const heard = await listen(page);
  await page.addInitScript(() =>
    localStorage.setItem('portfolio.office.muted.v1', 'false'),
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('#enter').click();
  await expect(page.locator('#loginButton')).toBeVisible();
  const { notes, end } = await heard();
  expect(notes).toBeGreaterThan(0);
  expect(end).toBeLessThanOrEqual(2);
});

test('the dashboard radio plays Office music and controls its volume', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('[data-object=ps4]').press('Enter');
  const peak = await outputMeter(page);
  const radio = page.getByRole('button', { name: 'Radio · After Hours' });
  const station = page.locator('[data-race=station]');
  await expect(radio).toHaveAttribute('aria-pressed', 'false');
  await radio.click();
  await expect(station).toHaveText('After Hours');
  await expect.poll(peak).toBeGreaterThan(0.001);
  await expect(page.locator('[data-object=music]')).toHaveAccessibleName(
    'Headphones · Pause music',
  );
  await page.getByRole('button', { name: 'Lower radio volume' }).click();
  await expect(page.locator('[data-race=volume]')).toHaveText('Vol 9');
  await page.getByRole('button', { name: 'Raise radio volume' }).click();
  await expect(page.locator('[data-race=volume]')).toHaveText('Vol 10');
  await radio.click();
  await expect(station).toHaveText('Radio off');
  await expect(page.locator('[data-object=music]')).toHaveAccessibleName(
    'Headphones · Play music',
  );
});

test('the headphones turn sound on, say so first and keep the choice', async ({
  page,
}) => {
  const heard = await listen(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const music = page.locator('[data-object=music]');
  const speaker = page.locator('#sound');
  await expect(music).toHaveAccessibleName(
    'Headphones · Play music · Turns sound on',
  );
  await music.press('Enter');
  await expect(music).toHaveAccessibleName('Headphones · Pause music');
  await expect(page.locator('#toast')).toContainText('Sound on');
  await expect(speaker).toHaveAccessibleName('Mute sound');
  expect(await heard()).toMatchObject({ contexts: 1, session: 'playback' });
  await page.reload();
  await expect(speaker).toHaveAccessibleName('Mute sound');
  await expect(music).toHaveAccessibleName('Headphones · Play music');
  // A mute the visitor chose lasts until they ask for sound again.
  await speaker.click();
  await page.reload();
  await expect(speaker).toHaveAccessibleName('Unmute sound');
  await expect(music).toHaveAccessibleName(
    'Headphones · Play music · Turns sound on',
  );
  await page.getByRole('button', { name: 'Robot figurine' }).press('Enter');
  expect(await heard()).toMatchObject({ notes: 0, session: 'auto' });
  await music.press('Enter');
  await expect(music).toHaveAccessibleName('Headphones · Pause music');
  // Muting the track releases the playback route.
  await speaker.click();
  expect((await heard()).session).toBe('auto');
  // Asking for music again brings the sound back instead of pausing silence.
  await expect(music).toHaveAccessibleName(
    'Headphones · Play music · Turns sound on',
  );
  await music.press('Enter');
  await expect(music).toHaveAccessibleName('Headphones · Pause music');
  await expect(speaker).toHaveAccessibleName('Mute sound');
});

test('a suspended audio device cannot leave music playing or block a retry', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const Original = AudioContext;
    window.AudioContext = class extends Original {
      constructor() {
        super();
        window.AudioContext = Original;
      }
      get state(): AudioContextState {
        return 'suspended';
      }
      resume() {
        return new Promise<void>(() => {});
      }
    };
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await pauseOfficeClock(page);
  await page.goto('/');
  const music = page.locator('[data-object=music]');
  await music.press('Enter');
  await page.clock.fastForward(3000);
  await expect(page.locator('#toast')).toHaveText(
    'Headphones · Audio unavailable',
  );
  await expect(music).toHaveAccessibleName('Headphones · Play music');
  await page.clock.resume();
  const peak = await outputMeter(page);
  await music.press('Enter');
  await expect(music).toHaveAccessibleName('Headphones · Pause music');
  await expect.poll(peak).toBeGreaterThan(0.001);
  await page.locator('#sound').click();
  await expect.poll(peak).toBeLessThan(0.0001);
});

/**
 * iPadOS rules that Chromium does not have: silent mode hides sound outside a
 * playback session, and an interrupted context restarts only in a tap.
 */
async function likeAnIPad(page: Page) {
  await page.addInitScript(() => {
    // A returning visitor who has turned sound on.
    localStorage.setItem('portfolio.office.muted.v1', 'false');
    Object.defineProperty(navigator, 'audioSession', {
      value: { type: 'auto' },
    });
    Object.defineProperty(navigator, 'maxTouchPoints', { value: 5 });
    const Original = AudioContext;
    window.AudioContext = class extends Original {
      interrupted = false;
      asleep = false;
      constructor() {
        super();
        Object.assign(window, {
          sleep: async () => {
            const hide = (hidden: boolean) => {
              Object.defineProperty(document, 'hidden', {
                configurable: true,
                value: hidden,
              });
              document.dispatchEvent(new Event('visibilitychange'));
            };
            hide(true);
            this.asleep = true;
            await super.suspend();
            hide(false);
          },
          interrupt: async () => {
            this.interrupted = true;
            await super.suspend();
          },
        });
      }
      get state(): AudioContextState {
        // WebKit can call a context running although it stays silent.
        if (this.asleep) return 'running';
        return this.interrupted ? 'interrupted' : super.state;
      }
      resume() {
        if (this.asleep) return Promise.resolve();
        if (this.interrupted && !navigator.userActivation.isActive)
          return new Promise<void>(() => {});
        this.interrupted = false;
        return super.resume();
      }
    };
  });
  return {
    session: () =>
      page.evaluate(
        () =>
          (navigator as unknown as { audioSession: { type: string } })
            .audioSession.type,
      ),
    sleep: () =>
      page.evaluate(() =>
        (window as unknown as { sleep(): Promise<void> }).sleep(),
      ),
    interrupt: () =>
      page.evaluate(() =>
        (window as unknown as { interrupt(): Promise<void> }).interrupt(),
      ),
  };
}

test('office effects are audible in silent mode until sound is muted', async ({
  page,
}) => {
  const { session } = await likeAnIPad(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const peak = await outputMeter(page);
  expect(await session()).toBe('auto');
  await page.locator('[data-object=door]').press('Enter');
  expect(await session()).toBe('playback');
  // The hum lasts, so it can be measured.
  await page.locator('[data-object=fan]').press('Enter');
  await expect.poll(peak).toBeGreaterThan(0.001);
  await page.locator('#sound').click();
  expect(await session()).toBe('auto');
});

test('music interrupted by leaving the page shows as paused and returns with a tap', async ({
  page,
}) => {
  const { interrupt } = await likeAnIPad(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const peak = await outputMeter(page);
  const music = page.locator('[data-object=music]');
  await music.press('Enter');
  await expect.poll(peak).toBeGreaterThan(0.001);
  await interrupt();
  await expect(music).toHaveAccessibleName('Headphones · Play music');
  // Any key or tap counts, not only one on an object that makes a sound.
  await page.keyboard.press('Shift');
  await page.keyboard.press('a');
  await expect(music).toHaveAccessibleName('Headphones · Pause music');
  await expect.poll(peak).toBeGreaterThan(0.001);
  await interrupt();
  await expect(music).toHaveAccessibleName('Headphones · Play music');
  await music.press('Enter');
  await expect(music).toHaveAccessibleName('Headphones · Pause music');
  await expect.poll(peak).toBeGreaterThan(0.001);
});

test('starting the computer ends interrupted music', async ({ page }) => {
  const { interrupt } = await likeAnIPad(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const music = page.locator('[data-object=music]');
  await music.press('Enter');
  await expect(music).toHaveAccessibleName('Headphones · Pause music');
  await interrupt();
  await expect(music).toHaveAccessibleName('Headphones · Play music');
  await page.locator('#enter').click();
  await page.getByRole('button', { name: 'Back to office' }).click();
  await page.keyboard.press('a');
  await expect(music).toHaveAccessibleName('Headphones · Play music');
});

test('sound returns after the iPad sleeps, even if the old context claims to run', async ({
  page,
}) => {
  const { sleep } = await likeAnIPad(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const peak = await outputMeter(page);
  const music = page.locator('[data-object=music]');
  const fan = page.locator('[data-object=fan]');
  await fan.press('Enter');
  await expect.poll(peak).toBeGreaterThan(0.001);
  await sleep();
  await expect.poll(peak).toBeLessThan(0.0001);
  // The fan was on all along, so any tap brings back its hum.
  await page.locator('body').press('a');
  await expect.poll(peak).toBeGreaterThan(0.001);
  await fan.press('Enter');
  await music.press('Enter');
  await expect(music).toHaveAccessibleName('Headphones · Pause music');
  for (let nights = 0; nights < 2; nights++) {
    await sleep();
    await expect(music).toHaveAccessibleName('Headphones · Play music');
    await music.press('Enter');
    await expect(music).toHaveAccessibleName('Headphones · Pause music');
    await expect.poll(peak).toBeGreaterThan(0.001);
  }
  await music.press('Enter');
  await expect(music).toHaveAccessibleName('Headphones · Play music');
});

test('the headphones play when asked, even as sound returns after sleep', async ({
  page,
}) => {
  const { sleep } = await likeAnIPad(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const peak = await outputMeter(page);
  const music = page.locator('[data-object=music]');
  await page.locator('[data-object=fan]').press('Enter');
  await music.press('Enter');
  await expect(music).toHaveAccessibleName('Headphones · Pause music');
  await page.locator('#sound').click();
  await sleep();
  await expect(music).toHaveAccessibleName(/Play music/);
  await music.press('Enter');
  await expect(music).toHaveAccessibleName('Headphones · Pause music');
  await expect(page.locator('#toast')).toContainText('After Hours');
  await expect.poll(peak).toBeGreaterThan(0.001);
});
