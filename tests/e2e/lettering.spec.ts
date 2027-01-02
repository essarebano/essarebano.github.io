import { expect, test, type Locator, type Page } from '@playwright/test';

const pages = ['/about/', '/projects/', '/projects/portfolio-os/', '/resume/'];

/** Each visible text in the pixel font, with its size and letter spacing. */
const lettering = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('body *')]
      .filter(
        (el) =>
          el.checkVisibility() &&
          [...el.childNodes].some(
            (node) => node.nodeType === 3 && node.textContent!.trim(),
          ),
      )
      .map((el) => ({ el, style: getComputedStyle(el) }))
      .filter(({ style }) => /Jersey|Pixelify/.test(style.fontFamily))
      .map(({ el, style }) => ({
        text: el.textContent!.trim().slice(0, 40),
        family: style.fontFamily.split(',')[0].replaceAll('"', ''),
        size: parseFloat(style.fontSize),
        spacing: parseFloat(style.letterSpacing) || 0,
      })),
  );

/** One design pixel is a sixteenth of the size, so it must divide evenly. */
async function expectSharp(page: Page, state: string) {
  const found = await lettering(page);
  expect(found.length, state).toBeGreaterThan(0);
  expect(
    found.filter(
      ({ family, size, spacing }) =>
        family !== 'Jersey Grid' || size % 16 || spacing % 1,
    ),
    state,
  ).toEqual([]);
}

test('page titles and labels use the pixel lettering at sharp sizes', async ({
  page,
}) => {
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of pages) {
      await page.goto(path);
      await expectSharp(page, path + ' at ' + width);
      const names = (await lettering(page)).map(({ text }) => text);
      for (const heading of await page.locator('h1, h2').allTextContents())
        expect(names).toContain(heading);
    }
  }
});

test('the desktop uses it for titles, menus, icons and buttons', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/desktop.html');
    const icons = page.getByRole('navigation', { name: 'Applications' });
    await expect(icons).toBeVisible();
    await expectSharp(page, 'launcher at ' + width);
    for (const app of [
      'Settings',
      'Architecture',
      'Projects',
      'File explorer',
      'Text editor',
    ]) {
      await page.goto('/desktop.html');
      await icons.getByRole('button', { name: app }).click();
      const content = page
        .getByRole('region', { name: app + ' window' })
        .locator('.desk-content');
      // Headings, or the main button in an app that has none.
      const title = content
        .getByRole('heading')
        .or(content.getByText('Save', { exact: true }))
        .or(content.getByText('New file', { exact: true }))
        .first();
      await expect(title).toBeVisible();
      await page.getByRole('button', { name: 'View', exact: true }).click();
      await expectSharp(page, app + ' at ' + width);
      const names = (await lettering(page)).map(({ text }) => text);
      // A phone puts Home in the menu bar while an app is open.
      const bar = width < 600 ? 'Home' : 'Portfolio';
      expect(names).toEqual(expect.arrayContaining([app, bar, 'Dark']));
      expect(names).toContain(await title.textContent());
    }
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Commands', exact: true }).click();
    await expect(page.getByRole('listbox')).toBeVisible();
    await expectSharp(page, 'palette at ' + width);
  }
});

test('the office, login and Terminal use it at sharp sizes too', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [320, 568],
    [740, 360],
  ]) {
    const at = ` at ${width}x${height}`;
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.locator('#enter')).toBeVisible();
    await expectSharp(page, 'office' + at);
    await page.locator('#time').click();
    await expectSharp(page, 'room settings' + at);
    await page.locator('#time').click();
    // Keyboard visitors reach the same note a click opens.
    await page.locator('[data-object=board]').first().press('Enter');
    await expect(page.locator('#detail strong')).toBeVisible();
    await expectSharp(page, 'note' + at);
    // Reading text is not lettering.
    expect(
      await page
        .locator('#detail p')
        .evaluate((el) => getComputedStyle(el).fontFamily),
    ).toContain('system-ui');
    await page.keyboard.press('Escape');
    await page.locator('#enter').click();
    await expect(page.locator('#loginButton')).toBeVisible();
    await expectSharp(page, 'login' + at);
    const words = (await lettering(page)).map(({ text }) => text);
    expect(words).toEqual(
      expect.arrayContaining(['Essa’s desktop', 'Guest', 'Back to office']),
    );
    await page.goto('/terminal.html');
    await expect(page.locator('.masthead')).toBeVisible();
    await expectSharp(page, 'Terminal' + at);
    await page.goto('about:blank');
  }
});

test('lettering drawn over the scenery keeps its contrast', async ({
  page,
  context,
}) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // A page without a policy that forbids reading the pictures back.
  const lab = await context.newPage();
  const contrast = async (target: Locator) => {
    const color = await target.evaluate((el) => {
      const { color } = getComputedStyle(el);
      el.style.visibility = 'hidden';
      return color.match(/\d+/g)!.slice(0, 3).map(Number);
    });
    // Stars land anywhere. Two large ones behind a short line would count.
    await page.evaluate(() => {
      for (const stars of document.querySelectorAll<HTMLElement>('#sky div'))
        stars.style.visibility = 'hidden';
    });
    const shot = await page.screenshot({ clip: (await target.boundingBox())! });
    await target.evaluate((el) => (el.style.visibility = ''));
    return lab.evaluate(
      async ([png, color]) => {
        const reply = await fetch('data:image/png;base64,' + png);
        const image = await createImageBitmap(await reply.blob());
        const pen = new OffscreenCanvas(image.width, image.height).getContext(
          '2d',
        )!;
        pen.drawImage(image, 0, 0);
        const { data } = pen.getImageData(0, 0, image.width, image.height);
        const luminance = (rgb: number[]) => {
          const [r, g, b] = rgb.map((c) =>
            c / 255 <= 0.04045
              ? c / 255 / 12.92
              : ((c / 255 + 0.055) / 1.055) ** 2.4,
          );
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const text = luminance(color);
        const ratios = [];
        for (let i = 0; i < data.length; i += 4) {
          const ground = luminance([data[i], data[i + 1], data[i + 2]]);
          ratios.push(
            (Math.max(text, ground) + 0.05) / (Math.min(text, ground) + 0.05),
          );
        }
        // Birds are a few pixels each, so skip the lowest 2%.
        return ratios.sort((a, b) => a - b)[Math.floor(ratios.length * 0.02)];
      },
      [shot.toString('base64'), color] as const,
    );
  };
  for (const hour of [9, 14, 18, 22]) {
    await page.clock.setFixedTime(new Date(2026, 5, 1, hour));
    await page.goto('/');
    await expect(page.locator('#enter')).toBeVisible();
    for (const part of ['.brand', '.hint > div'])
      expect(
        await contrast(page.locator(part)),
        `${part} at ${hour}:00`,
      ).toBeGreaterThanOrEqual(4.5);
    await page.locator('#enter').click();
    await expect(page.locator('#loginButton')).toBeVisible();
    // Let the login screen fade in.
    await page.waitForFunction(
      () => !document.getAnimations().some((a) => a.playState === 'running'),
    );
    for (const part of ['#date', '#login time'])
      expect(
        await contrast(page.locator(part)),
        `${part} at ${hour}:00`,
      ).toBeGreaterThanOrEqual(4.5);
    await page.goto('about:blank');
  }
});

test('Terminal keeps its colors inside its frame, under the site header', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const color = (selector: string) =>
    page
      .locator(selector)
      .evaluate((el) => getComputedStyle(el).backgroundColor);
  for (const [colorScheme, paper] of [
    ['light', 'rgb(255, 253, 244)'],
    ['dark', 'rgb(33, 47, 60)'],
  ] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.goto('/terminal.html');
    await expect(page.locator('.masthead')).toHaveCSS(
      'background-color',
      paper,
    );
    expect(await color('.window')).toBe('rgb(40, 42, 54)');
    await expect(page.locator('.masthead img')).toHaveAttribute(
      'src',
      '/favicon.svg',
    );
  }
  // Every link stays on screen on the narrowest phone.
  await page.setViewportSize({ width: 320, height: 568 });
  for (const link of await page.locator('.masthead a').all()) {
    const box = (await link.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
});

// The system font is a little wider or narrower on every device.
for (const adjust of [92, 94, 95])
  test(`late lettering moves nothing on the page after a ${adjust}% system font`, async ({
    page,
  }) => {
    test.slow();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route('**/*.css', async (route) => {
      const response = await route.fetch();
      const css = await response.text();
      await route.fulfill({
        response,
        body: css.replace(/size-adjust:\s*94%/, `size-adjust: ${adjust}%`),
      });
    });
    // The widest time in the system font.
    await page.clock.setFixedTime(new Date(2026, 5, 1, 12, 0));
    let deliver = () => {};
    await page.route('**/jersey-10-latin.woff2', async (route) => {
      await new Promise<void>((resolve) => (deliver = resolve));
      await route.continue();
    });
    const font = () =>
      page.evaluate(
        () =>
          [...document.fonts].find((face) =>
            face.family.includes('Jersey Grid'),
          )?.status,
      );
    const boxes = () =>
      page.evaluate(() =>
        [
          ...document.querySelectorAll(
            'main, header, footer, h1, h2, p, nav a, button',
          ),
        ].map((el) => {
          const box = el.getBoundingClientRect();
          return [box.top, box.height];
        }),
      );
    for (const width of [1440, 480, 412, 390, 360, 320])
      for (const path of [
        ...pages,
        '/',
        '/desktop.html',
        '/terminal.html',
        '/race.html',
      ]) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(path, { waitUntil: 'commit' });
        await expect.poll(font).toBe('loading');
        // Text already shows in the system font.
        await expect(
          path === '/'
            ? page.locator('#enter')
            : page.getByRole('heading', { level: 1 }).first(),
        ).toBeVisible();
        await page.waitForFunction(() => document.readyState !== 'loading');
        if (path === '/desktop.html')
          await expect(page.locator('.desk-launcher')).toBeVisible();
        // Its start screen has a heading too, until the script arrives.
        if (path === '/terminal.html')
          await expect(page.locator('.masthead')).toBeVisible();
        const before = await boxes();
        deliver();
        await expect.poll(font).toBe('loaded');
        expect(await boxes(), path + ' at ' + width).toEqual(before);
      }
  });

test('the missing page draws its lettering, because its policy allows no font', async ({
  page,
}) => {
  const refused: string[] = [];
  const asked: string[] = [];
  page.on('request', (request) => asked.push(request.url()));
  await page.exposeFunction('refuse', (kind: string) => refused.push(kind));
  await page.addInitScript(() =>
    document.addEventListener('securitypolicyviolation', (event) =>
      (window as unknown as { refuse: (kind: string) => void }).refuse(
        event.effectiveDirective,
      ),
    ),
  );
  page.on('console', (message) => {
    if (/font/i.test(message.text())) refused.push(message.text());
  });
  await page.goto('/missing');
  // Asking for any lettering here would be refused, so no face is declared.
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.size)).toBe(0);
  await page.waitForLoadState('networkidle');
  expect(refused.filter((kind) => /font|style/.test(kind))).toEqual([]);
  expect(asked.filter((url) => url.includes('/fonts/'))).toEqual([]);
  await expect(
    page.getByRole('banner').getByRole('img', { name: 'Essa’s desktop' }),
  ).toBeVisible();
  expect(await lettering(page)).toEqual([]);
  const icon = await (await page.request.get('/favicon.svg')).text();
  const shapes = (svg: string) => svg.match(/ d="[^"]+"/g);
  expect(
    shapes(await page.locator('.logo').evaluate((el) => el.outerHTML)),
  ).toEqual(shapes(icon));
});
