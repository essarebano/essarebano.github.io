import { expect, test, type Page } from '@playwright/test';
import { closeControl } from './close-app';

// The taskbar entry of the active app minimizes it too, under the same name.
const minimizeButton = (page: Page, name: string) =>
  page.locator('.desk-title').getByRole('button', { name: 'Minimize ' + name });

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
  await expect(log).toContainText('Software Engineer');
  const minimize = minimizeButton(page, 'Terminal');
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
  await expect(log).toContainText('Software Engineer');
  await page.getByRole('button', { name: 'Maximize Terminal' }).click();
  await expect(
    page.getByRole('button', { name: 'Resize Terminal' }),
  ).toBeDisabled();
  await page.getByRole('button', { name: 'Restore Terminal size' }).click();
  await (await closeControl(page, 'Terminal')).click();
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
  await expect
    .poll(async () => (await frame.boundingBox())?.x)
    .toBe(initial.x + 54);
  await page.setViewportSize({ width: 320, height: 520 });
  await expect.poll(async () => (await frame.boundingBox())?.width).toBe(320);
  await expect(await closeControl(page, 'Terminal')).toBeInViewport();
});

test('keeps window controls usable if the Terminal chunk fails', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date(2026, 5, 1, 10));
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
  await (await closeControl(page, 'Terminal')).click();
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
  await (await closeControl(page, 'Terminal')).click();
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
  // The phone layout adds a history entry. A reload in the same instant would
  // catch the browser between the two addresses.
  const home = page.getByRole('button', { name: 'Home', exact: true });
  await expect(home).toBeVisible();
  await page.reload();
  await expect.poll(async () => (await frame.boundingBox())?.width).toBe(390);
  await expect(launcher).toHaveCount(0);
  await expect(frame).toBeFocused();
  // The menu bar comes before the app, and Home comes first in it.
  await expect(async () => {
    await page.keyboard.press('Shift+Tab');
    await expect(home).toBeFocused({ timeout: 100 });
  }).toPass();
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

for (const [width, height] of [
  [1366, 650],
  [1280, 560],
])
  test(`Terminal keeps its first line in view when the taskbar appears at ${width}×${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/desktop.html');
    await page.getByRole('button', { name: 'Terminal', exact: true }).click();
    const input = page.getByRole('textbox', { name: 'Terminal command' });
    await expect(input).toBeVisible();
    // The first window's taskbar shortens the stage, sometimes only after the
    // prompt has focus. Make that happen every time.
    const pane = page.locator('.terminal');
    await pane.evaluate((el) => {
      const filler = document.createElement('div');
      filler.style.height = '600px';
      el.prepend(filler);
      el.scrollTop = 0;
    });
    await input.evaluate((el) => el.focus({ preventScroll: true }));
    const area = page.locator('.desk-area');
    const before = (await area.boundingBox())!.height;
    await page.locator('.desk-status').evaluate((el) => {
      el.style.minHeight = el.getBoundingClientRect().height + 4 + 'px';
    });
    await expect
      .poll(async () => (await area.boundingBox())!.height)
      .toBe(before - 4);
    // The stage is measured on the next frame.
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    expect(await pane.evaluate((el) => el.scrollTop)).toBe(0);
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
  await (await closeControl(page, 'Architecture')).press('Enter');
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
  await minimizeButton(page, 'Architecture').click();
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
// The quick links and the start card can open the same apps.
const launcher = (page: Page, name: string) =>
  page
    .getByRole('navigation', { name: 'Applications' })
    .getByRole('button', { name, exact: true });
const prompt = (page: Page) =>
  page.getByRole('textbox', { name: 'Terminal command' });

test('a mouse click on a title only selects its window', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1200, height: 850 });
  await page.goto('/desktop.html');
  await launcher(page, 'Profile').click();
  await control(page, 'Open Settings').click();
  await expect(page.locator('#switch-settings')).toHaveAttribute(
    'aria-current',
    'true',
  );
  const panel = page.getByRole('group', { name: 'Move window' });
  const title = control(page, 'Move Profile');
  await title.click({ position: { x: 20, y: 20 } });
  await expect(page.locator('#switch-profile')).toHaveAttribute(
    'aria-current',
    'true',
  );
  await expect(panel).toHaveCount(0);

  // A maximized title cannot move, but it still selects its window.
  await control(page, 'Maximize Settings').press('Enter');
  await control(page, 'Focus Profile').click();
  await control(page, 'Move Settings').click({
    position: { x: 20, y: 20 },
    force: true,
  });
  await expect(page.locator('#switch-settings')).toHaveAttribute(
    'aria-current',
    'true',
  );
  await expect(panel).toHaveCount(0);

  await control(page, 'Focus Profile').click();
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
  const frame = appWindow(page, 'Profile');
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
      'Projects',
      'Architecture',
      'Profile',
    ];
    for (const order of [names, [...names].reverse()]) {
      await page.goto('/desktop.html');
      await launcher(page, order[0]).click();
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
  await minimizeButton(page, 'Settings').press('Enter');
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
    ['Profile', '#window-profile .desk-content'],
    ['Architecture', '#window-architecture .document-reader'],
  ]) {
    const open = page.locator(
      name === 'Profile' ? '#launch-profile' : '#switch-architecture',
    );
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
    // Most of what was visible, however long the text is.
    await expect
      .poll(() =>
        page
          .locator(pane)
          .evaluate((element) => element.scrollTop / element.clientHeight),
      )
      .toBeGreaterThan(0.5);
    await page.keyboard.press('Home');
    await expect.poll(top).toBe(0);
    await page.keyboard.press('ArrowDown');
    await expect.poll(top).toBeGreaterThan(0);
    await page.keyboard.press('End');
    await expect.poll(top).toBeGreaterThan(0.99);
  }
});

const cursors = {
  n: 'ns-resize',
  s: 'ns-resize',
  e: 'ew-resize',
  w: 'ew-resize',
  ne: 'nesw-resize',
  sw: 'nesw-resize',
  nw: 'nwse-resize',
  se: 'nwse-resize',
};

test('every edge and corner resizes with a mouse, within limits', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1200, height: 850 });
  // Leave space on every side.
  await page.addInitScript(() =>
    localStorage.setItem(
      'portfolio.geometry.v1.architecture',
      '{"x":300,"y":150,"width":500,"height":400}',
    ),
  );
  await page.goto('/desktop.html');
  await control(page, 'Architecture').click();
  const frame = appWindow(page, 'Architecture');
  await expect(frame.getByRole('article')).toBeVisible();
  if (info.project.name === 'touch') {
    // Touch keeps the visible handle and gains no invisible targets.
    await expect(frame.locator('.desk-edge').first()).toBeHidden();
    await expect(control(page, 'Resize Architecture')).toBeVisible();
    return;
  }
  const box = async () => (await frame.boundingBox())!;
  const start = await box();
  const reader = page.getByRole('region', { name: 'Document content' });
  for (const [edge, cursor] of Object.entries(cursors)) {
    const x = edge.includes('w') ? 0 : edge.includes('e') ? 1 : 0.5;
    const y = edge.includes('n') ? 0 : edge.includes('s') ? 1 : 0.5;
    const point = (b: typeof start) => ({
      x: b.x + b.width * x,
      y: b.y + b.height * y,
    });
    // Eight pixels outside the frame and the border itself catch the pointer.
    const hit = (outside: number) =>
      page.evaluate(
        ([px, py]) =>
          document
            .elementFromPoint(px, py)
            ?.closest('[data-edge]')
            ?.getAttribute('data-edge'),
        [
          point(start).x + (x === 0.5 ? 0 : (2 * x - 1) * outside),
          point(start).y + (y === 0.5 ? 0 : (2 * y - 1) * outside),
        ],
      );
    expect(await hit(7)).toBe(edge);
    expect(await hit(-1)).toBe(edge);
    expect(await hit(-3)).toBeUndefined();

    const drag = async (dx: number, dy: number) => {
      const from = point(await box());
      const outside = (at: number) => (at === 0.5 ? 0 : (2 * at - 1) * 3);
      await page.mouse.move(from.x + outside(x), from.y + outside(y));
      await page.mouse.down();
      await page.mouse.move(
        from.x + outside(x) + dx,
        from.y + outside(y) + dy,
        {
          steps: 4,
        },
      );
    };
    const across = x === 0 ? -24 : x === 1 ? 24 : 0;
    const down = y === 0 ? -16 : y === 1 ? 16 : 0;
    await drag(across || 9, down || 9);
    await expect(frame).toHaveAttribute('data-phase', 'resizing');
    await expect(frame.locator(`[data-edge=${edge}]`)).toHaveCSS(
      'cursor',
      cursor,
    );
    const grown = {
      x: start.x + (x === 0 ? across : 0),
      y: start.y + (y === 0 ? down : 0),
      width: start.width + Math.abs(across),
      height: start.height + Math.abs(down),
    };
    expect(await box()).toEqual(grown);
    await page.mouse.up();
    await expect(frame).toHaveAttribute('data-phase', 'idle');
    expect(await box()).toEqual(grown);

    // Pull far past the opposite side: the minimum holds and nothing moves.
    await drag(across * -100, down * -100);
    await page.mouse.up();
    const least = await box();
    expect(least.width).toBe(across ? 290 : grown.width);
    expect(least.height).toBe(down ? 220 : grown.height);
    expect(least.x).toBe(x ? grown.x : grown.x + grown.width - 290);
    expect(least.y).toBe(y ? grown.y : grown.y + grown.height - 220);

    // Push far past the screen, then give up with Escape.
    const stage = (await page.locator('.desk-area').boundingBox())!;
    await drag(across * 100, down * 100);
    const most = await box();
    expect(most.x).toBeGreaterThanOrEqual(0);
    expect(most.y).toBeGreaterThanOrEqual(stage.y);
    expect(most.x + most.width).toBeLessThanOrEqual(stage.width);
    // The stage measures itself in whole pixels.
    expect(most.y + most.height).toBeLessThanOrEqual(
      stage.y + Math.ceil(stage.height),
    );
    await page.keyboard.press('Escape');
    await page.mouse.up();
    expect(await box()).toEqual(least);

    await page.reload();
    await expect(reader).toBeVisible();
    expect(await box()).toEqual(start);
  }
  expect(await page.evaluate(() => getSelection()!.toString())).toBe('');

  // The targets stay off the title buttons and scrollbars, and out of the tab order.
  const covered = await frame.evaluate((element) => {
    const close = element
      .querySelector('.desk-title button:last-child')!
      .getBoundingClientRect();
    const pane = element
      .querySelector('.desk-content')!
      .getBoundingClientRect();
    return [
      [close.right - 1, close.top + 1],
      [close.right - 1, close.bottom - 1],
      [pane.right - 1, pane.top + 1],
      [pane.right - 1, pane.top + pane.height / 2],
      [pane.right - 1, pane.bottom - 1],
    ].map(([x, y]) => document.elementFromPoint(x, y)!.className);
  });
  expect(covered).not.toContain('desk-edge');
  await expect(frame.locator('.desk-edge[tabindex]')).toHaveCount(0);
  await expect(frame.locator('.desk-edge:not([aria-hidden=true])')).toHaveCount(
    0,
  );
});

test('a cancelled drag puts the window back and saves nothing', async ({
  page,
}, info) => {
  test.skip(info.project.name === 'touch', 'Drives a mouse pointer.');
  await page.setViewportSize({ width: 1200, height: 850 });
  await page.goto('/desktop.html');
  await control(page, 'Terminal').click();
  const frame = appWindow(page, 'Terminal');
  await expect(prompt(page)).toBeFocused();
  await prompt(page).fill('draft');
  const start = await frame.boundingBox();
  const handles = [
    control(page, 'Move Terminal'),
    control(page, 'Resize Terminal'),
    frame.locator('[data-edge=w]'),
  ];
  for (const handle of handles)
    for (const how of ['Escape', 'pointercancel']) {
      const at = (await handle.boundingBox())!;
      const x = at.x + Math.min(30, at.width / 2);
      const y = at.y + Math.min(20, at.height / 2);
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 40, y + 30, { steps: 3 });
      expect(await frame.boundingBox()).not.toEqual(start);
      if (how === 'Escape') await page.keyboard.press('Escape');
      else
        await handle.dispatchEvent('pointercancel', {
          pointerId: 1,
          bubbles: true,
        });
      expect(await frame.boundingBox()).toEqual(start);
      await page.mouse.move(x + 80, y + 60);
      await page.mouse.up();
      expect(await frame.boundingBox()).toEqual(start);
    }
  await expect(page.locator('.geometry-panel')).toHaveCount(0);
  await expect(prompt(page)).toHaveValue('draft');
  expect(
    await page.evaluate(() =>
      localStorage.getItem('portfolio.geometry.v1.terminal'),
    ),
  ).toBeNull();
});

test('double-clicking a title maximizes, then restores the earlier bounds', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 850 });
  await page.goto('/desktop.html');
  await control(page, 'Settings').click();
  const title = control(page, 'Move Settings');
  await title.press('ArrowRight');
  const frame = appWindow(page, 'Settings');
  const start = await frame.boundingBox();
  // Playwright waits for an enabled target, and a maximized title cannot move.
  const twice = { position: { x: 30, y: 20 }, force: true };
  await title.dblclick(twice);
  await expect.poll(async () => (await frame.boundingBox())?.width).toBe(1200);
  await expect(page.locator('.geometry-panel')).toHaveCount(0);
  await title.dblclick(twice);
  await expect.poll(() => frame.boundingBox()).toEqual(start);
});

const savedBounds = (page: Page, id: string) =>
  page.evaluate(
    (key) => localStorage.getItem(key),
    'portfolio.geometry.v1.' + id,
  );

test('dragging a title to an edge previews and snaps, then dragging it away restores the size', async ({
  page,
}, info) => {
  test.skip(info.project.name === 'touch', 'Drives a mouse pointer.');
  await page.setViewportSize({ width: 1200, height: 850 });
  await page.goto('/desktop.html');
  await control(page, 'Settings').click();
  const title = control(page, 'Move Settings');
  const frame = appWindow(page, 'Settings');
  await title.press('ArrowRight');
  const box = async () => (await frame.boundingBox())!;
  const start = await box();
  const saved = await savedBounds(page, 'settings');
  const stage = (await page.locator('.desk-area').boundingBox())!;
  const half = { y: stage.y, width: 600, height: Math.round(stage.height) };
  const preview = page.locator('.snap-preview');
  const grab = async () => {
    const at = (await title.boundingBox())!;
    await page.mouse.move(at.x + 60, at.y + 20);
    await page.mouse.down();
  };

  for (const [x, y, shown] of [
    [2, 400, { ...half, x: 0 }],
    [1198, 400, { ...half, x: 600 }],
    [600, 5, { ...half, x: 0, width: 1200 }],
  ] as const) {
    await grab();
    await page.mouse.move(500, 400, { steps: 3 });
    await expect(preview).toHaveCount(0);
    await page.mouse.move(x, y, { steps: 3 });
    await expect(preview).toBeVisible();
    expect(await preview.boundingBox()).toEqual(shown);
    // Moving away again calls the snap off.
    await page.mouse.move(500, 400);
    await expect(preview).toHaveCount(0);
    await page.mouse.move(x, y);
    await expect(preview).toBeVisible();
    await page.mouse.up();
    await expect(preview).toHaveCount(0);
    expect(await box()).toEqual(shown);
    expect(await savedBounds(page, 'settings')).toBe(saved);
    if (shown.width === 1200) {
      await control(page, 'Restore Settings size').click();
      expect(await box()).toEqual(start);
      continue;
    }

    // Escape returns a lifted window to its half.
    await grab();
    await page.mouse.move(500, 400, { steps: 3 });
    expect((await box()).width).toBe(start.width);
    await page.keyboard.press('Escape');
    await page.mouse.up();
    expect(await box()).toEqual(shown);

    await control(page, 'Window').click();
    await control(page, 'Restore size').click();
    expect(await box()).toEqual(start);
  }

  await grab();
  await page.mouse.move(2, 400, { steps: 3 });
  await page.mouse.up();
  await grab();
  await page.mouse.move(420, 300, { steps: 3 });
  await page.mouse.up();
  const dropped = await box();
  expect([dropped.width, dropped.height]).toEqual([start.width, start.height]);
  expect(dropped.x).toBeLessThan(420);
  expect(dropped.x + dropped.width).toBeGreaterThan(420);
  expect(JSON.parse((await savedBounds(page, 'settings'))!).x).toBe(dropped.x);
});

test('the Window menu snaps, maximizes and restores, and a reload forgets the snap', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 850 });
  await page.goto('/desktop.html');
  await control(page, 'Architecture').click();
  await control(page, 'Move Architecture').press('ArrowRight');
  const frame = appWindow(page, 'Architecture');
  const start = await frame.boundingBox();
  const shown = async () => {
    const { x, width } = (await frame.boundingBox())!;
    return [x, width];
  };
  const choose = async (name: string) => {
    await control(page, 'Window').press('Enter');
    await expect(
      page.getByRole('group', { name: 'Architecture' }),
    ).toBeVisible();
    await control(page, name).press('Enter');
    await expect(frame).toBeFocused();
  };
  await choose('Snap to left half');
  await expect.poll(shown).toEqual([0, 600]);
  await choose('Snap to right half');
  await expect.poll(shown).toEqual([600, 600]);
  await choose('Maximize window');
  await expect.poll(shown).toEqual([0, 1200]);
  await choose('Restore size');
  await expect.poll(shown).toEqual([600, 600]);
  // A half follows the screen and gives way to one app at a time.
  await page.setViewportSize({ width: 1000, height: 850 });
  await expect.poll(shown).toEqual([500, 500]);
  await page.setViewportSize({ width: 390, height: 700 });
  await expect.poll(shown).toEqual([0, 390]);
  await page.setViewportSize({ width: 1200, height: 850 });
  await expect.poll(shown).toEqual([600, 600]);
  await page.reload();
  await expect.poll(() => frame.boundingBox()).toEqual(start);
  await choose('Snap to left half');
  await choose('Restore size');
  await expect.poll(() => frame.boundingBox()).toEqual(start);
});

test('the taskbar minimizes the active app and says so', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 850 });
  await page.goto('/desktop.html');
  await control(page, 'Settings').click();
  const terminal = page.locator('#switch-terminal');
  await expect(terminal).toHaveAccessibleName('Open Terminal');
  // The second click of a double-click must not hide the app it opened.
  await terminal.dblclick();
  await expect(appWindow(page, 'Terminal')).toBeVisible();
  await expect(terminal).toHaveAccessibleName('Minimize Terminal');
  await expect(terminal).toHaveAttribute('data-state', 'active');
  await prompt(page).fill('draft');
  await terminal.click();
  await expect(appWindow(page, 'Terminal')).toHaveCount(0);
  await expect(terminal).toHaveAccessibleName('Restore Terminal');
  await expect(appWindow(page, 'Settings')).toBeFocused();
  await expect(page.locator('#switch-settings')).toHaveAccessibleName(
    'Minimize Settings',
  );
  await terminal.press('Enter');
  await expect(prompt(page)).toHaveValue('draft');
  await terminal.press('Enter');
  await expect(appWindow(page, 'Terminal')).toHaveCount(0);
});

for (const [width, height] of [
  [834, 1194],
  [1024, 1366],
])
  test(`new windows fill most of a ${width}×${height} tablet`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/desktop.html');
    await control(page, 'Settings').click();
    await control(page, 'Open Terminal').click();
    const stage = (await page.locator('.desk-area').boundingBox())!;
    for (const name of ['Settings', 'Terminal']) {
      const box = (await appWindow(page, name).boundingBox())!;
      expect(
        (box.width * box.height) / (stage.width * stage.height),
      ).toBeGreaterThanOrEqual(0.6);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      await expect(control(page, 'Close ' + name)).toBeInViewport({ ratio: 1 });
    }
  });

test('the first window opens near the centre of an ultrawide screen, unless its position was saved', async ({
  page,
}) => {
  await page.setViewportSize({ width: 3440, height: 1440 });
  await page.goto('/desktop.html');
  await launcher(page, 'Profile').click();
  const frame = appWindow(page, 'Profile');
  const box = (await frame.boundingBox())!;
  expect(Math.abs(box.x + box.width / 2 - 1720)).toBeLessThan(172);
  expect(Math.abs(box.y + box.height / 2 - 720)).toBeLessThan(72);
  await page.evaluate(() =>
    localStorage.setItem(
      'portfolio.geometry.v1.profile',
      '{"x":60,"y":45,"width":530,"height":575}',
    ),
  );
  await page.reload();
  await expect.poll(async () => (await frame.boundingBox())?.x).toBe(60);
});

test('the taskbar shows app names while its buttons name the action', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 850 });
  await page.goto('/desktop.html');
  await control(page, 'Settings').click();
  for (const [name, title] of [
    ['Open Profile', 'Profile'],
    ['Minimize Settings', 'Settings'],
  ]) {
    const entry = page
      .locator('.desk-status')
      .getByRole('button', { name, exact: true });
    // The words people can see. The action takes no room on screen.
    const shown = await entry.evaluate((button) =>
      [...button.querySelectorAll('span')]
        .filter(
          (el) =>
            el.childElementCount === 0 && el.getBoundingClientRect().width > 1,
        )
        .map((el) => el.textContent)
        .join(''),
    );
    const label = await entry.evaluate((button) => {
      const range = document.createRange();
      range.selectNodeContents(button.lastElementChild!.lastChild!);
      return [String(range), range.getBoundingClientRect().width > 20];
    });
    expect(shown).toBe('');
    expect(label).toEqual([title, true]);
  }
});

test('icons stay on whole pixels and clear of their state marks', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 850 });
  await page.goto('/desktop.html');
  const boxes = (area: string) =>
    page.locator(area + ' .app-icon').evaluateAll((icons) =>
      icons.map((icon) => {
        const box = icon.getBoundingClientRect();
        return [box.width, box.height, box.x % 1, box.y % 1];
      }),
    );
  for (const box of await boxes('.desk-launcher'))
    expect(box).toEqual([64, 64, 0, expect.any(Number)]);
  await control(page, 'Settings').click();
  const taskbar = await boxes('.desk-status');
  expect(taskbar.length).toBeGreaterThan(4);
  for (const [width, height] of taskbar)
    expect([width, height]).toEqual([32, 32]);
  const entry = control(page, 'Minimize Settings');
  const icon = (await entry.locator('.app-icon').boundingBox())!;
  const mark = (await entry.locator('[aria-hidden] > span').boundingBox())!;
  expect(mark.y).toBeGreaterThanOrEqual(icon.y + icon.height);
});

test('state marks survive a contrast theme', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 850 });
  await page.goto('/desktop.html');
  const entry = (name: string) =>
    page.locator('.desk-status').getByRole('button', { name, exact: true });
  await control(page, 'Settings').click();
  await entry('Minimize Settings').click();
  await launcher(page, 'Projects').click();
  const fill = (name: string) =>
    entry(name)
      .locator('[aria-hidden] > span')
      .evaluate((el) => getComputedStyle(el).backgroundColor);
  // Running is filled and minimized is hollow.
  expect(await fill('Restore Settings')).toBe('rgba(0, 0, 0, 0)');
  expect(await fill('Minimize Projects')).toBe(
    await entry('Minimize Projects').evaluate(
      (el) => getComputedStyle(el).color,
    ),
  );
  await page.goto('/');
  await page.locator('#time').click();
  const chosen = page.getByRole('button', { name: 'Local time' });
  const mark = await chosen.evaluate((el) => [
    getComputedStyle(el, '::after').backgroundColor,
    getComputedStyle(el).color,
  ]);
  expect(mark[0]).toBe(mark[1]);
});

test('the corner grip fits its pointer and leaves Terminal usable', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/desktop.html');
  await control(page, 'Terminal').click();
  const frame = appWindow(page, 'Terminal');
  await expect(
    frame.getByRole('button', { name: 'Run', exact: true }),
  ).toBeVisible();
  const grip = (await control(page, 'Resize Terminal').boundingBox())!;
  const size = info.project.name === 'touch' ? 44 : 24;
  expect([grip.width, grip.height]).toEqual([size, size]);
  const box = (await frame.boundingBox())!;
  expect(grip.x + grip.width).toBe(box.x + box.width - 2);
  expect(grip.y + grip.height).toBeCloseTo(box.y + box.height - 2, 0);
  // Nothing in the content sits under the visible corner.
  const under = await frame.evaluate((element) => {
    const corner = element
      .querySelector('.desk-grip svg')!
      .getBoundingClientRect();
    return [
      ...element.querySelectorAll('.embedded-terminal :is(button, kbd, input)'),
    ]
      .map((el) => el.getBoundingClientRect())
      .filter(
        (el) => el.width && el.right > corner.left && el.bottom > corner.top,
      ).length;
  });
  expect(under).toBe(0);

  await page.goto('/desktop.html');
  await control(page, 'Text editor').click();
  const editor = appWindow(page, 'Text editor');
  const text = (await editor
    .getByRole('textbox', { name: 'Content' })
    .boundingBox())!;
  const corner = (await control(page, 'Resize Text editor').boundingBox())!;
  expect(text.y + text.height).toBeLessThanOrEqual(corner.y);
});

const holdsFocus = (page: Page, name: string) =>
  expect
    .poll(() =>
      appWindow(page, name).evaluate((el) =>
        el.contains(document.activeElement),
      ),
    )
    .toBe(true);

for (const [width, height] of [
  [1366, 768],
  [1920, 1080],
])
  test(`double-clicking an icon leaves the keyboard in the window at ${width}×${height}`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width, height });
    for (const name of ['Terminal', 'Projects', 'Settings']) {
      await page.goto('/about/');
      await page.goto('/desktop.html');
      await launcher(page, name).dblclick();
      await expect(appWindow(page, name)).toBeVisible();
      await expect(appWindow(page, name).locator('.app-loading')).toHaveCount(
        0,
      );
      await holdsFocus(page, name);
      if (name !== 'Terminal' || info.project.name === 'touch') continue;
      await page.keyboard.type('help');
      await expect(prompt(page)).toHaveValue('help');
    }
  });

test('double-clicking a taskbar button leaves the keyboard in the window', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/desktop.html');
  await launcher(page, 'Settings').click();
  const terminal = page.locator('#switch-terminal');
  // First a closed app, then a minimized one.
  for (const text of ['help', 'whoami']) {
    await terminal.dblclick();
    await expect(terminal).toHaveAttribute('data-state', 'active');
    await expect(prompt(page)).toBeVisible();
    await holdsFocus(page, 'Terminal');
    if (info.project.name === 'desktop') {
      await page.keyboard.type(text);
      await expect(prompt(page)).toHaveValue(text);
      await prompt(page).fill('');
    }
    await terminal.click();
    await expect(terminal).toHaveAttribute('data-state', 'minimized');
  }
});

test('focus moves on when the compact layout removes its control', async ({
  page,
}) => {
  const wide = { width: 1200, height: 800 };
  const narrow = { width: 500, height: 800 };
  await page.setViewportSize(wide);
  await page.goto('/desktop.html');
  await control(page, 'Window').focus();
  await page.setViewportSize(narrow);
  await expect(launcher(page, 'Terminal')).toBeFocused();

  await page.setViewportSize(wide);
  await launcher(page, 'Settings').click();
  await control(page, 'Window').press('Enter');
  await control(page, 'Show desktop').focus();
  await page.setViewportSize(narrow);
  await expect(appWindow(page, 'Settings')).toBeFocused();

  await page.setViewportSize(wide);
  await page.locator('#switch-terminal').focus();
  await page.setViewportSize(narrow);
  await expect(appWindow(page, 'Settings')).toBeFocused();

  // A minimized app gets its icon, and a control that stays keeps focus.
  await page.setViewportSize(wide);
  await page.locator('#switch-settings').click();
  await page.locator('#switch-profile').focus();
  await page.setViewportSize(narrow);
  await expect(launcher(page, 'Settings')).toBeFocused();
  await page.setViewportSize(wide);
  await control(page, 'View').focus();
  await page.setViewportSize(narrow);
  await expect(control(page, 'View')).toBeFocused();
});

test('a contrast theme frames only the active app in the taskbar', async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 850 });
  await page.goto('/desktop.html');
  await launcher(page, 'Settings').click();
  await page.locator('#switch-projects').click();
  await page.locator('#switch-terminal').click();
  await page.locator('#switch-terminal').click();
  const frames = await page
    .locator('.desk-status button[data-state]')
    .evaluateAll((all) =>
      all.map((button) => {
        const { content, borderTopWidth } = getComputedStyle(
          button,
          '::before',
        );
        return [
          button.getAttribute('data-state'),
          content === 'none' ? 'none' : borderTopWidth,
        ];
      }),
    );
  expect(Object.fromEntries(frames)).toEqual({
    active: '3px',
    running: 'none',
    minimized: 'none',
    closed: 'none',
  });
  expect(frames.filter(([, frame]) => frame === '3px')).toHaveLength(1);
});

test('Restore size returns the full size after a snap on a smaller screen', async ({
  page,
}, info) => {
  test.skip(info.project.name === 'touch', 'Drives a mouse pointer.');
  const large = { width: 1366, height: 768 };
  await page.setViewportSize(large);
  await page.goto('/desktop.html');
  await launcher(page, 'Profile').click();
  const frame = appWindow(page, 'Profile');
  const start = await frame.boundingBox();
  await page.setViewportSize({ width: 1000, height: 560 });
  await expect
    .poll(async () => (await frame.boundingBox())!.height)
    .toBeLessThan(start!.height);
  const title = (await control(page, 'Move Profile').boundingBox())!;
  await page.mouse.move(title.x + 60, title.y + 20);
  await page.mouse.down();
  await page.mouse.move(300, 300, { steps: 3 });
  await page.mouse.move(2, 300, { steps: 3 });
  await page.mouse.up();
  await expect.poll(async () => (await frame.boundingBox())!.width).toBe(500);
  await page.setViewportSize(large);
  await control(page, 'Window').click();
  await control(page, 'Restore size').click();
  await expect.poll(() => frame.boundingBox()).toEqual(start);
});

test('a drag ends when the desktop changes size', async ({ page }, info) => {
  test.skip(info.project.name === 'touch', 'Drives a mouse pointer.');
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/desktop.html');
  await launcher(page, 'Settings').click();
  const frame = appWindow(page, 'Settings');
  const start = await frame.boundingBox();
  const title = (await control(page, 'Move Settings').boundingBox())!;
  await page.mouse.move(title.x + 60, title.y + 20);
  await page.mouse.down();
  await page.mouse.move(500, 400, { steps: 3 });
  await expect(frame).toHaveAttribute('data-phase', 'moving');
  await page.setViewportSize({ width: 1100, height: 600 });
  await expect(frame).toHaveAttribute('data-phase', 'idle');
  await page.mouse.move(600, 80, { steps: 3 });
  const stage = (await page.locator('.desk-area').boundingBox())!;
  expect((await frame.boundingBox())!.y).toBeGreaterThanOrEqual(stage.y);
  await page.mouse.up();
  await page.setViewportSize({ width: 1366, height: 768 });
  await expect.poll(() => frame.boundingBox()).toEqual(start);
  await expect(page.locator('.geometry-panel')).toHaveCount(0);
  expect(await savedBounds(page, 'settings')).toBeNull();
});

test('a fractional pixel ratio is not taken for an on-screen keyboard', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/desktop.html');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const desk = page.locator('.desk');
  const shrink = (by: number) =>
    page.evaluate((by) => {
      const viewport = window.visualViewport!;
      Object.defineProperty(viewport, 'height', {
        configurable: true,
        value: innerHeight - by,
      });
      viewport.dispatchEvent(new Event('resize'));
    }, by);
  // Chromium rounds innerHeight up, but not the visual viewport.
  await shrink(0.34);
  await expect(desk).not.toHaveAttribute('data-keyboard-viewport');
  await expect(
    page.getByRole('button', { name: 'Move Settings' }),
  ).toBeVisible();
  await shrink(300);
  if (info.project.name === 'touch')
    await expect(desk).toHaveAttribute('data-keyboard-viewport');
  else await expect(desk).not.toHaveAttribute('data-keyboard-viewport');
});

test('browser shortcuts with an arrow key leave a window where it is', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 850 });
  await page.goto('/desktop.html');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const frame = page.getByRole('region', { name: 'Settings window' });
  const before = await frame.boundingBox();
  for (const name of ['Move Settings', 'Resize Settings'])
    for (const key of ['Alt+ArrowUp', 'Control+ArrowUp', 'Meta+ArrowUp'])
      await page.getByRole('button', { name }).press(key);
  expect(await frame.boundingBox()).toEqual(before);
  await page.getByRole('button', { name: 'Move Settings' }).press('ArrowUp');
  expect(await frame.boundingBox()).not.toEqual(before);
});
