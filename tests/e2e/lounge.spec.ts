import { expect, test, type Page } from '@playwright/test';

// The tips of a first visit have their own tests in guide.spec.ts.
test.beforeEach(({ page }) =>
  page.addInitScript(() =>
    localStorage.setItem('portfolio.office.guided.v1', 'true'),
  ),
);

// The far side of the office: rotating the room, the lounge and the cooling.

// A high roll keeps Hammy where he is unless a test asks otherwise.
test.beforeEach(({ page }) =>
  page.addInitScript(() => (Math.random = () => 0.99)),
);
const object = (page: Page, name: string) =>
  page.locator('[data-object=' + name + ']');
// The clock is paused, so frames have to be let through.
async function facing(page: Page, view: number) {
  await expect(async () => {
    await page.clock.runFor(50);
    await expect(page.locator('body')).toHaveAttribute(
      'data-facing',
      String(view),
      { timeout: 100 },
    );
  }).toPass({ timeout: 10000 });
}

// Runs what is due after a wait without drawing the frames in between. Each 3D
// frame is drawn on the CPU here, so a wait with runFor can take many seconds.
async function wait(page: Page, ms: number) {
  await page.clock.runFor(50);
  await page.clock.fastForward(ms);
}

async function open(page: Page, view: '2d' | '3d', hour = 9) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript((value) => {
    localStorage.setItem('portfolio.office.view.v1', JSON.stringify(value));
  }, view);
  await page.clock.install({ time: new Date(2026, 5, 1, hour) });
  await page.clock.pauseAt(new Date(2026, 5, 1, hour, 0, 1));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const body = page.locator('body');
  if ((await body.getAttribute('data-view')) !== view)
    await page.locator('#view').click();
  test.skip(
    (await body.getAttribute('data-view')) !== view,
    'WebGL 2 is unavailable',
  );
  return errors;
}
async function at(page: Page, name: string) {
  await page.clock.runFor(50);
  return object(page, name).evaluate((el) => [
    parseFloat((el as HTMLElement).style.left),
    parseFloat((el as HTMLElement).style.top),
  ]);
}
async function tap(page: Page, x: number, y: number) {
  if (test.info().project.name === 'touch') await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

test('the 3D room turns a quarter at a time with buttons and arrow keys', async ({
  page,
}) => {
  const errors = await open(page, '3d');
  const right = page.getByRole('button', { name: 'Rotate right' });
  const left = page.getByRole('button', { name: 'Rotate left' });
  await facing(page, 0);
  for (const [view, name] of [
    [1, 'Desk and couch'],
    [2, 'Hobby cabinet and couch'],
    [3, 'TV and hobby cabinet'],
    [0, 'Desk and TV'],
  ] as const) {
    await right.press('Enter');
    await facing(page, view);
    await expect(page.locator('#toast')).toHaveText(name);
  }
  await left.press('Enter');
  await facing(page, 3);
  await page.keyboard.press('ArrowRight');
  await expect(right).toBeFocused();
  await facing(page, 0);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await facing(page, 2);
  expect(errors).toEqual([]);
});

async function turnRound(page: Page) {
  const right = page.getByRole('button', { name: 'Rotate right' });
  await right.press('Enter');
  await right.press('Enter');
  await page.clock.runFor(800);
  await facing(page, 2);
}

test('the far side of the 3D room takes taps', async ({ page }) => {
  const errors = await open(page, '3d');
  await turnRound(page);

  // The far side answers to taps where its objects are drawn.
  await tap(page, ...((await at(page, 'cabinet')) as [number, number]));
  await expect(page.locator('#collection')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#collection')).toBeHidden();

  await tap(page, ...((await at(page, 'bag')) as [number, number]));
  await expect(object(page, 'bag')).toHaveAttribute('aria-expanded', 'true');
  expect(errors).toEqual([]);
});

test('the login leads back to the desk from the far side of the 3D room', async ({
  page,
}) => {
  const errors = await open(page, '3d');
  // Turn at once. Another test covers the movement.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('body')).toHaveClass(/reduce-motion/);
  await turnRound(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.locator('body')).not.toHaveClass(/reduce-motion/);
  // Starting the computer from behind still ends at the login.
  await page.locator('#enter').press('Enter');
  await wait(page, 900);
  await expect(page.locator('#boot')).toBeVisible();
  await wait(page, 950);
  await expect(page.locator('#loginButton')).toBeVisible();
  await page.locator('.back').press('Enter');
  await wait(page, 700);
  await facing(page, 0);
  expect(errors).toEqual([]);
});

for (const view of ['3d', '2d'] as const) {
  test(`focus brings the far side of the ${view} room round, also without motion`, async ({
    page,
  }) => {
    const errors = await open(page, view);
    await object(page, 'door').focus();
    await facing(page, 2);
    await object(page, 'clock').focus();
    await facing(page, 0);
    await object(page, 'fan').focus();
    await facing(page, 0);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page.locator('body')).toHaveClass(/reduce-motion/);
    await object(page, 'cabinet').focus();
    await facing(page, 2);
    // Without motion the room is already there when the button takes focus.
    await expect(page.locator('#tooltip')).toHaveText(
      'Hobby cabinet · Look closer',
    );
    const [x, y] = await at(page, 'cabinet');
    await tap(page, x, y);
    await expect(page.locator('#collection')).toBeVisible();
    // The other view opens on the same side.
    await page.locator('#view').click();
    await facing(page, 2);
    expect(errors).toEqual([]);
  });

  test(`the aircon and fan take turns on the timer in ${view}`, async ({
    page,
  }) => {
    const errors = await open(page, view, 13);
    const body = page.locator('body');
    const running = (value: string) =>
      expect(body).toHaveAttribute('data-cooling', value);
    const pressed = (name: string, value: string) =>
      expect(object(page, name)).toHaveAttribute('aria-pressed', value);
    await running('off');
    const [x, y] = await at(page, 'aircon');
    await tap(page, x, y);
    await running('aircon');
    await pressed('aircon', 'true');
    await pressed('switcher', 'true');
    await page.clock.fastForward(19900);
    await running('aircon');
    await page.clock.fastForward(200);
    await running('fan');
    await pressed('aircon', 'false');
    await pressed('fan', 'true');
    await expect(page.locator('#toast')).toContainText('fan on');
    await page.clock.fastForward(20100);
    await running('aircon');
    await object(page, 'switcher').press('Enter');
    await running('off');
    await page.clock.fastForward(45000);
    await running('off');
    // The fan alone needs no timer.
    await object(page, 'fan').press('Enter');
    await page.clock.fastForward(45000);
    await running('fan');
    await pressed('switcher', 'false');
    expect(errors).toEqual([]);
  });

  test(`the door, couch and lamps respond in ${view}`, async ({ page }) => {
    const errors = await open(page, view);
    const door = object(page, 'door');
    await door.press('Enter');
    await expect(door).toHaveAttribute('aria-expanded', 'true');
    await expect(door).toHaveAccessibleName('Door · Close');
    await wait(page, 1500);
    await door.press('Enter');
    await expect(door).toHaveAttribute('aria-expanded', 'false');
    await wait(page, 1500);
    const [x, y] = await at(page, 'couch');
    await tap(page, x, y);
    await expect(page.locator('#toast')).toContainText('Pillows fluffed');
    // Each lamp has its own switch in the room and in the settings.
    for (const [name, setting] of [
      ['lamp', '#floorLamp'],
      ['lights', '#barLight'],
    ]) {
      await object(page, name).press('Enter');
      await expect(object(page, name)).toHaveAttribute('aria-pressed', 'false');
      await expect(page.locator(setting)).toHaveAttribute(
        'aria-pressed',
        'false',
      );
    }
    await page.locator('#time').press('Enter');
    await page.locator('#floorLamp').click();
    await expect(object(page, 'lamp')).toHaveAttribute('aria-pressed', 'true');
    await expect(object(page, 'lights')).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(errors).toEqual([]);
  });
}

test('the cabinet flips through every shelf and hands focus back', async ({
  page,
}) => {
  await open(page, '2d');
  const cabinet = object(page, 'cabinet');
  const panel = page.locator('#collection');
  await cabinet.press('Enter');
  await expect(panel).toBeVisible();
  const picture = panel.locator('canvas');
  const seen = new Set<string>();
  for (let i = 0; i < 12; i++) {
    await expect(panel).toContainText(`${i + 1} of 12`);
    seen.add(
      (await picture.getAttribute('aria-label')) +
        (await picture.evaluate((el) => (el as HTMLCanvasElement).toDataURL())),
    );
    await page.keyboard.press('ArrowRight');
  }
  expect(seen.size).toBe(12);
  await expect(panel).toContainText('1 of 12');
  await page.keyboard.press('ArrowLeft');
  await expect(panel).toContainText('12 of 12');
  await panel.getByRole('button', { name: 'Cartridges' }).click();
  await expect(panel).toContainText('Turbo Tarsier');
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(cabinet).toBeFocused();
});

test('Hammy sometimes moves to the couch and minds when it is fluffed', async ({
  page,
}) => {
  // The first roll of a middling number sends him to the couch, not the desk.
  await page.addInitScript(() => (Math.random = () => 0.6));
  await open(page, '2d', 13);
  const body = page.locator('body');
  await page.clock.fastForward(38100);
  await expect(body).toHaveAttribute('data-hammy-place', 'couch');
  await page.clock.fastForward(3000);
  await expect(body).toHaveAttribute('data-hamster', 'watch');
  await expect(object(page, 'chair')).toHaveAccessibleName(
    'Desk chair · Give it a spin',
  );
  await object(page, 'couch').press('Enter');
  await expect(body).toHaveAttribute('data-hamster', 'startled');
  await page.clock.fastForward(1500);
  await expect(body).toHaveAttribute('data-hamster', 'cross');
  // He holds a grudge for a moment before he goes back to the TV.
  await page.clock.fastForward(3500);
  await expect(body).toHaveAttribute('data-hamster', 'stare');
  await page.clock.fastForward(3200);
  await expect(body).toHaveAttribute('data-hamster', 'watch');
  await page.clock.fastForward(60000);
  await expect(body).toHaveAttribute('data-hammy-place', 'chair');
});

test('the rotate buttons stay clear of the footer on every screen', async ({
  page,
}) => {
  await open(page, '2d');
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [667, 375],
    [844, 390],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height });
    const boxes = await page.evaluate(() =>
      [...document.querySelectorAll('footer > *, header .controls')].map(
        (el) => {
          const { left, right, top, bottom } = el.getBoundingClientRect();
          return { left, right, top, bottom };
        },
      ),
    );
    for (const [i, a] of boxes.entries()) {
      expect(a.left).toBeGreaterThanOrEqual(0);
      expect(a.right).toBeLessThanOrEqual(width);
      for (const b of boxes.slice(i + 1))
        expect(
          a.right <= b.left ||
            b.right <= a.left ||
            a.bottom <= b.top ||
            b.bottom <= a.top,
          `overlap at ${width} by ${height}`,
        ).toBe(true);
    }
  }
});

test('the desk and the console overlap the right way round from both sides in 2D', async ({
  page,
}) => {
  await open(page, '2d', 13);
  await page.clock.runFor(300);
  // Mean brightness of a few pixels at a place in the drawing
  const light = (x: number, y: number) =>
    page.locator('#scene canvas').evaluate(
      (canvas: HTMLCanvasElement, [x, y]) => {
        const k = Number(canvas.dataset.enlarged);
        const { data } = canvas
          .getContext('2d')!
          .getImageData(
            Math.round(canvas.width / k / 2 + x - 206) * k,
            Math.round(canvas.height / k / 2 + y - 251) * k,
            4 * k,
            3 * k,
          );
        return (
          data.reduce((sum, v, i) => sum + (i % 4 < 3 ? v : 0), 0) /
          (36 * k * k)
        );
      },
      [x, y],
    );
  // Pale tabletops, where the dark leg or the console's side used to show
  expect(await light(279, 204)).toBeGreaterThan(120);
  await page.getByRole('button', { name: 'Rotate right' }).press('Enter');
  await facing(page, 2);
  await page.clock.runFor(1500);
  expect(await light(142, 394)).toBeGreaterThan(120);
});

test('each pixel of the art covers the same area of the screen', async ({
  page,
}) => {
  await open(page, '2d', 13);
  const canvas = page.locator('#scene canvas');
  for (const [width, height] of [
    [1280, 860],
    [1440, 900],
    [1920, 1080],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.clock.runFor(300);
    // Every row of the art is repeated a whole number of times.
    const uneven = () =>
      canvas.evaluate((canvas: HTMLCanvasElement) => {
        const k = Number(canvas.dataset.enlarged);
        const { width: w, height: h } = canvas;
        const { data } = canvas
          .getContext('2d')!
          .getImageData(Math.floor(w / k / 2) * k, 0, k, h);
        let wrong = Number(!k) + (w % k) + (h % k);
        for (let y = 0; y < h; y++)
          for (let x = 0; x < k; x++)
            for (let c = 0; c < 4; c++) {
              const first = Math.floor(y / k) * k * k * 4 + c;
              if (data[(y * k + x) * 4 + c] !== data[first]) wrong++;
            }
        return wrong;
      });
    await expect.poll(uneven, { message: `${width} by ${height}` }).toBe(0);
  }
});

test('the 3D room is drawn at the full resolution of the screen', async ({
  page,
}) => {
  await open(page, '3d', 13);
  await page.clock.runFor(300);
  const size = await page
    .locator('#scene canvas')
    .evaluate((canvas: HTMLCanvasElement) => [
      canvas.height / Math.round(canvas.clientHeight * devicePixelRatio),
      canvas.width / Math.round(canvas.clientWidth * devicePixelRatio),
    ]);
  for (const ratio of size) expect(ratio).toBeGreaterThanOrEqual(1);
});

test('the arrow keys keep turning the cabinet after a click on its picture', async ({
  page,
}) => {
  await open(page, '2d');
  await object(page, 'cabinet').press('Enter');
  const panel = page.locator('#collection');
  await panel.locator('canvas').click();
  await page.keyboard.press('ArrowRight');
  await expect(panel).toContainText('2 of 12');
  await panel.locator('p').first().click();
  await page.keyboard.press('ArrowLeft');
  await expect(panel).toContainText('1 of 12');
});

for (const view of ['3d', '2d'] as const)
  test(`a note closes as its object turns out of sight in ${view}`, async ({
    page,
  }) => {
    await open(page, view);
    const note = page.locator('#detail');
    const press = (name: string) =>
      page.getByRole('button', { name }).press('Enter');
    // The room is still turning while these run, because the clock is paused.
    for (const key of ['board', 'clock']) {
      await object(page, key).press('Enter');
      await expect(note).toBeVisible();
      await press('Rotate right');
      await expect(note).toBeHidden();
      await press('Reset view');
    }
    // The bag stands on the far side, so the first view hides it.
    const bag = object(page, 'bag');
    await bag.press('Enter');
    await expect(note).toBeVisible();
    await press('Reset view');
    await expect(note).toBeHidden();
    await expect(bag).toHaveAttribute('aria-expanded', 'false');
  });
