import { expect, test, type Page } from '@playwright/test';

test.use({ reducedMotion: 'reduce', viewport: { width: 1200, height: 800 } });

const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });
const icon = (page: Page, name: string) =>
  page
    .getByRole('navigation', { name: 'Applications' })
    .getByRole('button', { name, exact: true });
const at = (hour: number, minute = 0, second = 0) =>
  new Date(2026, 5, 1, hour, minute, second);
const save = (page: Page, key: string, value: unknown) =>
  page.addInitScript(
    ([key, value]) => localStorage.setItem(key, value),
    ['portfolio.' + key, JSON.stringify(value)],
  );

const looks = {
  light: ['light', 'rgb(174, 206, 214)', 'light', '#fffdf4'],
  dark: ['dark', 'rgb(32, 62, 85)', 'dark', '#212f3c'],
};
const look = (page: Page) =>
  page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    return [
      document.querySelector('.desk')?.getAttribute('data-theme'),
      root.backgroundColor,
      root.colorScheme,
      document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!
        .content,
    ];
  });

test('with nothing saved, the theme follows the hours of the office', async ({
  page,
}) => {
  for (const [hour, minute, theme] of [
    [4, 59, 'dark'],
    [5, 0, 'light'],
    [16, 59, 'light'],
    [17, 0, 'dark'],
    [23, 0, 'dark'],
  ] as const) {
    await page.clock.setFixedTime(at(hour, minute));
    await page.goto('/desktop.html');
    await expect(icon(page, 'Settings')).toBeVisible();
    expect(await look(page), hour + ':' + minute).toEqual(looks[theme]);
  }
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test('the office leads to a matching desktop, whatever light it previewed', async ({
  page,
}) => {
  for (const [hour, period, preview, theme] of [
    [22, 'night', 'Afternoon', 'dark'],
    [10, 'morning', 'Night', 'light'],
  ] as const) {
    await page.clock.setFixedTime(at(hour));
    await page.goto('/');
    await expect(page.locator('body')).toHaveAttribute('data-time', period);
    await button(page, 'Room settings').click();
    await button(page, preview).click();
    await button(page, 'Start computer').click();
    // The second visit skips the guest screen.
    if (theme === 'dark')
      await page.getByRole('link', { name: 'Continue as guest' }).click();
    await expect(page).toHaveURL('/desktop.html');
    await expect(icon(page, 'Settings')).toBeVisible();
    expect(await look(page)).toEqual(looks[theme]);
  }
});

for (const [key, saved, hour] of [
  ['preferences.v1', { theme: 'light', reduceMotion: false }, 22],
  ['preferences.v1', { theme: 'dark', reduceMotion: false }, 10],
  [
    'preferences.v2',
    { theme: 'light', reduceMotion: false, layout: 'tiled' },
    22,
  ],
  [
    'preferences.v2',
    { theme: 'dark', reduceMotion: false, layout: 'floating' },
    10,
  ],
] as const)
  test(`a ${saved.theme} choice saved in ${key} wins over the clock`, async ({
    page,
  }) => {
    await save(page, key, saved);
    await page.clock.install({ time: at(hour) });
    await page.goto('/desktop.html');
    await expect(icon(page, 'Settings')).toBeVisible();
    expect(await look(page)).toEqual(looks[saved.theme]);
    await page.clock.setSystemTime(at(hour === 22 ? 10 : 22));
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    expect(await look(page)).toEqual(looks[saved.theme]);
    await button(page, 'View').click();
    await expect(
      button(page, saved.theme === 'light' ? 'Light' : 'Dark'),
    ).toHaveAttribute('aria-pressed', 'true');
  });

test('Auto changes with the period while the desktop is open', async ({
  page,
}) => {
  await page.clock.install({ time: at(16, 59) });
  await page.addInitScript(() => {
    const { setTimeout } = window;
    const waits: number[] = [];
    Object.assign(window, { waits });
    window.setTimeout = ((handler: () => void, wait = 0) => {
      waits.push(wait);
      return setTimeout(handler, wait);
    }) as typeof window.setTimeout;
  });
  await page.clock.pauseAt(at(16, 59, 30));
  await page.goto('/desktop.html');
  await expect(icon(page, 'Settings')).toBeVisible();
  expect(await look(page)).toEqual(looks.light);
  await page.clock.fastForward(30_000);
  await expect.poll(() => look(page)).toEqual(looks.dark);
  // One wait until 8 PM. Nothing checks the clock in between.
  expect(
    await page.evaluate(() => (window as unknown as { waits: number[] }).waits),
  ).toContain(3 * 60 * 60 * 1000);
  // A computer that slept through the boundary catches up on return.
  await page.clock.setSystemTime(at(9));
  await page.evaluate(() =>
    document.dispatchEvent(new Event('visibilitychange')),
  );
  await expect.poll(() => look(page)).toEqual(looks.light);
});

for (const [name, hour, theme] of [
  ['night', 22, 'dark'],
  ['day', 10, 'light'],
] as const)
  test(`no frame shows the wrong theme on a slow ${name} start`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    // A fake clock would hide the browser's own paint timing.
    await page.addInitScript((hour) => {
      Date.prototype.getHours = () => hour;
      const frames = new Set<string>();
      Object.assign(window, { frames });
      const record = () => {
        const root = document.documentElement;
        const shown = [root, document.querySelector('#root > main')]
          .filter((element) => element !== null)
          .map((element) => getComputedStyle(element).backgroundColor);
        frames.add(
          [
            ...new Set(shown),
            getComputedStyle(root).colorScheme,
            document.querySelector<HTMLMetaElement>('meta[name=theme-color]')
              ?.content,
          ].join(' '),
        );
        requestAnimationFrame(record);
      };
      requestAnimationFrame(record);
    }, hour);
    const themeScript = page.waitForResponse('**/assets/first-paint-*.js');
    await page.route('**/assets/first-paint-*.js', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 400));
      await route.continue();
    });
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route('**/assets/desktop-*.js', async (route) => {
      await held;
      await route.continue();
    });
    await page.goto('/desktop.html', { waitUntil: 'commit' });
    await themeScript;

    const [, background, scheme, bars] = looks[theme];
    await expect(page.locator('.desktop-fallback')).toHaveCSS(
      'background-color',
      background,
    );
    // Painting waits for the script, which arrives late here on purpose.
    const paint = () =>
      page.evaluate(() => {
        const [script] = performance
          .getEntriesByType('resource')
          .filter(({ name }) => name.includes('/first-paint-'));
        return (
          (performance.getEntriesByName('first-paint')[0]?.startTime ?? 0) -
          (script as PerformanceResourceTiming).responseEnd
        );
      });
    await expect.poll(paint).toBeGreaterThan(0);
    release();
    await expect(icon(page, 'Settings')).toBeVisible();
    expect(
      await page.evaluate(() => [
        ...(window as unknown as { frames: Set<string> }).frames,
      ]),
    ).toEqual([[background, scheme, bars].join(' ')]);
  });

test('theme and layout each change in two clicks from the menu bar', async ({
  page,
}) => {
  await page.clock.setFixedTime(at(10));
  await page.goto('/desktop.html');
  const desk = page.locator('.desk');
  await button(page, 'View').click();
  const group = (name: string) => page.getByRole('group', { name });
  await expect(
    group('Appearance').getByRole('button', { pressed: true }),
  ).toHaveText('Auto');
  await expect(
    group('Windows').getByRole('button', { pressed: true }),
  ).toHaveText('Floating');
  await button(page, 'Dark').click();
  await expect(desk).toHaveAttribute('data-theme', 'dark');
  await expect(button(page, 'View')).toBeFocused();

  await button(page, 'View').click();
  await button(page, 'Tiled').click();
  await icon(page, 'Settings').click();
  await button(page, 'Open Terminal').click();
  await expect(button(page, 'Move Settings')).toHaveCount(0);
  await expect(page.getByLabel('Theme')).toHaveValue('dark');
  await expect(page.getByLabel('Window layout')).toHaveValue('tiled');

  // Phones show one app at a time, so only the theme is offered.
  await page.setViewportSize({ width: 320, height: 640 });
  await button(page, 'View').click();
  await expect(group('Windows')).toHaveCount(0);
  for (const option of await group('Appearance').getByRole('button').all())
    expect((await option.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await button(page, 'Auto').click();
  await expect(desk).toHaveAttribute('data-theme', 'light');
  expect(
    await page.evaluate(() =>
      JSON.parse(localStorage.getItem('portfolio.preferences.v2')!),
    ),
  ).toEqual({ theme: 'auto', layout: 'tiled', reduceMotion: false });
});

test('Settings are grouped by appearance, wallpaper, windows and data', async ({
  page,
}) => {
  await page.goto('/desktop.html');
  await icon(page, 'Settings').click();
  await expect(page.locator('.desk-settings').getByRole('heading')).toHaveText([
    'Appearance',
    'Wallpaper',
    'Windows',
    'Data',
  ]);
  await expect(
    page.getByRole('region', { name: 'Appearance' }).getByLabel('Theme'),
  ).toHaveValue('auto');
  await expect(
    page
      .getByRole('region', { name: 'Windows' })
      .getByLabel('Desktop window layout'),
  ).toHaveValue('floating');
  await expect(
    page
      .getByRole('region', { name: 'Data' })
      .getByRole('button', { name: 'Reset this desktop…' }),
  ).toBeVisible();
});

const stored = (page: Page) =>
  page.evaluate(() => Object.fromEntries(Object.entries(localStorage).sort()));

test('one confirmed reset returns the desktop to its first visit, and Cancel changes nothing', async ({
  page,
}) => {
  await page.clock.setFixedTime(at(10));
  await page.goto('/desktop.html');
  await page.evaluate(() => {
    for (const [key, value] of [
      ['preferences.v1', '{"theme":"dark","reduceMotion":true}'],
      [
        'preferences.v2',
        '{"theme":"dark","reduceMotion":true,"layout":"floating"}',
      ],
      ['geometry.v1.settings', '{"x":300,"y":90,"width":430,"height":400}'],
      ['wallpaper.view.v1', '"gradient"'],
      ['terminal.theme.v1', 'paper'],
      ['terminal.voice.v1', 'off'],
      ['terminal.discovery.v1', '{"damaged":true}'],
      ['office.view.v1', '"2d"'],
      ['office.guest.v1', 'true'],
    ])
      localStorage.setItem('portfolio.' + key, value);
    localStorage.setItem('unrelated', 'kept');
  });
  await page.reload();
  await icon(page, 'Settings').click();
  await button(page, 'Open Terminal').click();
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  await input.fill('whoami');
  await input.press('Enter');
  await expect(page.getByRole('log')).toContainText('Front-end engineer');
  await button(page, 'Focus Settings').click();
  const before = await stored(page);
  expect(Object.keys(before)).toContain('portfolio.terminal.history.v1');

  let prompts = 0;
  page.on('dialog', (dialog) => {
    prompts++;
    void dialog.dismiss();
  });
  const reset = button(page, 'Reset this desktop…');
  const dialog = page.getByRole('dialog', { name: 'Reset this desktop?' });
  for (const leave of ['Escape', 'Cancel']) {
    await reset.press('Enter');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('listitem')).toHaveText([
      'Theme, wallpaper, motion and window layout',
      'Window sizes and positions',
      'Terminal history, colors, sound and discoveries',
      'Files saved in this browser',
    ]);
    // The safe choice has focus, and the desktop behind it is out of reach.
    const cancel = dialog.getByRole('button', { name: 'Cancel' });
    await expect(cancel).toBeFocused();
    await page
      .locator('#switch-terminal')
      .evaluate((element) => element.focus());
    await expect(cancel).toBeFocused();
    if (leave === 'Escape') await page.keyboard.press('Escape');
    else await cancel.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(reset).toBeFocused();
    await expect(page.getByRole('log')).toContainText('Front-end engineer');
    expect(await stored(page)).toEqual(before);
  }

  await reset.press('Enter');
  await dialog.getByRole('button', { name: 'Reset' }).click();
  await expect(page.getByRole('status')).toContainText(['Desktop reset.']);
  await expect(page.getByText('No open windows')).toBeVisible();
  await expect(icon(page, 'Settings')).toBeFocused();
  expect(prompts).toBe(0);
  const office = {
    'portfolio.office.guest.v1': 'true',
    'portfolio.office.view.v1': '"2d"',
    unrelated: 'kept',
  };
  expect(await stored(page)).toEqual(office);

  // The same page behaves like a first visit, and so does the next one.
  for (const fresh of [false, true]) {
    if (fresh) await page.goto('/desktop.html');
    await expect(icon(page, 'Settings')).toBeVisible();
    expect(await look(page)).toEqual(looks.light);
    await icon(page, 'Settings').click();
    await expect(page.getByText('Desktop reset.')).toHaveCount(0);
    await expect(page.getByLabel('Theme')).toHaveValue('auto');
    await expect(page.getByLabel('Style')).toHaveValue('3d');
    await expect(page.getByLabel('Motion')).toHaveValue('system');
    expect(
      (await page
        .getByRole('region', { name: 'Settings window' })
        .boundingBox())!.x,
    ).toBe(45);
    await button(page, 'Open Terminal').click();
    await expect(page.getByRole('log')).toBeEmpty();
    await expect(page.locator('.terminal')).not.toHaveAttribute(
      'data-theme',
      'paper',
    );
    await input.press('ArrowUp');
    await expect(input).toHaveValue('');
    expect(await stored(page)).toEqual(office);
  }
});

test('a phone reset returns to the launcher without an extra Back step', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('/about/');
  await page.goto('/desktop.html');
  await icon(page, 'Settings').click();
  await button(page, 'Reset this desktop…').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeInViewport({ ratio: 1 });
  await dialog.getByRole('button', { name: 'Reset' }).click();
  await expect(page.getByText('Desktop reset.')).toBeVisible();
  await expect(icon(page, 'Settings')).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL('/about/');
});

for (const blocked of ['localStorage', 'indexedDB'] as const)
  test(`a reset says so when ${blocked} keeps the saved data`, async ({
    page,
  }) => {
    await page.addInitScript((blocked) => {
      if (blocked === 'localStorage')
        Storage.prototype.removeItem = () => {
          throw new DOMException('Blocked', 'SecurityError');
        };
      else
        Object.defineProperty(window, 'indexedDB', {
          get() {
            throw new DOMException('Blocked', 'SecurityError');
          },
        });
    }, blocked);
    await save(page, 'preferences.v2', {
      theme: 'dark',
      reduceMotion: true,
      layout: 'floating',
    });
    await page.goto('/desktop.html');
    await icon(page, 'Settings').click();
    await button(page, 'Reset this desktop…').click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Reset' })
      .click();
    await expect(
      page.getByText('Some saved data could not be cleared.'),
    ).toBeVisible();
    await expect(page.getByText('Desktop reset.')).toHaveCount(0);
  });

test('two tabs keep each other’s choices', async ({ page, context }) => {
  await page.clock.setFixedTime(at(10));
  await page.goto('/desktop.html#app=settings');
  await expect(page.getByLabel('Theme')).toHaveValue('auto');
  const other = await context.newPage();
  await other.clock.setFixedTime(at(10));
  await other.goto('/desktop.html#app=settings');
  await other.getByLabel('Theme').selectOption('dark');
  // The first tab follows, and changing its layout keeps the theme.
  await expect(page.locator('.desk')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByLabel('Theme')).toHaveValue('dark');
  await page.getByLabel('Window layout').selectOption('tiled');
  await expect(other.getByLabel('Window layout')).toHaveValue('tiled');
  const saved = () =>
    page.evaluate(() =>
      JSON.parse(localStorage.getItem('portfolio.preferences.v2')!),
    );
  expect(await saved()).toEqual({
    theme: 'dark',
    layout: 'tiled',
    reduceMotion: false,
  });
  // The saved choice decides even before a tab has heard of it.
  await page.evaluate(() => {
    const key = 'portfolio.preferences.v2';
    localStorage.setItem(
      key,
      localStorage.getItem(key)!.replace('dark', 'light'),
    );
  });
  await page.getByLabel('Motion').selectOption('reduce');
  expect(await saved()).toEqual({
    theme: 'light',
    layout: 'tiled',
    reduceMotion: true,
    animate: false,
  });

  // A position saved by the other tab is used the next time the app opens.
  for (const tab of [page, other]) {
    await tab.getByLabel('Window layout').selectOption('floating');
    await button(tab, 'Move Settings').press('ArrowRight');
  }
  await button(other, 'Move Settings').press('ArrowRight');
  const moved = await other.locator('#window-settings').boundingBox();
  await button(page, 'Close Settings').click();
  await icon(page, 'Settings').click();
  await expect
    .poll(() => page.locator('#window-settings').boundingBox())
    .toEqual(moved);
});
