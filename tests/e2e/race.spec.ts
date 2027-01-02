import { expect, test, type Page } from '@playwright/test';
import { outputMeter } from './output-meter';

// The full browser can bring the office back as it was, once Playwright no
// longer turns that off. The small headless build that other tests use can't.
test.use({
  channel: 'chromium',
  launchOptions: {
    executablePath: process.env.CHROMIUM_PATH || undefined,
    ignoreDefaultArgs: ['--disable-back-forward-cache'],
  },
});
test.beforeEach(({ page }) =>
  page.addInitScript(() => {
    localStorage.setItem('portfolio.office.guided.v1', 'true');
    localStorage.setItem('portfolio.office.marked.v1', 'true');
  }),
);

const remember = (page: Page, key: string, value: unknown) =>
  page.addInitScript(
    ([key, value]) => localStorage.setItem('portfolio.office.' + key, value),
    [key, JSON.stringify(value)],
  );
const object = (page: Page, key: string) =>
  page.locator(`[data-object=${key}]`);
const race = (page: Page) => page.getByRole('main', { name: 'Racing game' });
const button = (page: Page, name: string | RegExp) =>
  race(page).getByRole('button', { name, exact: true });
const phase = (page: Page, name: string) =>
  expect(race(page)).toHaveAttribute('data-phase', name);
const back = (page: Page) =>
  race(page).getByRole('link', { name: 'Back to the office' });
async function pauseClock(page: Page, hour = 9) {
  await page.clock.install({ time: new Date(2026, 5, 1, hour) });
  await page.clock.pauseAt(new Date(2026, 5, 1, hour, 0, 1));
}
/** Move a paused clock on with 20 pictures a second. */
async function pass(page: Page, time: number) {
  for (let at = 0; at < time; at += 50) await page.clock.fastForward(50);
}

for (const key of ['ps4', 'tv'])
  test(`one tap turns the console on and two on the ${key} go through the TV`, async ({
    page,
  }, { project }) => {
    await remember(page, 'view.v1', '2d');
    await page.addInitScript(() => (Math.random = () => 0.99));
    await pauseClock(page, 21);
    await page.goto('/');
    // A lighting preview, which differs from the clock.
    await object(page, 'window').press('Enter');
    const time = (await page.locator('body').getAttribute('data-time'))!;
    expect(time).not.toBe('night');
    await expect(page.locator('#scene canvas')).toBeVisible();
    const tap = async (name: string) => {
      const box = (await object(page, name).boundingBox())!;
      const at = [box.x + box.width / 2, box.y + box.height / 2] as const;
      if (project.name === 'touch') await page.touchscreen.tap(...at);
      else await page.mouse.click(...at);
    };
    const room = page.locator('#room');
    const ps4 = object(page, 'ps4');
    await expect(ps4).toHaveAccessibleName('PS4 · Turn on');
    await tap('ps4');
    await expect(ps4).toHaveAttribute('aria-pressed', 'true');
    await expect(ps4).toHaveAccessibleName('PS4 · Play Skyway HEX');
    await expect(object(page, 'tv')).toHaveAccessibleName(
      'TV · Play Skyway HEX',
    );
    await expect(page.locator('#toast')).toHaveText(
      /PS4 · On · Double-(click|tap) to play/,
    );
    // Two slow taps are not a double-tap.
    await page.clock.fastForward(700);
    await tap(key);
    await expect(page.locator('#toast')).toHaveText(/Double-(click|tap)/);
    await page.clock.fastForward(700);
    await expect(room).not.toHaveClass(/zoom/);
    await tap(key);
    await page.clock.fastForward(150);
    await tap(key);
    await expect(room).toHaveClass(/zoom/);
    await pass(page, 1000);
    await expect(page).toHaveURL('/race.html');
    await expect(button(page, 'Start')).toBeFocused();
    // The light outside comes along, and stays after a reload.
    const road = () =>
      page
        .locator('[data-race=screen]')
        .evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
    // Once the car on the title stands still
    await pass(page, 3000);
    const lit = await road();
    await page.reload();
    await pass(page, 3000);
    expect(await road()).toBe(lit);
    // The way back zooms out of the TV. A tap asked for no focus or label.
    await back(page).click();
    await expect(page).toHaveURL('/');
    await expect(room).toHaveClass(/zoom/);
    await pass(page, 800);
    await expect(room).not.toHaveClass(/zoom/);
    await expect(page.locator('[data-object]:focus')).toHaveCount(0);
    await expect(page.locator('body')).toHaveAttribute('data-time', time);
    // Without the office, the race follows the clock.
    await page.goto('/race.html');
    await expect(button(page, 'Start')).toBeFocused();
    await pass(page, 3000);
    expect(await road()).not.toBe(lit);
  });

for (const view of ['2d', '3d'])
  test(`the office waits as it was behind the race in ${view}`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await remember(page, 'view.v1', view);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const ps4 = object(page, 'ps4');
    await object(page, 'door').press('Enter');
    // Keys need no double press, but the console still comes first.
    await ps4.press('Enter');
    await expect(page.locator('#toast')).toContainText('Select again to play');
    await ps4.press('Enter');
    await expect(page).toHaveURL('/race.html');
    await button(page, 'Start').press('Enter');
    await phase(page, 'driving');
    // Escape does one thing at a time.
    await page.keyboard.press('Escape');
    await phase(page, 'paused');
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL('/');
    await expect(ps4).toBeFocused();
    await expect(ps4).toHaveAttribute('aria-pressed', 'true');
    await expect(object(page, 'door')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#room')).not.toHaveClass(/zoom/);
    // It works again, in both directions.
    await ps4.press('Enter');
    await expect(page).toHaveURL('/race.html');
    await back(page).click();
    await expect(ps4).toBeFocused();
    expect(errors).toEqual([]);
  });

for (const view of ['2d', '3d'])
  test(`the zoom ends at the TV in ${view}`, async ({ page }) => {
    await remember(page, 'view.v1', view);
    await pauseClock(page);
    await page.goto('/');
    await expect(page.locator('#scene canvas')).toBeVisible();
    // The road, sky and most of the city on the TV are blue and violet. The
    // room is brown.
    const cool = async () => {
      const picture = (await page.screenshot()).toString('base64');
      return page.evaluate(async (data) => {
        const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
        const image = await createImageBitmap(new Blob([bytes]));
        const { width, height } = image;
        const canvas = new OffscreenCanvas(width, height);
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(image, 0, 0);
        const area = [width * 0.4, height * 0.3, width * 0.3, height * 0.3];
        const [x, y, w, h] = area.map(Math.round);
        const { data: pixels } = ctx.getImageData(x, y, w, h);
        let count = 0;
        for (let i = 0; i < pixels.length; i += 4)
          if (pixels[i + 2] >= pixels[i]) count++;
        return count / (w * h);
      }, picture);
    };
    const ps4 = object(page, 'ps4');
    await ps4.press('Enter');
    await expect(page.locator('body')).toHaveAttribute('data-tv', 'game');
    await page.waitForLoadState('networkidle');
    expect(await cool()).toBeLessThan(0.3);
    await ps4.press('Enter');
    await pass(page, 750);
    expect(await cool()).toBeGreaterThan(0.6);
  });

test('a held key takes one step', async ({ page }) => {
  await remember(page, 'view.v1', '2d');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const ps4 = object(page, 'ps4');
  await ps4.focus();
  for (let i = 0; i < 4; i++) await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(ps4).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL('/');
  await ps4.press('Enter');
  await expect(page).toHaveURL('/race.html');
  await button(page, 'Start').press('Enter');
  await phase(page, 'driving');
  for (let i = 0; i < 4; i++) await page.keyboard.down('Escape');
  await page.keyboard.up('Escape');
  await phase(page, 'paused');
  await expect(page).toHaveURL('/race.html');
});

test('a slow race brings the room back, and opens when it arrives', async ({
  page,
}) => {
  await remember(page, 'view.v1', '2d');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.route('**/race.html', async (route) => {
    await new Promise((arrive) => setTimeout(arrive, 5500));
    await route.continue();
  });
  // Playwright can't look at a page that is about to be replaced, so the
  // page keeps notes.
  await page.evaluate(() => {
    const room = document.querySelector('#room')!;
    new MutationObserver(() => {
      const toast = document.querySelector('#toast')!.textContent;
      const at = room.classList.contains('zoom') ? 'TV' : 'room';
      sessionStorage.setItem('seen', `${at}: ${toast}`);
    }).observe(room, { subtree: true, childList: true, attributes: true });
  });
  const ps4 = object(page, 'ps4');
  const room = page.locator('#room');
  await ps4.press('Enter');
  await ps4.press('Enter');
  await expect(page).toHaveURL('/race.html', { timeout: 15_000 });
  expect(await page.evaluate(() => sessionStorage.getItem('seen'))).toBe(
    'room: PS4 · Still loading',
  );
  await back(page).click();
  await expect(page).toHaveURL('/');
  await expect(room).not.toHaveClass(/zoom/);
  await expect(ps4).toHaveAttribute('aria-pressed', 'true');
});

test('reduced motion holds the dashboard still', async ({ page }) => {
  await remember(page, 'motion.v1', false);
  await page.goto('/race.html');
  for (const part of ['#race', '#race .blinker.left'])
    await expect(page.locator(part)).toHaveCSS('animation-name', 'none');
  await expect(page.locator('.ignition .key')).toHaveCSS(
    'transition-property',
    'none',
  );
});

test('Escape on the way into the TV returns to the room', async ({ page }) => {
  await remember(page, 'view.v1', '2d');
  await pauseClock(page);
  await page.goto('/');
  const ps4 = object(page, 'ps4');
  await ps4.press('Enter');
  await ps4.press('Enter');
  await pass(page, 300);
  await expect(page.locator('#room')).toHaveClass(/zoom/);
  await page.keyboard.press('Escape');
  await pass(page, 800);
  await expect(page.locator('#room')).not.toHaveClass(/zoom/);
  await expect(ps4).toBeFocused();
  await pass(page, 1000);
  await expect(page).toHaveURL('/');
  // Nothing of the trip is left for a later visit by a link.
  expect(
    await page.evaluate(() => sessionStorage.getItem('portfolio.race.v1')),
  ).toBeNull();
});

test('the pegboard changes the channel and turns the console off', async ({
  page,
}) => {
  await remember(page, 'view.v1', '2d');
  await page.goto('/');
  const ps4 = object(page, 'ps4');
  await object(page, 'gamepad').press('Enter');
  await expect(page.locator('#toast')).toContainText('PS4 · On');
  await expect(page.locator('body')).toHaveAttribute('data-tv', 'game');
  await object(page, 'pegboard').press('Enter');
  await expect(ps4).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('body')).not.toHaveAttribute('data-tv', 'game');
  await expect(object(page, 'tv')).toHaveAccessibleName('TV · Change channel');
});

test('a link to the race opens it alone, and its way out leads to the office', async ({
  page,
}) => {
  await page.goto('/race.html');
  await expect(button(page, 'Start')).toBeFocused();
  await back(page).click();
  await expect(page).toHaveURL('/');
  await expect(object(page, 'ps4')).toHaveAttribute('aria-pressed', 'false');
});

test('the race works while the browser blocks storage', async ({ page }) => {
  await page.addInitScript(() => {
    for (const name of ['localStorage', 'sessionStorage'])
      Object.defineProperty(window, name, {
        get() {
          throw new Error('Blocked');
        },
      });
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/race.html');
  await button(page, 'Start').press('Enter');
  await phase(page, 'driving');
  await page.keyboard.press('Escape');
  await phase(page, 'paused');
  await back(page).click();
  await expect(page).toHaveURL('/');
});

test('the race takes held keys, a second finger and one key press at a time', async ({
  page,
  context,
}, { project }) => {
  await page.goto('/race.html');
  const wheel = page.getByRole('slider', { name: 'Steering wheel' });
  await expect(button(page, 'Start')).toBeFocused();

  // Focus moves to Pause, which a held Enter must not press as well.
  await page.keyboard.down('Enter');
  await phase(page, 'driving');
  for (let i = 0; i < 5; i++) await page.keyboard.down('Enter');
  await phase(page, 'driving');
  await page.keyboard.up('Enter');

  // Letting go of one direction goes back to the one still held.
  await page.keyboard.down('ArrowLeft');
  await expect(wheel).toHaveAttribute('aria-valuenow', '-90');
  await page.keyboard.down('ArrowRight');
  await expect(wheel).toHaveAttribute('aria-valuetext', /right/);
  await page.keyboard.up('ArrowRight');
  await expect(wheel).toHaveAttribute('aria-valuenow', '-90');
  await page.keyboard.up('ArrowLeft');
  // A key that is let go lets the wheel return to the center.
  await expect(wheel).toHaveAttribute('aria-valuetext', 'Straight');

  const gear = page.getByRole('slider', { name: 'Gear' });
  await page.keyboard.press('4');
  await expect(gear).toHaveValue('4');
  // One press of a button is one gear, with a pointer or the keyboard.
  const faster = button(page, 'Faster, shift up');
  await faster.click();
  await expect(gear).toHaveValue('5');
  await faster.press('Enter');
  await expect(gear).toHaveValue('6');
  await expect(faster).toHaveAttribute('aria-disabled', 'true');
  await button(page, 'Slower, shift down').click();
  await expect(gear).toHaveValue('5');
  // A number on the strip is that gear.
  const strip = (await gear.boundingBox())!;
  await page.mouse.click(
    strip.x + (strip.width * 1.5) / 6,
    strip.y + strip.height / 2,
  );
  await expect(gear).toHaveValue('2');

  // Holding a side of the road steers too.
  const road = (await page.locator('[data-race=screen]').boundingBox())!;
  await page.mouse.move(road.x + road.width * 0.8, road.y + road.height * 0.6);
  await page.mouse.down();
  await expect(wheel).toHaveAttribute('aria-valuenow', '90');
  await page.mouse.up();
  await expect(wheel).toHaveAttribute('aria-valuetext', 'Straight');
  // So do the two arrows, and a finger can slide from one to the other.
  const pad = (await button(page, 'Steer left').boundingBox())!;
  await page.mouse.move(pad.x + pad.width / 2, pad.y + pad.height / 2);
  await page.mouse.down();
  await expect(wheel).toHaveAttribute('aria-valuenow', '-90');
  await page.mouse.move(pad.x + pad.width * 1.5, pad.y + pad.height / 2);
  await expect(wheel).toHaveAttribute('aria-valuenow', '90');
  await page.mouse.up();
  await expect(wheel).toHaveAttribute('aria-valuetext', 'Straight');

  if (project.name !== 'touch') return;
  const cdp = await context.newCDPSession(page);
  const center = async (locator: typeof wheel) => {
    const box = (await locator.boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const touch = (
    type: 'touchStart' | 'touchEnd',
    touchPoints: { x: number; y: number; id: number }[],
  ) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  // One thumb steers while the other shifts, one gear for each tap.
  const left = { ...(await center(button(page, 'Steer left'))), id: 1 };
  const up = { ...(await center(button(page, 'Faster, shift up'))), id: 2 };
  await touch('touchStart', [left]);
  for (const value of ['3', '4']) {
    await touch('touchStart', [left, up]);
    await touch('touchEnd', [up]);
    await expect(gear).toHaveValue(value);
  }
  await expect(wheel).toHaveAttribute('aria-valuenow', '-90');
  await touch('touchEnd', []);
  await expect(wheel).toHaveAttribute('aria-valuetext', 'Straight');
  const hub = await center(wheel);
  const thumb = { x: hub.x, y: hub.y - 50, id: 1 };
  const finger = { ...(await center(button(page, 'Pause'))), id: 2 };
  await touch('touchStart', [thumb]);
  await touch('touchStart', [thumb, finger]);
  await touch('touchEnd', [finger]);
  await phase(page, 'paused');
  await touch('touchEnd', []);
});

test('the dashboard fits every screen and gives the road the rest', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/race.html');
  const wheel = page.getByRole('slider', { name: 'Steering wheel' });
  const ticker = page.locator('[data-race=ticker]');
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
    [320, 568, 300],
    [393, 760, 375],
    [480, 320, 260],
    [568, 320, 310],
    [844, 390, 410],
    [768, 1024, 750],
    [1024, 768, 630],
    [1200, 900, 770],
    [1280, 720, 850],
    [1920, 1080, 1480],
  ]) {
    await page.setViewportSize({ width, height });
    const size = `${width} × ${height}`;
    for (const part of [
      wheel,
      button(page, 'Start'),
      back(page),
      page.getByRole('button', { name: 'Raise radio volume' }),
    ])
      await expect(part, size).toBeInViewport({ ratio: 1 });
    expect(
      await race(page).evaluate((panel) => [
        panel.scrollHeight - panel.clientHeight,
        panel.scrollWidth - panel.clientWidth,
      ]),
      size,
    ).toEqual([0, 0]);
    const road = (await page.locator('[data-race=screen]').boundingBox())!;
    expect(road.width, size).toBeGreaterThanOrEqual(least);
    // Large targets, with a thumb for steering and one for shifting.
    const boxes = [];
    for (const [name, wide, high] of [
      ['Start', 80, 80],
      ['Steer left', width === 480 ? 44 : 53, 56],
      ['Steer right', width === 480 ? 44 : 53, 56],
      ['Faster, shift up', 56, 56],
      ['Slower, shift down', 56, 56],
    ] as const) {
      await expect(button(page, name), size).toBeInViewport({ ratio: 1 });
      const box = (await button(page, name).boundingBox())!;
      expect(box.width, name + ' ' + size).toBeGreaterThanOrEqual(wide);
      expect(box.height, name + ' ' + size).toBeGreaterThanOrEqual(high);
      boxes.push(box);
    }
    const [, , right, faster] = boxes;
    expect(right.x + right.width, size).toBeLessThanOrEqual(faster.x);
    if (width > height) {
      expect(right.x + right.width, size).toBeLessThanOrEqual(road.x);
      expect(faster.x, size).toBeGreaterThanOrEqual(road.x + road.width);
    }
  }
});

test('the picture takes the height that a tall screen leaves', async ({
  page,
}) => {
  const rows = () =>
    page
      .locator('[data-race=screen]')
      .evaluate((canvas: HTMLCanvasElement) => canvas.height);
  for (const [width, height, least, most] of [
    [390, 844, 270, 304],
    [1280, 720, 200, 260],
    [320, 568, 192, 196],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto('/race.html');
    await expect.poll(rows, `${width} × ${height}`).toBeGreaterThan(least - 1);
    expect(await rows()).toBeLessThanOrEqual(most);
    // Pixels stay square.
    const road = (await page.locator('[data-race=screen]').boundingBox())!;
    expect(road.width / road.height).toBeCloseTo(348 / (await rows()), 1);
  }
  // Turning a phone fits it again, in the middle of a race too.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(rows).toBeGreaterThan(260);
  await button(page, 'Start').press('Enter');
  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(rows).toBeLessThan(210);
  await phase(page, 'driving');
});

test('nitro fires with Space and the button, one charge at a time', async ({
  page,
}) => {
  await page.addInitScript(() => (Math.random = () => 13 / 2 ** 32));
  await pauseClock(page);
  await page.goto('/race.html');
  await button(page, 'Start').press('Enter');
  const nitro = button(page, 'Nitro');
  await expect(nitro).toBeFocused();
  await pass(page, 1000);
  await expect(nitro).toHaveAttribute('data-charges', '1');
  // A held key fires once, and letting go does not fire again.
  for (let i = 0; i < 3; i++) await page.keyboard.down(' ');
  await expect(nitro).toHaveAttribute('data-charges', '0');
  await expect(nitro).toHaveAttribute('aria-disabled', 'true');
  await page.keyboard.up(' ');
  await pass(page, 100);
  await expect(nitro).toHaveAttribute('data-burning', '');
  await phase(page, 'driving');
  await pass(page, 2200);
  await expect(nitro).not.toHaveAttribute('data-burning');

  // After a tap on the camera, Space is still nitro. With Tab it is not.
  const camera = button(page, /Switch race to/);
  await camera.click();
  await expect(nitro).toBeFocused();
  const label = await camera.textContent();
  await page.keyboard.press(' ');
  await expect(camera).toHaveText(label!);
  await camera.focus();
  await page.keyboard.press(' ');
  await expect(camera).not.toHaveText(label!);

  // The button fires as soon as it goes down.
  await page.keyboard.press('Escape');
  await page.reload();
  await button(page, 'Start').press('Enter');
  await pass(page, 1000);
  const spot = (await nitro.boundingBox())!;
  expect(Math.min(spot.width, spot.height)).toBeGreaterThanOrEqual(80);
  await page.mouse.move(spot.x + 40, spot.y + 40);
  await page.mouse.down();
  await expect(nitro).toHaveAttribute('data-charges', '0');
  await page.mouse.up();
});

test('a second finger on nitro burns one charge', async ({ page }, {
  project,
}) => {
  test.skip(project.name !== 'touch', 'Needs two fingers');
  // This race brings a bolt after four seconds of driving straight.
  await page.addInitScript(() => (Math.random = () => 2 / 2 ** 32));
  await pauseClock(page);
  await page.goto('/race.html');
  await button(page, 'Start').press('Enter');
  const nitro = button(page, 'Nitro');
  for (let i = 0; i < 20; i++) {
    if ((await nitro.getAttribute('data-charges')) === '2') break;
    await pass(page, 500);
  }
  await expect(nitro).toHaveAttribute('data-charges', '2');
  const middle = async (locator: typeof nitro, id: number) => {
    const { x, y, width, height } = (await locator.boundingBox())!;
    return { x: x + width / 2, y: y + height / 2, id };
  };
  const wheel = page.getByRole('slider', { name: 'Steering wheel' });
  const one = await middle(wheel, 1);
  const two = await middle(nitro, 2);
  const session = await page.context().newCDPSession(page);
  const touch = (
    type: 'touchStart' | 'touchEnd',
    touchPoints: (typeof one)[],
  ) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
  await touch('touchStart', [one]);
  await touch('touchStart', [one, two]);
  await expect(nitro).toHaveAttribute('data-charges', '1');
  await touch('touchEnd', [one]);
  await touch('touchEnd', []);
  await pass(page, 100);
  await expect(nitro).toHaveAttribute('data-charges', '1');
});

test('whoever still fires nitro at the end sees the result', async ({
  page,
}) => {
  // This race ends within ten seconds of driving straight.
  await page.addInitScript(() => (Math.random = () => 21 / 2 ** 32));
  await pauseClock(page);
  await page.goto('/race.html');
  await button(page, 'Start').press('Enter');
  await pass(page, 1000);
  await page.keyboard.down(' ');
  for (let i = 0; i < 40 && (await button(page, 'Pause').isVisible()); i++)
    await pass(page, 400);
  const again = button(page, 'Play again');
  for (let i = 0; i < 20 && !(await again.isVisible()); i++)
    await pass(page, 50);
  await expect(again).toBeFocused();
  // The same press goes on, and then a new one comes too soon.
  await page.keyboard.down(' ');
  await page.keyboard.up(' ');
  await phase(page, 'over');
  await page.keyboard.press(' ');
  await phase(page, 'over');
  await pass(page, 700);
  await page.keyboard.press(' ');
  await phase(page, 'driving');
});

/** What the page sees of a controller that the test holds. */
interface Controller {
  pad: { connected: boolean; axes: number[]; buttons: { pressed: boolean }[] };
}
test('a controller steers, shifts, fires nitro and pauses', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const pad = {
      connected: true,
      mapping: 'standard',
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false })),
    };
    Object.assign(window, { pad });
    navigator.getGamepads = () => [null, pad as unknown as Gamepad, null, null];
  });
  await pauseClock(page);
  await page.goto('/race.html');
  const wheel = page.getByRole('slider', { name: 'Steering wheel' });
  const gear = page.getByRole('slider', { name: 'Gear' });
  const stick = async (x: number) => {
    await page.evaluate(
      (x) => ((window as unknown as Controller).pad.axes[0] = x),
      x,
    );
    await pass(page, 200);
  };
  const press = async (i: number) => {
    for (const on of [true, false]) {
      await page.evaluate(
        ([i, on]) =>
          ((window as unknown as Controller).pad.buttons[i as number].pressed =
            on as boolean),
        [i, on],
      );
      // Held for several pictures, it still counts once.
      await pass(page, 100);
    }
  };
  await pass(page, 100);
  await press(0);
  await phase(page, 'driving');
  await pass(page, 1000);
  await expect(page.locator('[data-race=ticker]')).toContainText(
    /Stick Steer|nitro|[!]/i,
  );
  await press(5);
  await press(5);
  await expect(gear).toHaveValue('3');
  await press(4);
  await expect(gear).toHaveValue('2');
  // Halfway means halfway, and a worn stick near the center means straight.
  await stick(-0.57);
  await expect(wheel).toHaveAttribute('aria-valuenow', '-45');
  await stick(1);
  await expect(wheel).toHaveAttribute('aria-valuenow', '90');
  await stick(0.1);
  await expect(wheel).toHaveAttribute('aria-valuetext', 'Straight');
  const nitro = button(page, 'Nitro');
  await expect(nitro).toHaveAttribute('data-charges', '1');
  await press(0);
  await expect(nitro).toHaveAttribute('data-charges', '0');
  // The trigger holds the handbrake for as long as it is down.
  const drift = button(page, 'Drift');
  for (const on of [true, false]) {
    await page.evaluate(
      (on) => ((window as unknown as Controller).pad.buttons[7].pressed = on),
      on,
    );
    await pass(page, 100);
    await expect(drift).toHaveAttribute('aria-pressed', String(on));
  }
  await press(9);
  await phase(page, 'paused');
  // Meant for another window
  await page.evaluate(() => (document.hasFocus = () => false));
  await press(9);
  await phase(page, 'paused');
  await page.evaluate(() => (document.hasFocus = () => true));
  await press(9);
  await phase(page, 'driving');
  // Pulling the plug lets go of the wheel.
  await stick(1);
  await page.evaluate(
    () => ((window as unknown as Controller).pad.connected = false),
  );
  await pass(page, 300);
  await expect(wheel).toHaveAttribute('aria-valuetext', 'Straight');
});

test('the handbrake holds with a key, a finger and a screen reader', async ({
  page,
}) => {
  await pauseClock(page);
  await page.goto('/race.html');
  // Found by its name only while it can be used
  const drift = page.locator('[data-race=drift]');
  await page.keyboard.press('Enter');
  await phase(page, 'driving');
  await pass(page, 1000);
  await expect(button(page, 'Drift')).toBeVisible();
  const pressed = (on: boolean) =>
    expect(drift).toHaveAttribute('aria-pressed', String(on));
  await pressed(false);
  for (const key of ['x', 'c', 'k']) {
    await page.keyboard.down(key);
    await pressed(true);
    await page.keyboard.up(key);
    await pressed(false);
  }
  const box = (await drift.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await pressed(true);
  // Space still means nitro, and does not leave the handbrake on.
  const nitro = button(page, 'Nitro');
  await expect(nitro).toHaveAttribute('data-charges', '1');
  await page.keyboard.press('Space');
  await pass(page, 50);
  await expect(nitro).toHaveAttribute('data-charges', '0');
  await pressed(true);
  await page.mouse.up();
  await pressed(false);
  // Assistive technology can only click, so there it stays until the next one.
  await drift.evaluate((button: HTMLButtonElement) => button.click());
  await pressed(true);
  await drift.evaluate((button: HTMLButtonElement) => button.click());
  await pressed(false);
  // A pause lets go.
  await page.keyboard.down('x');
  await pressed(true);
  await page.keyboard.press('Escape');
  await phase(page, 'paused');
  await pressed(false);
});

test('the car shows its face on the title, and turns to the road', async ({
  page,
}) => {
  await pauseClock(page);
  const road = () =>
    page
      .locator('[data-race=screen]')
      .evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  await page.goto('/race.html');
  await pass(page, 3500);
  const posed = await road();
  await pass(page, 500);
  expect(await road()).toBe(posed);
  // New paint shows the car from every side, once.
  await button(page, /^Paint/).click();
  await pass(page, 400);
  expect(await road()).not.toBe(posed);
  await pass(page, 1500);
  expect(await road()).toBe(posed);
  // With less motion it only stands there.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await button(page, /^Paint/).click();
  const still = await road();
  await pass(page, 400);
  expect(await road()).toBe(still);
});

test('the title never covers Hammy', async ({ page }) => {
  for (const [width, height] of [
    [320, 480],
    [320, 568],
    [360, 640],
    [390, 664],
    [412, 839],
    [480, 320],
    [540, 720],
    [667, 375],
    [844, 390],
    [863, 360],
    [956, 440],
    [1100, 470],
    [768, 1024],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto('/race.html');
    await expect(page.locator('[data-race=prompt]')).toBeVisible();
    const gap = await page.evaluate(() => {
      const box = (name: string) =>
        document.querySelector(`[data-race=${name}]`)!.getBoundingClientRect();
      const road = box('screen');
      // His ears end this far above the lower edge of the picture.
      const ears = road.bottom - (89 / 348) * road.width;
      return ears - box('prompt').bottom;
    });
    expect(gap, `${width} × ${height}`).toBeGreaterThanOrEqual(0);
  }
});

test('goals bring new paint for the car, and the choice stays', async ({
  page,
}) => {
  await page.goto('/race.html');
  const name = page.locator('[data-race=coat]');
  const paint = button(page, /^Paint/);
  await expect(name).toHaveText('Cherry');
  // With only one, it says what the next one takes.
  await paint.click();
  await expect(name).toHaveText('Mango: 3 goals');
  await expect(paint).toHaveAccessibleName('Paint: Cherry');
  // The smallest phones have room for it only now.
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(name).toBeVisible();
  await page.setViewportSize(size);
  await page.evaluate(() =>
    localStorage.setItem(
      'portfolio.office.race.v1',
      JSON.stringify({ rules: 3, score: 10, goals: 0b1111111 }),
    ),
  );
  await page.reload();
  for (const next of ['Mango', 'Calamansi', 'Lagoon: 12 goals', 'Mango']) {
    await paint.click();
    await expect(name).toHaveText(next);
  }
  await page.reload();
  await expect(name).toHaveText('Mango');
  // Without the goals it goes back to the first.
  await page.evaluate(() =>
    localStorage.removeItem('portfolio.office.race.v1'),
  );
  await page.reload();
  await expect(name).toHaveText('Cherry');
});

test('nothing on the dashboard moves when the race starts or pauses', async ({
  page,
}) => {
  await pauseClock(page);
  await page.goto('/race.html');
  const places = () =>
    page.evaluate(() =>
      [
        ...document.querySelectorAll(
          '.ignition, .drive > *, .dial, [data-race=camera], [data-race=screen]',
        ),
      ].map((part) => {
        const { x, y, width, height } = part.getBoundingClientRect();
        return [x, y, width, height].map(Math.round).join();
      }),
    );
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height });
    await page.reload();
    const before = await places();
    await button(page, 'Start').press('Enter');
    await page.clock.runFor(300);
    expect(await places()).toEqual(before);
    await page.clock.runFor(1500);
    expect(await places()).toEqual(before);
    await page.keyboard.press('Escape');
    await phase(page, 'paused');
    expect(await places()).toEqual(before);
  }
});

test('the key turns the engine over before the first race, and only then', async ({
  page,
}) => {
  await pauseClock(page);
  await page.goto('/race.html');
  const score = page.locator('[data-race=score]');
  const key = page.locator('.ignition .key');
  await expect(page.getByText('to start')).toBeVisible();
  await button(page, 'Start').press('Enter');
  await expect(button(page, 'Ignition on')).toBeDisabled();
  await expect(key).toHaveCSS('animation-name', 'ignite');
  await page.clock.runFor(600);
  await expect(score).toHaveText('0');
  await page.clock.runFor(700);
  await expect(key).toHaveCSS('animation-name', 'none');
  await expect(score).not.toHaveText('0');
  // Back from a pause the engine still runs.
  await page.keyboard.press('Escape');
  await button(page, 'Resume').press('Enter');
  await expect(key).toHaveCSS('animation-name', 'none');
  // Pausing while it cranks is fine too.
  await page.reload();
  await button(page, 'Start').press('Enter');
  await page.clock.runFor(200);
  await page.keyboard.press('Escape');
  await phase(page, 'paused');
  await button(page, 'Resume').press('Enter');
  await page.clock.runFor(500);
  await expect(score).not.toHaveText('0');
});

test('a first race gets tips, and a later one only the controls', async ({
  page,
}) => {
  // The same race each time, with a quiet start.
  await page.addInitScript(() => (Math.random = () => 13 / 2 ** 32));
  await pauseClock(page);
  await page.goto('/race.html');
  const ticker = page.locator('[data-race=ticker]');
  const heard = async () => {
    const lines = new Set<string>();
    await button(page, 'Start').press('Enter');
    for (let i = 0; i < 12; i++) {
      await pass(page, 400);
      lines.add((await ticker.textContent())!);
    }
    return [...lines];
  };
  expect(await heard()).toContain('Fire nitro for points ×1.5');
  await page.keyboard.press('Escape');
  await phase(page, 'paused');
  await page.reload();
  expect(await heard()).not.toContain('Fire nitro for points ×1.5');
});

test('the best score stays on this device, for the same rules', async ({
  page,
}) => {
  await page.goto('/');
  await page.evaluate(() =>
    localStorage.setItem(
      'portfolio.office.race.v1',
      JSON.stringify({ rules: 0, score: 9000 }),
    ),
  );
  await page.goto('/race.html');
  const best = page.locator('[data-race=best]');
  await expect(best).toHaveText('0');
  await button(page, 'Start').press('Enter');
  const points = page.locator('[data-race=score]');
  await expect(points).not.toHaveText('0');
  await page.keyboard.press('Escape');
  await phase(page, 'paused');
  const score = (await points.textContent())!;
  await page.reload();
  await expect(button(page, 'Start')).toBeFocused();
  await expect(best).toHaveText(score);
});

test('a better score from another tab stays', async ({ page }) => {
  await page.goto('/race.html');
  await button(page, 'Start').press('Enter');
  await expect(page.locator('[data-race=score]')).not.toHaveText('0');
  await page.keyboard.press('Escape');
  await phase(page, 'paused');
  const key = 'portfolio.office.race.v1';
  await page.evaluate((key) => {
    const best = JSON.parse(localStorage.getItem(key)!);
    localStorage.setItem(key, JSON.stringify({ ...best, score: 9000 }));
  }, key);
  const before = await page.locator('[data-race=score]').textContent();
  await button(page, 'Resume').press('Enter');
  await expect(page.locator('[data-race=score]')).not.toHaveText(before!);
  await page.keyboard.press('Escape');
  await phase(page, 'paused');
  expect(
    await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), key),
  ).toMatchObject({ score: 9000 });
});

test('a screen reader hears what lies ahead, also during a fight', async ({
  page,
}) => {
  // In this race Toto attacks just as the sign for a bend comes up.
  await page.addInitScript(() => (Math.random = () => 84 / 2 ** 32));
  await pauseClock(page);
  await page.goto('/race.html');
  await button(page, 'Start').press('Enter');
  const status = race(page).getByRole('status');
  await status.evaluate((element) => {
    const heard = ((window as unknown as { heard: string[] }).heard = []);
    new MutationObserver(() =>
      (heard as string[]).push(element.textContent),
    ).observe(element, { childList: true, characterData: true, subtree: true });
  });
  await pass(page, 24000);
  const heard = await page.evaluate(
    () => (window as unknown as { heard: string[] }).heard,
  );
  expect(heard.join('\n')).toContain('Toto blocks right!');
  expect(heard.join('\n')).toContain('Sharp bend! Gear 3 or drift');
});

test('a new best is news once, and goals outlast new rules', async ({
  page,
}) => {
  await page.addInitScript(() => (Math.random = () => 13 / 2 ** 32));
  const key = 'portfolio.office.race.v1';
  const keep = (record: object) =>
    page.evaluate(
      ([key, value]) => localStorage.setItem(key, value),
      [key, JSON.stringify(record)],
    );
  const goal = page.locator('[data-race=goal]');
  const best = page.locator('[data-race=best]');
  await pauseClock(page);
  await page.goto('/race.html');
  await expect(goal).toContainText('Next goals · 0 of 31 done');
  await expect(goal).toContainText('Collect 10 coins');
  // A score from other rules does not count, and the goals do.
  await keep({ rules: 1, score: 9000, goals: 3 });
  await page.reload();
  await expect(best).toHaveText('0');
  await expect(goal).toContainText('Next goals · 2 of 31 done');
  for (const name of [
    '2 close passes in a row',
    'Make a perfect drift',
    'Jump over a car',
  ])
    await expect(goal.getByText(name)).toBeVisible();

  await keep({ rules: 3, score: 60, goals: 2 ** 31 - 1 });
  await page.reload();
  await expect(goal).toHaveText('All 31 goals reached');
  await button(page, 'Start').press('Enter');
  await page.keyboard.press('6');
  const cheer = page.locator('[data-race=cheer]');
  let cheers = 0;
  let last = '';
  for (let i = 0; i < 90; i++) {
    await pass(page, 400);
    const line = (await cheer.textContent())!;
    if (line === 'New best score!' && line !== last) cheers++;
    last = line;
    // The score to beat does not run away.
    if (await button(page, 'Pause').isVisible())
      await expect(best).toHaveText('60');
  }
  expect(cheers).toBe(1);
  await expect(page.locator('[data-race=title]')).toHaveText('New best!');
  const score = await page.locator('[data-race=score]').textContent();
  await expect(best).toHaveText(score!);
  await expect(race(page).getByRole('status')).toHaveText(
    `New best score! You scored ${score}. All 31 goals reached.`,
  );
  expect(
    await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), key),
  ).toEqual({ rules: 3, score: Number(score), goals: 2 ** 31 - 1 });
});

for (const view of ['overhead', 'chase'])
  test(`a race ends in a crash, seen from the ${view} camera`, async ({
    page,
  }) => {
    await remember(page, 'view.v1', view === 'overhead' ? '2d' : '3d');
    // Seed 13 starts with an orange truck on the right, and keeps the left
    // lane open for a while.
    await page.addInitScript(() => (Math.random = () => 13 / 2 ** 32));
    await pauseClock(page);
    await page.goto('/race.html');
    const score = async () =>
      Number(await page.locator('[data-race=score]').textContent());
    const status = race(page).getByRole('status');
    const title = page.locator('[data-race=title]');
    await expect(title).toHaveText('Skyway HEX');
    await expect(button(page, 'Start')).toBeFocused();
    const gear = page.getByRole('slider', { name: 'Gear' });
    await expect(gear).toBeDisabled();
    await expect(race(page).getByText('Hammy’s Expressway')).toBeVisible();
    // Nothing moves before the visitor starts.
    await page.clock.runFor(300);
    expect(await score()).toBe(0);
    await page.keyboard.press('Enter');
    // The key takes 0.8 seconds.
    await page.clock.runFor(1200);
    const early = await score();
    expect(early).toBeGreaterThan(0);
    await expect(page.locator('[data-race=destination]')).toHaveText(
      /Rice fields\s+1[45]\.\d km/,
    );
    await button(page, 'Pause').press('Enter');
    await expect(status).toHaveText('Paused');
    await expect(title).toHaveText('Paused');
    await expect(gear).toBeDisabled();
    const camera = page.locator('[data-race=camera]');
    await expect(camera).toHaveText(view === 'overhead' ? '3D' : '2D');
    await camera.press('Enter');
    await expect(camera).toHaveText(view === 'overhead' ? '2D' : '3D');
    await expect(status).toHaveText('Paused');
    await page.clock.runFor(500);
    expect(await score()).toBe(early);
    await button(page, 'Resume').press('Enter');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    await expect(gear).toHaveValue('3');
    await pass(page, 2100);
    // The other lanes are open, so the race goes on past several cars.
    const wheel = page.getByRole('slider', { name: 'Steering wheel' });
    const box = (await wheel.boundingBox())!;
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2,
      radius = box.width * 0.4;
    await page.mouse.move(x, y - radius);
    await page.mouse.down();
    await page.mouse.move(x - radius, y, { steps: 5 });
    await pass(page, 50);
    await expect(wheel).toHaveAttribute('aria-valuetext', /left/);
    await expect(race(page)).toHaveAttribute('data-signal', 'left');
    await pass(page, 600);
    await expect(wheel).toHaveAttribute('aria-valuetext', /left/);
    // Nobody holds the wheel now, so it returns to the center.
    await page.mouse.up();
    await pass(page, 300);
    await expect(wheel).toHaveAttribute('aria-valuetext', 'Straight');
    await expect(race(page)).toHaveAttribute('data-signal', '');
    // The orange truck passes on our right. It should then
    // appear on the right side of the mirror in either camera.
    const mirrored = () =>
      page
        .locator('[data-race=screen]')
        .evaluate((canvas: HTMLCanvasElement) => {
          const pixels = canvas
            .getContext('2d')!
            .getImageData(175, 10, 60, 28).data;
          for (let i = 0; i < pixels.length; i += 4)
            // In the shade or in the sun
            if (
              pixels[i] > 190 &&
              pixels[i + 1] > 100 &&
              pixels[i + 1] < 190 &&
              pixels[i + 2] < 100
            )
              return true;
          return false;
        });
    expect(await mirrored()).toBe(false);
    for (let i = 0; i < 20 && !(await mirrored()); i++) await pass(page, 200);
    expect(await mirrored()).toBe(true);
    await expect(button(page, 'Pause')).toBeVisible();
    expect(await score()).toBeGreaterThan(early);
    await page.keyboard.down('d');
    await pass(page, 350);
    await expect(wheel).toHaveAttribute('aria-valuetext', /right/);
    await expect(race(page)).toHaveAttribute('data-signal', 'right');
    await page.keyboard.up('d');
    await pass(page, 250);
    await expect(wheel).toHaveAttribute('aria-valuetext', 'Straight');
    for (let i = 0; i < 40 && (await button(page, 'Pause').isVisible()); i++)
      await pass(page, 400);
    // The crash stays in view for a moment, and nothing can be pressed yet.
    await phase(page, 'crash');
    await expect(title).toBeHidden();
    await expect(button(page, 'Ignition on')).toBeDisabled();
    await page.keyboard.press('Escape');
    await pass(page, 1000);
    const end = await score();
    await expect(status).toHaveText(
      new RegExp(
        `^Game over. You scored ${end}. Next goals · \\d+ of 31 done\\. `,
      ),
    );
    await expect(page.locator('[data-race=recap]')).toHaveText(/, level \d+/);
    await expect(title).toHaveText('Game Over');
    await button(page, 'Play again').press('Enter');
    // Another try gets going faster.
    await expect(gear).toHaveValue('2');
    await expect(title).toBeHidden();
    await page.clock.runFor(100);
    expect(await score()).toBeLessThan(end);
    await expect(page.locator('[data-race=best]')).toHaveText(String(end));
  });

test('music from the office carries on in the car, and its settings come back', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await remember(page, 'view.v1', '2d');
  await page.goto('/');
  const music = object(page, 'music');
  await music.press('Enter');
  await expect(music).toHaveAccessibleName('Headphones · Pause music');
  await object(page, 'ps4').press('Enter');
  await object(page, 'ps4').press('Enter');
  await expect(page).toHaveURL('/race.html');
  const peak = await outputMeter(page);
  const radio = page.getByRole('button', { name: 'Radio · After Hours' });
  const station = page.locator('[data-race=station]');
  const volume = page.locator('[data-race=volume]');
  // A browser starts sound only for a tap or a key.
  await expect(station).toHaveText('Radio off');
  await button(page, 'Start').press('Enter');
  await expect(station).toHaveText('After Hours');
  await expect(radio).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(peak).toBeGreaterThan(0.001);
  await page.getByRole('button', { name: 'Lower radio volume' }).click();
  await expect(volume).toHaveText('Vol 9');
  await radio.click();
  await expect(station).toHaveText('Radio off');
  await button(page, 'Pause').click();
  await button(page, 'Mute sound').click();
  await expect(button(page, 'Unmute sound')).toBeVisible();
  await back(page).click();
  await expect(music).toHaveAccessibleName(
    'Headphones · Play music · Turns sound on',
  );
  await expect(page.locator('#sound')).toHaveAccessibleName('Unmute sound');
  // Forward brings the race back, with what changed in the office.
  await page.locator('#sound').click();
  // A page that was kept does not load again.
  await page.goForward({ waitUntil: 'commit' });
  await expect(page.locator('[data-race=sound]')).toHaveAccessibleName(
    'Mute sound',
  );
  await expect(station).toHaveText('Radio off');
  await button(page, 'Mute sound').click();
  await page.goto('/race.html');
  await expect(volume).toHaveText('Vol 9');
  await radio.click();
  await expect(station).toHaveText('After Hours');
  await expect(page.locator('[data-race=sound]')).toHaveAccessibleName(
    'Mute sound',
  );
});

test('a muted visitor hears no music, and no trouble either', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await remember(page, 'view.v1', '2d');
  await page.goto('/');
  await object(page, 'music').press('Enter');
  await object(page, 'ps4').press('Enter');
  await object(page, 'ps4').press('Enter');
  await expect(page).toHaveURL('/race.html');
  await button(page, 'Mute sound').click();
  await button(page, 'Start').press('Enter');
  await phase(page, 'driving');
  await expect(page.locator('[data-race=station]')).toHaveText('Radio off');
});
