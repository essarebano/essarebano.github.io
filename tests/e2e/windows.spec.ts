import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('opens the lazy Terminal under CSP, retains it through minimize, and closes cleanly', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1200, height: 850 });
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/desktop.html');
  const launch = page.getByRole('button', { name: 'Terminal', exact: true });
  const frame = page.getByRole('region', { name: 'Terminal window' });
  await expect(frame).toHaveCount(0);
  if (info.project.name === 'touch') await launch.tap();
  else await launch.press('Enter');
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  await input.fill('whoami');
  await input.press('Enter');
  const log = page.getByRole('log');
  await expect(log).toContainText('Front-end engineer');
  const minimize = page.getByRole('button', { name: 'Minimize Terminal' });
  if (info.project.name === 'touch') await minimize.tap();
  else await minimize.press('Enter');
  await expect(frame).toHaveCount(0);
  await expect(launch).toBeFocused();
  const restore = page.getByRole('button', {
    name: 'Restore Terminal',
    exact: true,
  });
  await expect(restore.locator('.app-icon-terminal')).toBeInViewport();
  await restore.click();
  await expect(log).toContainText('Front-end engineer');
  await page.getByRole('button', { name: 'Maximize Terminal' }).click();
  await expect(
    page.getByRole('button', { name: 'Resize Terminal' }),
  ).toBeDisabled();
  await page.getByRole('button', { name: 'Restore Terminal size' }).click();
  await page.getByRole('button', { name: 'Close Terminal' }).click();
  await expect(input).toHaveCount(0);
  await expect(launch).toBeFocused();
  expect(errors).toEqual([]);
});

test('moves and sizes by keyboard and pointer, reopens within a smaller viewport', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 850 });
  await page.goto('/desktop.html');
  const launch = page.getByRole('button', { name: 'Terminal', exact: true });
  await launch.click();
  const frame = page.getByRole('region', { name: 'Terminal window' });
  const move = page.getByRole('button', { name: 'Move Terminal' });
  const resize = page.getByRole('button', { name: 'Resize Terminal' });
  const initial = (await frame.boundingBox())!;
  await move.press('ArrowRight');
  await resize.press('ArrowLeft');
  await expect
    .poll(async () => (await frame.boundingBox())?.width)
    .toBe(initial.width - 16);
  const handle = (await move.boundingBox())!;
  await page.mouse.move(handle.x + 20, handle.y + 20);
  await page.mouse.down();
  await page.mouse.move(handle.x + 58, handle.y + 40);
  await page.mouse.up();
  await expect
    .poll(async () => (await frame.boundingBox())?.x)
    .toBe(initial.x + 54);
  await page.reload();
  await expect(frame).toHaveCount(0);
  await launch.click();
  await expect
    .poll(async () => (await frame.boundingBox())?.x)
    .toBe(initial.x + 54);
  await page.setViewportSize({ width: 320, height: 520 });
  await expect.poll(async () => (await frame.boundingBox())?.width).toBe(320);
  await expect(
    page.getByRole('button', { name: 'Close Terminal' }),
  ).toBeInViewport();
});

test('keeps window controls usable if the Terminal chunk fails', async ({
  page,
}) => {
  await page.goto('/desktop.html');
  const paths: string[] = [];
  await page.route('**/assets/*.js', (route) => {
    paths.push(route.request().url());
    return route.abort();
  });
  await page.getByRole('button', { name: 'Terminal', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Terminal couldn’t open');
  expect(paths.length).toBeGreaterThan(0);
  const recovery = page.getByRole('link', {
    name: 'Standalone Terminal (new tab)',
  });
  await expect(recovery).toHaveAttribute('href', '/terminal.html');
  await expect(recovery).toHaveCSS('color', 'rgb(18, 78, 179)');
  await expect(page.getByRole('alert')).toContainText(
    'Reloading closes all windows',
  );
  await page.getByRole('button', { name: 'Close Terminal' }).click();
  await expect(
    page.getByRole('region', { name: 'Terminal window' }),
  ).toHaveCount(0);
});

test('offers single-tap adjustments and holds the upper-left corner when resizing against an edge', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.goto('/desktop.html');
  const control = (name: string) =>
    page.getByRole('button', { name, exact: true });
  const activate = async (name: string) => {
    const button = control(name);
    if (info.project.name === 'touch') await button.tap();
    // A mouse click on the title only selects the window.
    else await button.press('Enter');
  };
  await activate('Terminal');
  const frame = page.getByRole('region', { name: 'Terminal window' });
  const initial = (await frame.boundingBox())!;
  await activate('Move Terminal');
  await activate('Right');
  await activate('Done');
  const moved = (await frame.boundingBox())!;
  expect(moved.x).toBe(initial.x + 16);
  await activate('Resize Terminal');
  await activate('Narrower');
  await expect
    .poll(async () => (await frame.boundingBox())?.width)
    .toBe(moved.width - 16);
  await activate('Done');
  const resize = control('Resize Terminal');
  await resize.focus();
  for (let i = 0; i < 14; i++) await resize.press('ArrowRight');
  const end = (await frame.boundingBox())!;
  expect(end.x).toBe(moved.x);
  expect(end.x + end.width).toBe(1100);
});

test('storage failure leaves geometry usable for the session', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 850 });
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('Storage unavailable');
      },
    }),
  );
  await page.goto('/desktop.html');
  const launch = page.getByRole('button', { name: 'Terminal', exact: true });
  await launch.click();
  await expect(
    page.getByRole('status').filter({ hasText: 'this session only' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Move Terminal' }).press('ArrowDown');
  const frame = page.getByRole('region', { name: 'Terminal window' });
  const expected = await frame.boundingBox();
  await page.getByRole('button', { name: 'Close Terminal' }).click();
  await launch.click();
  await expect.poll(() => frame.boundingBox()).toEqual(expected);
});

test('keeps compact keyboard focus visible and preserves floating geometry', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 850 });
  await page.goto('/desktop.html');
  const launcher = page.getByRole('button', { name: 'Settings', exact: true });
  const frame = page.getByRole('region', { name: 'Settings window' });
  await launcher.click();
  await page.getByRole('button', { name: 'Move Settings' }).press('ArrowRight');
  const floating = await frame.boundingBox();
  expect(floating).not.toBeNull();
  await page.setViewportSize({ width: 390, height: 700 });
  await page.reload();
  await launcher.click();
  await expect.poll(async () => (await frame.boundingBox())?.width).toBe(390);
  await expect(launcher).toHaveCount(0);
  await expect(frame).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(
    page.getByRole('button', { name: 'Home', exact: true }),
  ).toBeFocused();
  await page.setViewportSize({ width: 1200, height: 850 });
  await expect.poll(() => frame.boundingBox()).toEqual(floating);
  await page.getByRole('button', { name: 'Close Settings' }).click();
  await expect(launcher).toBeFocused();
});

test('keeps keyboard focus on the desktop while the Terminal chunk loads', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 850 });
  let releaseChunk!: () => void;
  const gate = new Promise<void>((resolve) => {
    releaseChunk = resolve;
  });
  await page.route('**/assets/Terminal-*.js', async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto('/desktop.html');
  await page.getByRole('button', { name: 'Terminal', exact: true }).click();
  const frame = page.getByRole('region', { name: 'Terminal window' });
  await expect(frame).toBeFocused();
  const move = page.getByRole('button', { name: 'Move Terminal' });
  await move.press('Enter');
  const left = page.getByRole('button', { name: 'Left', exact: true });
  try {
    await expect(left).toBeFocused();
  } finally {
    releaseChunk();
  }
  await expect(
    page.getByRole('textbox', { name: 'Terminal command' }),
  ).toBeVisible();
  await expect(left).toBeFocused();
});

test('keeps the adjustment controls clear of Terminal and dismisses them on compact entry', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 850 });
  await page.goto('/desktop.html');
  await page.getByRole('button', { name: 'Terminal', exact: true }).click();
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  await expect(input).toBeVisible();
  await page.getByRole('button', { name: 'Move Terminal' }).press('Enter');
  const panel = page.getByRole('group', { name: 'Move window' });
  const panelBox = (await panel.boundingBox())!;
  const contentBox = (await page.locator('.desk-content').boundingBox())!;
  expect(panelBox.y + panelBox.height).toBeLessThanOrEqual(contentBox.y);
  await page.setViewportSize({ width: 390, height: 700 });
  await expect(panel).toHaveCount(0);
  const frame = page.getByRole('region', { name: 'Terminal window' });
  await expect(frame).toBeFocused();
  await expect(frame.and(page.locator(':focus-visible'))).toHaveCSS(
    'outline-offset',
    '-3px',
  );
  await page.setViewportSize({ width: 1200, height: 850 });
  await expect(
    page.getByRole('button', { name: 'Move Terminal' }),
  ).toBeVisible();
  await expect(panel).toHaveCount(0);
});

test('can scroll to the command prompt in a short medium-width window', async ({
  page,
}) => {
  test.skip(
    test.info().project.name === 'touch',
    'Floating mode at this width needs a fine pointer.',
  );
  await page.setViewportSize({ width: 700, height: 450 });
  await page.goto('/desktop.html');
  await page.getByRole('button', { name: 'Terminal', exact: true }).click();
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  await expect(input).toBeVisible();
  const content = (await page.locator('.desk-content').boundingBox())!;
  await page.mouse.move(content.x + 40, content.y + 40);
  await page.mouse.wheel(0, 190);
  await expect
    .poll(() =>
      input.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        return (
          document.elementFromPoint(
            rect.x + rect.width / 2,
            rect.y + rect.height / 2,
          ) === element
        );
      }),
    )
    .toBe(true);
});

test('keeps the command input focused if it is selected just after launch', async ({
  page,
}) => {
  await page.goto('/desktop.html');
  await page.evaluate(() => {
    const requestFrame = window.requestAnimationFrame;
    const pending: FrameRequestCallback[] = [];
    window.requestAnimationFrame = (callback) => pending.push(callback);
    window.addEventListener(
      'release-launch-frame',
      () => {
        window.requestAnimationFrame = requestFrame;
        pending.forEach((callback) => callback(performance.now()));
      },
      { once: true },
    );
  });
  await page.getByRole('button', { name: 'Terminal', exact: true }).click();
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  await input.focus();
  await page.evaluate(() =>
    window.dispatchEvent(new Event('release-launch-frame')),
  );
  await expect(input).toBeFocused();
});

test('restores visible focus to a scrolled launcher shortcut', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 360 });
  await page.goto('/desktop.html');
  const shortcut = page.getByRole('button', {
    name: 'Architecture',
    exact: true,
  });
  await shortcut.click();
  await page.getByRole('button', { name: 'Close Architecture' }).press('Enter');
  await expect(shortcut).toBeFocused();
  await expect(shortcut).toBeInViewport({ ratio: 1 });
});

test('retries a failed app while preserving another window and exposes its title', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 850 });
  await page.goto('/desktop.html');
  await page.getByRole('button', { name: 'Terminal', exact: true }).click();
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  await input.fill('preserve this draft');
  await page.route('**/assets/Architecture-*.js', (route) => route.abort());
  await page.getByRole('button', { name: 'Open Architecture' }).click();
  const guide = page.getByRole('link', {
    name: 'Architecture guide (new tab)',
  });
  await expect(guide).toHaveAttribute('href', /ARCHITECTURE\.md$/);
  await page.unroute('**/assets/Architecture-*.js');
  const terminal = page.getByRole('button', { name: 'Move Terminal' });
  const arch = page.getByRole('button', { name: 'Move Architecture' });
  expect(
    (await arch.boundingBox())!.y - (await terminal.boundingBox())!.y,
  ).toBeGreaterThanOrEqual(44);
  await page
    .getByRole('button', { name: 'Try again', exact: true })
    .press('Enter');
  await expect(
    page.getByRole('heading', { name: 'How this desktop works' }),
  ).toBeVisible();
  await expect(input).toHaveValue('preserve this draft');
  await expect(
    page.getByRole('region', { name: 'Architecture window' }),
  ).toBeFocused();
  await page.getByRole('button', { name: 'Minimize Architecture' }).click();
  await expect(page.locator('#switch-architecture')).toHaveAttribute(
    'data-state',
    'minimized',
  );
  await expect(page.locator('#switch-terminal')).toHaveAttribute(
    'data-state',
    'active',
  );
  await expect(page.locator('#switch-settings')).toHaveAttribute(
    'data-state',
    'closed',
  );
});

const control = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });
const appWindow = (page: Page, name: string) =>
  page.getByRole('region', { name: name + ' window' });
const prompt = (page: Page) =>
  page.getByRole('textbox', { name: 'Terminal command' });

test('a mouse click on a title only selects its window', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1200, height: 850 });
  await page.goto('/desktop.html');
  await control(page, 'Profile & CV').click();
  await control(page, 'Open Settings').click();
  await expect(page.locator('#switch-settings')).toHaveAttribute(
    'aria-current',
    'true',
  );
  const panel = page.getByRole('group', { name: 'Move window' });
  const title = control(page, 'Move Profile & CV');
  await title.click({ position: { x: 20, y: 20 } });
  await expect(page.locator('#switch-profile')).toHaveAttribute(
    'aria-current',
    'true',
  );
  await expect(panel).toHaveCount(0);

  // A maximized title cannot move, but it still selects its window.
  await control(page, 'Maximize Settings').press('Enter');
  await control(page, 'Focus Profile & CV').click();
  await control(page, 'Move Settings').click({
    position: { x: 20, y: 20 },
    force: true,
  });
  await expect(page.locator('#switch-settings')).toHaveAttribute(
    'aria-current',
    'true',
  );
  await expect(panel).toHaveCount(0);

  await control(page, 'Focus Profile & CV').click();
  await title.press('Enter');
  await expect(control(page, 'Left')).toBeFocused();
  await control(page, 'Done').press('Enter');
  await expect(title).toBeFocused();
  if (info.project.name === 'touch') {
    await title.tap();
    await expect(panel).toBeVisible();
    await control(page, 'Done').tap();
  }

  // The Window menu reaches both panels without the title or the handle.
  const frame = appWindow(page, 'Profile & CV');
  for (const [item, group, step, change] of [
    ['Move window…', 'Move window', 'Right', { x: 16, width: 0 }],
    ['Resize window…', 'Resize window', 'Narrower', { x: 0, width: -16 }],
  ] as const) {
    const before = (await frame.boundingBox())!;
    await control(page, 'Window').press('Enter');
    await control(page, item).press('Enter');
    await expect(page.getByRole('group', { name: group })).toBeVisible();
    await expect(
      page.getByRole('group', { name: group }).getByRole('button').first(),
    ).toBeFocused();
    await control(page, step).press('Enter');
    await expect
      .poll(async () => {
        const after = (await frame.boundingBox())!;
        return { x: after.x - before.x, width: after.width - before.width };
      })
      .toEqual(change);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('group', { name: group })).toHaveCount(0);
    await expect(frame).toBeFocused();
  }
});

for (const [width, height] of [
  [1366, 650],
  [1280, 720],
])
  test(`five open apps keep their titles and Close buttons in reach at ${width}×${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const names = [
      'Terminal',
      'Settings',
      'Project explorer',
      'Architecture',
      'Profile & CV',
    ];
    for (const order of [names, [...names].reverse()]) {
      await page.goto('/desktop.html');
      await control(page, order[0]).click();
      for (const name of order.slice(1))
        await control(page, 'Open ' + name).click();
      for (const name of names) {
        for (const label of ['Move ', 'Close '])
          expect(
            await control(page, label + name).evaluate((element) => {
              const { left, top, width, height } =
                element.getBoundingClientRect();
              // The label starts at the left of a wide title.
              const x = left + Math.min(40, width / 2);
              return element.contains(
                document.elementFromPoint(x, top + height / 2),
              );
            }),
            label + name,
          ).toBe(true);
      }
      // Each Close works where it stands, without raising its window first.
      for (const name of order) await control(page, 'Close ' + name).click();
      await expect(page.getByText('No open windows')).toBeVisible();
    }
  });

test('Terminal takes typing on open, and a touch keyboard stays closed', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1200, height: 850 });
  await page.goto('/desktop.html');
  const touch = info.project.name === 'touch';
  if (touch) await control(page, 'Terminal').tap();
  else await control(page, 'Terminal').click();
  await expect(prompt(page)).toBeVisible();
  if (touch) {
    await expect(appWindow(page, 'Terminal')).toBeFocused();
    // Returning to the window must not open the keyboard either.
    await prompt(page).tap();
    await control(page, 'Open Settings').tap();
    await control(page, 'Focus Terminal').tap();
    await expect(appWindow(page, 'Terminal')).toBeFocused();
    return;
  }
  await expect(prompt(page)).toBeFocused();
  await page.keyboard.type('help');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('log')).toContainText('List available commands');
});

test('returning to a window returns to the control last used in it', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1200, height: 850 });
  await page.goto('/desktop.html');
  await control(page, 'Settings').click();
  const theme = page.getByLabel('Theme');
  await theme.focus();
  await control(page, 'Open Terminal').press('Enter');
  await control(page, 'Focus Settings').press('Enter');
  await expect(theme).toBeFocused();
  await control(page, 'Minimize Settings').press('Enter');
  await control(page, 'Restore Settings').press('Enter');
  await expect(theme).toBeFocused();
  // The on-screen keyboard is covered by the touch test above.
  if (info.project.name === 'touch') return;

  await prompt(page).click();
  await page.keyboard.type('he');
  await control(page, 'Focus Settings').click();
  await control(page, 'Focus Terminal').click();
  await page.keyboard.type('l');
  await control(page, 'Move Settings').click({ position: { x: 20, y: 20 } });
  await expect(theme).toBeFocused();
  await control(page, 'Close Settings').click();
  await page.keyboard.type('p');
  await expect(prompt(page)).toHaveValue('help');
});

test('scroll keys work in a window opened by keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 500 });
  await page.goto('/desktop.html');
  for (const [name, pane] of [
    ['Profile & CV', '#window-profile .desk-content'],
    ['Architecture', '#window-architecture .document-reader'],
  ]) {
    const open = page.getByRole('button', {
      name: new RegExp('^(Open )?' + name + '$'),
    });
    await open.press('Enter');
    await expect(appWindow(page, name)).toBeFocused();
    const top = () =>
      page
        .locator(pane)
        .evaluate(
          (element) =>
            element.scrollTop / (element.scrollHeight - element.clientHeight),
        );
    await expect(page.locator(pane)).toBeVisible();
    await expect.poll(top).toBe(0);
    await page.keyboard.press('PageDown');
    await expect.poll(top).toBeGreaterThan(0.1);
    await page.keyboard.press('Home');
    await expect.poll(top).toBe(0);
    await page.keyboard.press('ArrowDown');
    await expect.poll(top).toBeGreaterThan(0);
    await page.keyboard.press('End');
    await expect.poll(top).toBeGreaterThan(0.99);
  }
});
