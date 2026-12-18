import { expect, test, type Page } from '@playwright/test';
import { outputMeter } from './output-meter';

function point(page: Page, x: number, y: number) {
  const { width, height } = page.viewportSize()!;
  const scale = Math.min(
    (height - (height > 640 ? 112 : 60)) / 418,
    width / 510,
  );
  return [
    width / 2 + (x - 250) * scale,
    height / 2 + (y - 209) * scale,
  ] as const;
}
async function interact(page: Page, x: number, y: number) {
  const position = point(page, x, y);
  if (test.info().project.name === 'touch')
    await page.touchscreen.tap(...position);
  else await page.mouse.click(...position);
}

// Keep startup and toast deadlines independent of slow software rendering.
// Once login appears, Enter would follow its focused link instead of Skip.
async function pauseOfficeClock(page: Page) {
  await page.clock.install({ time: new Date(2026, 5, 1, 9) });
  await page.clock.pauseAt(new Date(2026, 5, 1, 9, 0, 1));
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
      await page.clock.resume();
    } else await page.locator('#enter').click();
    const skip = page.getByRole('button', { name: 'Skip startup' });
    if (device === 'button') {
      await skip.press('Enter');
      await page.clock.resume();
    } else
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
test('return to the room and start the main monitor with the keyboard', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('#enter').click();
  await page.getByRole('button', { name: 'Back to office' }).click();
  await page.getByRole('button', { name: 'Start monitor' }).press('Enter');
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
  await expect(page.locator('#toast')).toHaveText('Audio unavailable');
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
  await page.clock.install({ time: new Date(2026, 5, 1, 9) });
  await page.clock.pauseAt(new Date(2026, 5, 1, 9, 0, 1));
  await page.goto('/');
  const use = (name: string) =>
    page.getByRole('button', { name, exact: true }).press('Enter');
  await use('Explore corkboard');
  await expect(page.locator('#detail')).toContainText('Weekend list');
  await expect(page.locator('#tooltip')).toBeHidden();
  await use('Explore corkboard');
  await expect(page.locator('#detail canvas')).toBeVisible();
  await expect(page.locator('[data-object=board]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#detail')).toBeHidden();
  await use('Room lighting');
  await page.getByRole('button', { name: 'Morning', exact: true }).click();
  await use('Toggle lights');
  await use('Room lighting');
  const lamp = page.getByRole('button', { name: 'Desk lamp' });
  await expect(lamp).toHaveAttribute('aria-pressed', 'false');
  await lamp.click();
  await expect(lamp).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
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
  await pauseOfficeClock(page);
  await page.goto('/');
  await page.locator('#enter').click();
  await page.locator('#skip').press('Enter');
  await page.clock.resume();
  await page.getByRole('link', { name: 'Log In' }).click();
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
  await expect(coffee).toHaveAccessibleName('Refill coffee');
  await page.clock.fastForward(4 * 3600000);
  await expect(body).toHaveAttribute('data-activity', 'meeting');
  const afternoon = await sky();
  await expect(coffee).toBeHidden();
  await expect(body).toHaveAttribute('data-tv', 'off');
  await interact(page, 401, 203);
  await expect(body).toHaveAttribute('data-tv', 'news');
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
  await expect(coffee).toHaveAccessibleName('Sip coffee');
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
  await interact(page, 182, 164);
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
    await interact(page, 147, 266);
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
  });
  await page.goto('/');
  await page
    .locator('.avatar')
    .evaluate((img) => (img as HTMLImageElement).decode());
  const body = page.locator('body');
  const chair = (kind: string) =>
    expect(body).toHaveAttribute('data-chair', kind);
  await interact(page, 256, 236);
  await chair('nudge');
  await page.clock.fastForward(150);
  await interact(page, 250, 201);
  await chair('spin');
  await page.clock.fastForward(200);
  await interact(page, 256, 236);
  await chair('flight');
  await page.clock.fastForward(1600);
  // With the seat in the air the same hotspot is now above the desk.
  await page.mouse.move(...point(page, 252, 121));
  await expect(page.locator('#tooltip')).toContainText('Spin chair');
  await page.clock.fastForward(2399);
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
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(body).toHaveClass(/reduce-motion/);
  await interact(page, 256, 236);
  await chair('nudge');
  await expect(page.locator('#toast')).toContainText('nudge');
  await expect(body).toHaveAttribute('data-tones', '18');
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
  await interact(page, 252, 68);
  await expect(page.locator('#detail')).toContainText('A little reminder');
  await interact(page, 276, 105);
  await expect(page.locator('#detail.calendar canvas')).toBeVisible();
  await interact(page, 432, 151);
  await expect(page.locator('#detail.clock canvas')).toBeVisible();
  await interact(page, 132, 130);
  await expect(page.locator('#login')).toBeHidden();
  await interact(page, 132, 130);
  await expect(page.getByRole('link', { name: 'Log In' })).toBeVisible();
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
  await expect(page.locator('#tvNotice')).toHaveText('Game console is on');
  await channel('news');
  await page.clock.fastForward(3000);
  await expect(page.locator('#tvNotice')).toBeHidden();
  for (const value of ['reality', 'series', 'movie', 'game', 'news']) {
    await tv();
    await channel(value);
  }
  await power();
  await expect(deck).toHaveAttribute('aria-pressed', 'false');
  await tv();
  await channel('reality');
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
      return Object.fromEntries(
        Object.entries(rects).map(([name, [x, y, w, h]]) => {
          const pixels = ctx.getImageData(
            Math.round(canvas.width / 2 + x - 250),
            Math.round(canvas.height / 2 + y - 209),
            w,
            h,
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
      lamp: [239, 113, 25, 29],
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

test('the chair swivels above stationary casters and settles back on its starting pixels', async ({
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
  const capture = async (ms: number) => {
    await page.clock.fastForward(ms);
    return sampleRoom(page, {
      seat: [215, 209, 74, 64],
      wheels: [215, 286, 74, 30],
    });
  };
  const still = await capture(200);
  await chair.press('Enter');
  await page.clock.fastForward(150);
  await chair.press('Enter');
  const spinning = await capture(300);
  expect(spinning.wheels).toEqual(still.wheels);
  expect(spinning.seat).not.toEqual(still.seat);
  expect(await capture(900)).toEqual(still);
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

test('dragging the 3D room moves the clock, its hit target and its close-up together', async ({
  page,
}) => {
  await loadDiorama(page);
  const [x, y] = point(page, 250, 360);
  const endX = x + page.viewportSize()!.width * 0.3;
  const swing = async () => {
    if (test.info().project.name === 'touch') {
      const session = await page.context().newCDPSession(page);
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x, y }],
      });
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: endX, y }],
      });
      await page.clock.fastForward(730);
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
      await session.detach();
    } else {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.clock.fastForward(29600);
      await page.mouse.move(endX, y);
      await page.clock.fastForward(730);
      await page.mouse.up();
      await expect(page.locator('body')).toHaveAttribute(
        'data-screens',
        'awake',
      );
    }
  };
  await swing();
  // Before the camera settles, the dial is above and to the left of
  // its resting position. A press there should open the live close-up.
  await interact(page, 405, 115);
  const detail = page.locator('#detail.clock');
  await expect(detail).toBeVisible();
  const centerY = async () => {
    const box = (await detail.boundingBox())!;
    return box.y + box.height / 2;
  };
  const angled = await centerY();
  await page.clock.fastForward(730);
  expect(await centerY()).toBeGreaterThan(angled + 20);
  await page.keyboard.press('Escape');
  await interact(page, 432, 151);
  await expect(detail).toBeVisible();
  await page.keyboard.press('Escape');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('body')).toHaveClass(/reduce-motion/);
  await swing();
  await interact(page, 405, 115);
  await expect(detail).toBeHidden();
  await expect(page.locator('#login')).toBeHidden();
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

test('muting the office keeps the headphones silent until explicit unmute', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await pauseOfficeClock(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Mute sound', exact: true }).click();
  const music = page.locator('[data-object=music]');
  await music.press('Enter');
  await expect(music).toHaveAccessibleName('Play music');
  await expect(page.locator('#sound')).toHaveAccessibleName('Unmute sound');
  await expect(page.locator('#toast')).toContainText('Unmute');
  await page.locator('#sound').click();
  await music.press('Enter');
  await expect(music).toHaveAccessibleName('Pause music');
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
  await expect(page.locator('#toast')).toHaveText('Audio unavailable');
  await expect(music).toHaveAccessibleName('Play music');
  await page.clock.resume();
  const peak = await outputMeter(page);
  await music.press('Enter');
  await expect(music).toHaveAccessibleName('Pause music');
  await expect.poll(peak).toBeGreaterThan(0.001);
  await page.locator('#sound').click();
  await expect.poll(peak).toBeLessThan(0.0001);
});
