import { expect, test, type Page } from '@playwright/test';

// The tips of a first visit have their own tests in guide.spec.ts.
test.beforeEach(({ page }) =>
  page.addInitScript(() =>
    localStorage.setItem('portfolio.office.guided.v1', 'true'),
  ),
);

const views = ['3d', '2d'] as const;
const sizes = [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
];
const phone = sizes[0];
const morning = new Date(2026, 5, 1, 9);
type Box = { x: number; y: number; width: number; height: number };

const object = (page: Page, key: string) =>
  page.locator(`[data-object=${key}]`);
const message = (page: Page) => page.locator('#toast');
const note = (page: Page) => page.locator('#detail');

async function open(
  page: Page,
  view: string,
  motion: 'reduce' | 'no-preference' = 'reduce',
) {
  await page.addInitScript(
    (value) =>
      localStorage.setItem('portfolio.office.view.v1', JSON.stringify(value)),
    view,
  );
  await page.emulateMedia({ reducedMotion: motion });
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-view', /./);
  test.skip(
    (await page.locator('body').getAttribute('data-view')) !== view,
    'WebGL 2 is unavailable',
  );
}
const spot = async (page: Page, key: string) => {
  const { x, y, width, height } = (await object(page, key).boundingBox())!;
  return [x + width / 2, y + height / 2] as const;
};
const overlap = (a: Box, b: Box) =>
  a.x < b.x + b.width &&
  b.x < a.x + a.width &&
  a.y < b.y + b.height &&
  b.y < a.y + a.height;
const controls = async (page: Page) =>
  Promise.all(
    ['.controls', '#look', '#enter'].map(
      async (name) => (await page.locator(name).boundingBox())!,
    ),
  );

// The page's policy blocks added style elements, but not style sheets.
const restyle = (page: Page, css: string) =>
  page.evaluate((rules) => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(rules);
    document.adoptedStyleSheets = [sheet];
  }, css);

for (const view of views)
  for (const motion of ['reduce', 'no-preference'] as const)
    test(`a first phone visit marks at least three objects in ${view}, motion ${motion}`, async ({
      page,
    }) => {
      await page.setViewportSize(phone);
      await open(page, view, motion);
      const markers = page.locator('#markers');
      await expect(markers).toHaveAttribute('aria-hidden', 'true');
      const stars = markers.locator('span');
      expect(await stars.count()).toBeGreaterThanOrEqual(3);
      if (motion === 'reduce')
        for (const star of await stars.all())
          await expect(star).toHaveCSS('animation-name', 'none');
      // The glint is brief. A still star stays until the first touch.
      else
        await expect
          .poll(() =>
            page.evaluate(
              () =>
                document
                  .getAnimations()
                  .filter(
                    (a) =>
                      (a as CSSAnimation).animationName === 'glint' &&
                      a.playState !== 'finished',
                  ).length,
            ),
          )
          .toBe(0);
      const taken = await controls(page);
      for (const star of await stars.all()) {
        await expect(star).toBeVisible();
        await expect(star).toBeInViewport({ ratio: 1 });
        const box = (await star.boundingBox())!;
        for (const other of taken) expect(overlap(box, other)).toBe(false);
      }
      await page.mouse.click(200, 120);
      await expect(markers).toHaveCount(0);
      await page.reload();
      await expect(object(page, 'tv')).toBeVisible();
      await expect(markers).toHaveCount(0);
    });

test('blocked storage still shows the markers and the room', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('Blocked');
      },
    }),
  );
  // The TV starts on another channel later in the day.
  await page.clock.setFixedTime(morning);
  await page.goto('/');
  await expect(page.locator('#markers span')).toHaveCount(4);
  await object(page, 'tv').press('Enter');
  await expect(message(page)).toHaveText('TV · Reality Show');
  await expect(page.locator('#markers')).toHaveCount(0);
  expect(errors).toEqual([]);
});

for (const view of views) {
  test(`hover and focus outline an object in ${view}, once per object`, async ({
    page,
  }) => {
    // Count finished pictures of the room, whichever context draws them.
    await page.addInitScript(() => {
      const count = { frames: 0 };
      Object.assign(window, { count });
      const clear = CanvasRenderingContext2D.prototype.clearRect;
      CanvasRenderingContext2D.prototype.clearRect = function (...box) {
        if (this.canvas.isConnected) count.frames++;
        clear.apply(this, box);
      };
      const wipe = WebGL2RenderingContext.prototype.clear;
      WebGL2RenderingContext.prototype.clear = function (mask) {
        if (!this.getParameter(this.FRAMEBUFFER_BINDING)) count.frames++;
        wipe.call(this, mask);
      };
    });
    await page.setViewportSize(sizes[1]);
    await page.clock.install({ time: morning });
    await page.clock.pauseAt(new Date(2026, 5, 1, 9, 0, 1));
    await open(page, view);
    const [x, y] = await spot(page, 'lamp');
    // Only the artwork, away from the wall clock. Labels, the focus ring and markers are not evidence.
    await restyle(
      page,
      '#hotspots, #tooltip, #toast { opacity: 0 !important } #sky { display: none !important }',
    );
    const picture = async () => {
      await page.clock.runFor(100);
      return page.screenshot({
        clip: { x: x - 130, y: y - 110, width: 260, height: 220 },
      });
    };
    const plain = await picture();
    expect(plain.equals(await picture())).toBe(true);
    await page.mouse.move(x, y);
    const hovered = await picture();
    expect(hovered.equals(plain)).toBe(false);
    const frames = () =>
      page.evaluate(
        () => (window as unknown as { count: { frames: number } }).count.frames,
      );
    const before = await frames();
    for (let i = 1; i <= 12; i++) {
      await page.mouse.move(x + i, y);
      await page.clock.runFor(20);
    }
    expect(await frames()).toBe(before);
    await page.mouse.move(40, 450);
    expect((await picture()).equals(plain)).toBe(true);
    await object(page, 'lamp').focus();
    expect((await picture()).equals(hovered)).toBe(true);
    await page.locator('#enter').focus();
    expect((await picture()).equals(plain)).toBe(true);
  });

  for (const size of sizes)
    test(`messages sit beside their object in ${view} at ${size.width}px`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      // A message closes by itself, which a slow machine could be too late for.
      await page.clock.install({ time: morning });
      await page.clock.pauseAt(new Date(2026, 5, 1, 9, 0, 1));
      await open(page, view);
      // Announce each answer once, through the one status region.
      await page.evaluate(() => {
        const said: string[] = [];
        Object.assign(window, { said });
        new MutationObserver((changes) => {
          for (const { addedNodes } of changes)
            for (const node of addedNodes) said.push(node.textContent!);
        }).observe(document.querySelector('#toast')!, { childList: true });
      });
      await expect(message(page)).toHaveAttribute('role', 'status');
      const taken = await controls(page);
      for (const key of [
        'tv',
        'pegboard',
        'kvm',
        'mini',
        'laptop',
        'handheld',
        'portrait',
        'coffee',
        'window',
        'keyboard',
        'chair',
      ]) {
        // The label and the message must also leave room for each other.
        await object(page, key).focus();
        await page.clock.runFor(100);
        await object(page, key).dispatchEvent('click');
        const text = await message(page).textContent();
        const box = (await message(page).boundingBox())!;
        const [x, y] = await spot(page, key);
        expect(box.x, key).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width, key).toBeLessThanOrEqual(size.width);
        // Clear of the middle of the object, but no farther than its edge.
        expect(overlap(box, { x, y, width: 1, height: 1 }), key).toBe(false);
        const scale = size.width === 390 ? 1.13 : 1.88;
        const dx = Math.max(box.x - x, x - box.x - box.width, 0),
          dy = Math.max(box.y - y, y - box.y - box.height, 0);
        expect(Math.hypot(dx, dy), key).toBeLessThan(130 * scale);
        for (const other of [
          ...taken,
          (await page.locator('#tooltip').boundingBox())!,
        ])
          expect(overlap(box, other), key).toBe(false);
        const said = await page.evaluate(() =>
          (window as unknown as { said: string[] }).said.splice(0),
        );
        expect(said, key).toEqual([text]);
      }
    });

  test(`a phone shows a tall room in ${view} and every object can be reached`, async ({
    page,
  }) => {
    await page.setViewportSize(phone);
    // Coffee is on the desk only in the morning.
    await page.clock.install({ time: morning });
    await open(page, view);
    // Rows of the screen with artwork, once everything else is hidden.
    await restyle(
      page,
      '#sky, #hotspots, header, footer, #scene::before { display: none !important } body { background: #000 !important }',
    );
    const shot = await page.screenshot();
    await restyle(page, '');
    const rows = await page.evaluate(
      async (bytes) => {
        const picture = await createImageBitmap(
          new Blob([new Uint8Array(bytes)], { type: 'image/png' }),
        );
        const canvas = new OffscreenCanvas(picture.width, picture.height);
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(picture, 0, 0);
        const { data } = ctx.getImageData(0, 0, picture.width, picture.height);
        let first = -1,
          last = 0;
        for (let i = 0; i < data.length; i += 4)
          if (data[i] > 30) {
            const row = Math.floor(i / 4 / picture.width);
            if (first < 0) first = row;
            last = row;
          }
        return (last - first + 1) / picture.height;
      },
      [...shot],
    );
    expect(rows).toBeGreaterThanOrEqual(0.5);
    await expect(page.locator('#scene canvas')).toHaveCSS(
      'touch-action',
      'pinch-zoom',
    );

    const keys = await page
      .locator('[data-object]:not([hidden])')
      .evaluateAll((all) =>
        all.map((button) => (button as HTMLElement).dataset.object!),
      );
    // These need the other side of the room.
    const far = ['couch', 'cabinet', 'door', 'bag'];
    const near = keys.filter((key) => !far.includes(key));
    const shown = async () => {
      const found: string[] = [];
      for (const key of near) {
        const [x] = await spot(page, key);
        if (x >= 20 && x <= phone.width - 20) found.push(key);
      }
      return found;
    };
    const drag = async (dx: number) => {
      const x = dx > 0 ? 40 : 350;
      await page.mouse.move(x, 620);
      await page.mouse.down();
      await page.mouse.move(x + dx, 620, { steps: 5 });
      await page.mouse.up();
      // Reduced motion follows on the next frame.
      await page.waitForTimeout(150);
    };
    const reached = new Set(await shown());
    expect(reached.size).toBeLessThan(near.length);
    await drag(300);
    for (const key of await shown()) reached.add(key);
    await page.mouse.click(...(await spot(page, 'laptop')));
    await expect(message(page)).toHaveText('Laptop · Connected to screens');
    await drag(-300);
    await drag(-300);
    for (const key of await shown()) reached.add(key);
    await page.mouse.click(...(await spot(page, 'clock')));
    await expect(note(page)).toHaveClass('clock');
    expect([...reached].sort()).toEqual([...near].sort());

    // Keyboard focus brings an object at the other side into view.
    for (const key of ['laptop', 'clock', 'music', ...far, 'aircon']) {
      await object(page, key).focus();
      await expect(page.locator('body')).toHaveAttribute(
        'data-facing',
        far.includes(key) ? '2' : '0',
      );
      await expect(object(page, key)).toBeInViewport({ ratio: 1 });
    }
  });

  test(`buttons and keys turn ${view} round and reset it without a drag`, async ({
    page,
  }) => {
    await page.setViewportSize(sizes[1]);
    await open(page, view);
    const facing = (side: number) =>
      expect(page.locator('body')).toHaveAttribute('data-facing', String(side));
    const press = (name: string) =>
      page.getByRole('button', { name, exact: true }).click();
    // The flat room has two drawn sides.
    const [toLeft, toRight] = view === '3d' ? [3, 1] : [2, 2];
    for (const [left, right, reset] of [
      [
        () => press('Rotate left'),
        () => press('Rotate right'),
        () => press('Reset view'),
      ],
      [
        () => page.keyboard.press('ArrowLeft'),
        () => page.keyboard.press('ArrowRight'),
        () => page.keyboard.press('Home'),
      ],
    ]) {
      await left();
      await facing(toLeft);
      await reset();
      await facing(0);
      await right();
      await facing(toRight);
      await reset();
      await facing(0);
    }
    // Another object's refresh does not undo the turn.
    await press('Rotate left');
    await object(page, 'chair').press('Enter');
    await page.waitForTimeout(100);
    await facing(toLeft);
    await press('Reset view');
    // The race, the cabinet and the menu keep the same keys.
    await object(page, 'ps4').press('Enter');
    await expect(page.locator('#race')).toBeVisible();
    await page.keyboard.press('ArrowLeft');
    await facing(0);
    await page.keyboard.press('Escape');
    await object(page, 'cabinet').press('Enter');
    await facing(2);
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#collection')).toContainText('2 of 12');
    await facing(2);
    await page.keyboard.press('Escape');
    await press('Reset view');
    await page.locator('#time').press('Enter');
    await page.keyboard.press('ArrowLeft');
    await facing(0);
    await page.keyboard.press('Escape');
    if (test.info().project.name === 'desktop')
      await expect(page.getByText('← → rotate')).toBeVisible();
    for (const width of [320, 390, 750]) {
      await page.setViewportSize({ width, height: width === 750 ? 340 : 640 });
      const boxes = await Promise.all(
        ['#lookLeft', '#lookReset', '#lookRight', '#enter', '.hint'].map(
          async (name) => (await page.locator(name).boundingBox())!,
        ),
      );
      for (const box of boxes.slice(0, 3)) {
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(overlap(box, boxes[3]), String(width)).toBe(false);
        expect(overlap(box, boxes[4]), String(width)).toBe(false);
      }
    }
  });

  test(`a phone slides to the edge of ${view} before it turns`, async ({
    page,
  }) => {
    await page.setViewportSize(phone);
    await open(page, view);
    const body = page.locator('body');
    const at = async () => (await spot(page, 'laptop'))[0];
    const rest = await at();
    const right = page.getByRole('button', { name: 'Rotate right' });
    await right.click();
    await expect.poll(async () => (await at()) - rest).toBeGreaterThan(40);
    await expect(body).toHaveAttribute('data-facing', '0');
    await right.click();
    await expect(body).toHaveAttribute(
      'data-facing',
      view === '3d' ? '1' : '2',
    );
    await page.getByRole('button', { name: 'Reset view' }).click();
    await expect(body).toHaveAttribute('data-facing', '0');
    await expect
      .poll(async () => Math.abs((await at()) - rest))
      .toBeLessThan(1);
  });
}

test('fingers drag, double-tap and pinch the closer phone view', async ({
  page,
}) => {
  test.skip(test.info().project.name !== 'touch', 'Touch only');
  await page.setViewportSize(phone);
  await open(page, '3d', 'no-preference');
  const session = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y: 600 }],
    });
  const at = async () => (await spot(page, 'laptop'))[0];
  const rest = await at();
  await touch('touchStart', 150);
  for (const x of [180, 210]) await touch('touchMove', x);
  await touch('touchEnd');
  // The room follows the finger one to one while part of it is off screen.
  await expect.poll(async () => Math.round((await at()) - rest)).toBe(60);
  await page.waitForTimeout(500);
  await Promise.all([
    touch('touchStart', 60),
    touch('touchEnd'),
    touch('touchStart', 60),
    touch('touchEnd'),
  ]);
  await expect.poll(async () => Math.abs((await at()) - rest)).toBeLessThan(1);
  await session.send('Input.synthesizePinchGesture', {
    x: 195,
    y: 420,
    scaleFactor: 2,
  });
  await expect
    .poll(() => page.evaluate(() => visualViewport!.scale))
    .toBeGreaterThan(1.3);
});

test('one click wakes a sleeping monitor and two start the computer', async ({
  page,
}) => {
  await page.clock.install({ time: morning });
  await page.clock.pauseAt(new Date(2026, 5, 1, 9, 0, 1));
  await open(page, '2d');
  const body = page.locator('body');
  const click = async () => {
    const at = await spot(page, 'computer');
    if (test.info().project.name === 'touch') await page.touchscreen.tap(...at);
    else await page.mouse.click(...at);
  };
  await page.clock.fastForward(30000);
  await expect(body).toHaveAttribute('data-screens', 'asleep');
  await click();
  await expect(body).toHaveAttribute('data-screens', 'awake');
  await expect(message(page)).toHaveText('Main monitor · Screens awake');
  await page.clock.fastForward(1000);
  await expect(page.locator('#login')).toBeHidden();
  await page.clock.fastForward(30000);
  await expect(body).toHaveAttribute('data-screens', 'asleep');
  await click();
  await page.clock.fastForward(200);
  await click();
  await expect(page.locator('#loginButton')).toBeVisible();
});

test('two objects say which page they lead to and leave only through a link', async ({
  page,
}) => {
  await open(page, '2d');
  for (const [key, label, name, path, heading] of [
    ['robot', 'Robot figurine · See Projects', 'Projects', '/projects/', ''],
    ['bag', 'Laptop bag · See Profile', 'Profile', '/about/', 'Essa Rebano'],
  ]) {
    await expect(object(page, key)).toHaveAccessibleName(label);
    // Bring its side of the room round.
    await object(page, key).focus();
    await page.locator('#enter').focus();
    const at = await spot(page, key);
    if (test.info().project.name === 'touch') await page.touchscreen.tap(...at);
    else {
      await page.mouse.move(...at);
      await expect(page.locator('#tooltip')).toHaveText(label);
      await page.mouse.click(...at);
    }
    await expect(page).toHaveURL('/');
    const link = note(page).getByRole('link', { name: 'Open ' + name });
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await link.click();
    await expect(page).toHaveURL(path);
    await expect(
      page.getByRole('heading', { level: 1, name: heading || name }),
    ).toBeVisible();
    await page.goto('/');
    // The keyboard follows the same two steps.
    await object(page, key).press('Enter');
    await expect(link).toBeFocused();
    await expect(page).toHaveURL('/');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(path);
    await page.goto('/');
  }
});

test('the bag closes with its note, so one press always shows Profile', async ({
  page,
}) => {
  await page.clock.install({ time: morning });
  await page.clock.pauseAt(new Date(2026, 5, 1, 9, 0, 1));
  await open(page, '2d');
  const bag = object(page, 'bag');
  const link = note(page).getByRole('link', { name: 'Open Profile' });
  const shows = async (open: boolean) => {
    await expect(bag).toHaveAttribute('aria-expanded', String(open));
    await expect(bag).toHaveAccessibleName(
      'Laptop bag · ' + (open ? 'Close' : 'See Profile'),
    );
    await expect(link).toHaveCount(open ? 1 : 0);
  };
  await bag.focus();
  const [x, y] = await spot(page, 'bag');
  const art = async () => {
    // An outline is drawn with the next frame.
    await page.clock.runFor(100);
    return page.evaluate(
      ([x, y]) => {
        const canvas =
          document.querySelector<HTMLCanvasElement>('#scene canvas')!;
        const box = canvas.getBoundingClientRect();
        const scale = canvas.width / box.width;
        const size = 60 * scale;
        return canvas
          .getContext('2d')!
          .getImageData(
            (x - box.x) * scale - size / 2,
            (y - box.y) * scale - size / 2,
            size,
            size,
          )
          .data.reduce((sum, value) => (sum * 31 + value) >>> 0, 0);
      },
      [x, y],
    );
  };
  await restyle(page, '#tooltip { display: none !important }');
  await shows(false);
  await expect(bag).toBeFocused();
  const closed = await art();
  for (const dismiss of [
    () => page.keyboard.press('Escape'),
    () => note(page).getByRole('button', { name: 'Close note' }).click(),
    () => page.locator('#view').dispatchEvent('pointerdown'),
  ]) {
    await bag.press('Enter');
    await shows(true);
    expect(await art()).not.toBe(closed);
    await dismiss();
    await shows(false);
    // A resting pointer would outline what is under it.
    await page.mouse.move(2, 2);
    await bag.focus();
    expect(await art()).toBe(closed);
  }
  // Pressing the open bag itself still closes it.
  await bag.press('Enter');
  await shows(true);
  await bag.press('Enter');
  await expect(message(page)).toHaveText('Laptop bag · Closed');
  await shows(false);
  // Another object takes over the note, and the bag closes for it.
  await bag.press('Enter');
  await object(page, 'robot').press('Enter');
  await expect(
    note(page).getByRole('link', { name: 'Open Projects' }),
  ).toBeVisible();
  await shows(false);
});

test('each object keeps one name in its label, message and accessible name', async ({
  page,
}) => {
  await page.clock.install({ time: morning });
  await open(page, '2d');
  const seen = new Set<string>();
  // These start the computer or open a game or the cabinet, which have headings
  // of their own. The lamps answer by turning on or off.
  const own = ['computer', 'ps4', 'gamepad', 'cabinet', 'lights', 'lamp'];
  const all = page.locator('[data-object]:not([hidden])');
  for (const button of await all.all()) {
    const key = (await button.getAttribute('data-object'))!;
    await button.focus();
    const label = (await button.getAttribute('aria-label'))!;
    await expect(page.locator('#tooltip')).toHaveText(label);
    const name = label.split(' · ')[0];
    seen.add(name);
    if (own.includes(key)) continue;
    await button.press('Enter');
    const answer = (await note(page).isVisible())
      ? await note(page).getAttribute('aria-label')
      : await message(page).textContent();
    expect(answer!.split(' · ')[0], key).toBe(name);
    await expect(button).toHaveAccessibleName(new RegExp('^' + name));
    // The window changed the time. Return to the morning and its coffee.
    if (key === 'window')
      await page.locator('[data-mode=auto]').dispatchEvent('click');
    await page.keyboard.press('Escape');
  }
  expect(seen.size).toBe(29);
});

test('room settings stay open through every time of day', async ({ page }) => {
  await open(page, '2d');
  const menu = page.locator('#lighting');
  const control = page.getByRole('button', { name: 'Room settings' });
  await control.click();
  for (const mode of ['morning', 'day', 'sunset', 'night']) {
    const option = menu.locator(`[data-mode=${mode}]`);
    await option.click();
    await expect(page.locator('body')).toHaveAttribute('data-time', mode);
    await expect(option).toHaveAttribute('aria-pressed', 'true');
    await expect(menu.locator('[data-mode][aria-pressed=true]')).toHaveCount(1);
    await expect(menu).toBeVisible();
  }
  await menu.locator('[data-mode=auto]').press('Enter');
  await expect(menu.locator('[data-mode=auto]')).toBeFocused();
  await expect(menu).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(control).toBeFocused();
  await control.click();
  await page.mouse.click(20, 300);
  await expect(menu).toBeHidden();
});

test('notes stay open until they are dismissed', async ({ page }) => {
  await page.clock.install({ time: morning });
  await open(page, '2d');
  const close = note(page).getByRole('button', { name: 'Close note' });
  for (const [key, name] of [
    ['board', /^Corkboard · /],
    ['clock', 'Wall clock'],
    ['calendar', 'Calendar'],
  ] as const) {
    const dialog = page.getByRole('dialog', { name });
    await object(page, key).press('Enter');
    await expect(close).toBeFocused();
    await expect(dialog).toHaveAccessibleDescription(/./);
    await page.clock.fastForward(60000);
    await expect(dialog).toBeVisible();
    const box = (await close.boundingBox())!;
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
    await page.keyboard.press('Escape');
    await expect(note(page)).toBeHidden();
    await expect(object(page, key)).toBeFocused();

    await object(page, key).press('Enter');
    await close.click();
    await expect(note(page)).toBeHidden();
    await expect(object(page, key)).toBeFocused();

    await object(page, key).press('Enter');
    await page.getByRole('button', { name: 'Reset view' }).click();
    await expect(note(page)).toBeVisible();
    await page.mouse.click(20, 300);
    await expect(note(page)).toBeHidden();

    // A note goes away with its object.
    await object(page, key).press('Enter');
    await page.getByRole('button', { name: 'Rotate left' }).click();
    await expect(note(page)).toBeHidden();
    await page.getByRole('button', { name: 'Reset view' }).click();
  }
  // Starting the computer puts everything away.
  await object(page, 'board').press('Enter');
  await page.locator('#enter').press('Enter');
  await page.getByRole('button', { name: 'Back to office' }).click();
  await expect(note(page)).toBeHidden();
  await expect(page.locator('#markers')).toHaveCount(0);
});
