import { expect, test, type Page } from '@playwright/test';
import { closeControl } from './close-app';

test.use({ hasTouch: true, isMobile: true, reducedMotion: 'reduce' });

const apps = {
  profile: 'Profile',
  projects: 'Projects',
  terminal: 'Terminal',
  architecture: 'Architecture',
  files: 'File explorer',
  editor: 'Text editor',
  settings: 'Settings',
};
const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });
const command = (page: Page) =>
  page.getByRole('textbox', { name: 'Terminal command' });
const bar = (page: Page) => page.locator('.desk-menu');

async function open(page: Page, id: string, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.goto('/desktop.html');
  await page.locator('#launch-' + id).tap();
  await expect(page.locator(`#window-${id} .app-loading`)).toHaveCount(0);
}

/** Playwright has no on-screen keyboard, so shrink what one would leave. */
const keyboard = (page: Page, height?: number) =>
  page.evaluate((height) => {
    const viewport = window.visualViewport!;
    if (height)
      Object.defineProperty(viewport, 'height', {
        value: height,
        configurable: true,
      });
    else Reflect.deleteProperty(viewport, 'height');
    viewport.dispatchEvent(new Event('resize'));
  }, height);

for (const [width, height] of [
  [390, 664],
  [750, 340],
  [320, 568],
])
  test(`every app has one bar with one way out at ${width}×${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/desktop.html');
    for (const [id, title] of Object.entries(apps)) {
      await page.locator('#launch-' + id).tap();
      const app = (await page
        .locator(`#window-${id} .desk-content`)
        .boundingBox())!;
      expect(app.y, title).toBeLessThanOrEqual(56);
      expect((await bar(page).boundingBox())!.height).toBeLessThanOrEqual(56);
      expect(app).toMatchObject({ x: 0, width });

      // Home, the app's menu, View and Commands, side by side.
      let edge = 0;
      for (const name of ['Home', title + ' menu', 'View', 'Commands']) {
        const control = bar(page).getByRole('button', { name, exact: true });
        const box = (await control.boundingBox())!;
        expect(box.x, name).toBeGreaterThanOrEqual(edge);
        edge = box.x + box.width;
      }
      expect(edge).toBeLessThanOrEqual(width);
      expect(
        await page.locator('html').evaluate((el) => el.scrollWidth),
        title,
      ).toBe(width);
      await expect(button(page, 'Close ' + title)).toHaveCount(0);
      await expect(button(page, 'Portfolio')).toHaveCount(0);

      await button(page, 'Home').tap();
      await expect(page.locator('#launch-' + id)).toBeFocused();
    }
  });

for (const [width, height] of [
  [390, 664],
  [750, 340],
])
  test(`a reply stays beside the prompt above a keyboard at ${width}×${height}`, async ({
    page,
  }) => {
    await open(page, 'terminal', width, height);
    await command(page).tap();
    await keyboard(page, 150);
    await expect(page.locator('.desk')).toHaveCSS('height', '150px');
    const visibleLines = () =>
      page.evaluate(() => {
        const pane = document
          .querySelector('.terminal')!
          .getBoundingClientRect();
        const prompt = document
          .querySelector('.command-line')!
          .getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(
          [...document.querySelectorAll('.transcript .output')].at(-1)!,
        );
        const lines = [...range.getClientRects()].filter(
          (line) =>
            line.height > 0 &&
            line.top >= pane.top &&
            line.bottom <= Math.min(prompt.top, 150) + 1,
        );
        return new Set(lines.map((line) => Math.round(line.bottom))).size;
      });
    for (const line of ['projects', 'help']) {
      await command(page).fill(line);
      await button(page, 'Run').tap();
      await expect.poll(visibleLines, line).toBeGreaterThanOrEqual(2);
      const prompt = (await command(page).boundingBox())!;
      expect(prompt.y + prompt.height).toBeLessThanOrEqual(150);
      expect(prompt.height).toBeGreaterThanOrEqual(44);
      await expect(command(page)).toBeInViewport({ ratio: 1 });
      await expect(button(page, 'Run')).toBeInViewport({ ratio: 1 });
    }
    // Closing the keyboard brings back the choices and keeps the prompt.
    await keyboard(page);
    await expect(
      page.getByRole('complementary', { name: 'Commands' }),
    ).toBeVisible();
    await expect(command(page)).toBeInViewport({ ratio: 1 });
  });

for (const [width, height] of [
  [320, 568],
  [390, 664],
  [750, 340],
  [844, 390],
])
  test(`Terminal opens with its greeting and prompt at ${width}×${height}`, async ({
    page,
  }) => {
    // Pause is only there while the globe turns.
    await page.addInitScript(() =>
      sessionStorage.setItem('portfolio.boot.v1', 'done'),
    );
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await open(page, 'terminal', width, height);
    const greeting = [
      page.getByText('Welcome to my terminal.'),
      page.getByText('I’m Essa, a software engineer.'),
      page.getByText('to see commands, or ask a question.'),
    ];
    for (const part of [
      ...greeting,
      command(page),
      button(page, 'Run'),
      page.locator('.welcome .globe'),
    ])
      await expect(part).toBeInViewport({ ratio: 1 });
    expect(await page.locator('.terminal').evaluate((el) => el.scrollTop)).toBe(
      0,
    );
    // The opening motion scales everything for a moment.
    await expect(page.locator('#window-terminal')).toHaveCSS(
      'transform',
      'none',
    );
    const globe = (await page.locator('.welcome .globe').boundingBox())!;
    expect(globe.height).toBeLessThanOrEqual(height * 0.42);
    // On a narrow screen Pause has its own place, clear of the words and globe.
    if (width < 600) {
      expect(globe.height).toBeLessThanOrEqual(height * 0.25);
      const pause = (await button(page, 'Pause the globe').boundingBox())!;
      const intro = (await greeting[1].boundingBox())!;
      expect(Math.min(pause.width, pause.height)).toBeGreaterThanOrEqual(44);
      expect(pause.x).toBeGreaterThanOrEqual(globe.x + globe.width);
      expect(pause.y).toBeGreaterThanOrEqual(intro.y + intro.height - 1);
    }
    // The answers recruiters want come first in the strip.
    const strip = page.getByRole('complementary', { name: 'Commands' });
    for (const name of ['projects', 'experience', 'resume'])
      await expect(strip.getByRole('button', { name })).toBeInViewport({
        ratio: 1,
      });
    if (width >= 390)
      await expect(
        strip.getByRole('button', { name: 'contact' }),
      ).toBeInViewport({ ratio: 1 });
    // Tab and the arrows wait for the keyboard they stand in for.
    const keys = page.getByRole('group', { name: 'Terminal keys' });
    await expect(keys).toBeHidden();
    await command(page).tap();
    await keyboard(page, 300);
    await expect(keys).toBeVisible();
  });

test('the app menu closes an app for good, and Home only hides it', async ({
  page,
}) => {
  await page.goto('/about/');
  await open(page, 'terminal', 390, 664);
  await command(page).fill('unsent');
  await button(page, 'Home').tap();
  await page.locator('#launch-terminal').tap();
  await expect(command(page)).toHaveValue('unsent');
  await (await closeControl(page, 'Terminal')).tap();
  await expect(page.locator('#window-terminal')).toHaveCount(0);
  await expect(page.locator('#launch-terminal')).toBeFocused();
  await expect(page.getByText('No open windows')).toBeAttached();
  await page.locator('#launch-terminal').tap();
  await expect(command(page)).toHaveValue('');

  // Closing leaves no extra step behind for Back.
  await (await closeControl(page, 'Terminal')).tap();
  await expect(page.locator('#launch-terminal')).toBeFocused();
  await expect
    .poll(() => page.evaluate(() => history.state?.portfolioApp || null))
    .toBeNull();
  await page.goBack();
  await expect(page).toHaveURL('/about/');
});

test('closing unsaved text from the app menu asks first', async ({ page }) => {
  await open(page, 'editor', 320, 568);
  const text = page.getByRole('textbox', { name: 'Content' });
  await text.fill('draft');
  const dialog = page.getByRole('dialog', { name: 'Discard unsaved changes?' });
  await (await closeControl(page, 'Text editor')).tap();
  await expect(dialog).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(button(page, 'Text editor menu')).toBeFocused();
  await expect(text).toHaveValue('draft');
  await (await closeControl(page, 'Text editor')).tap();
  await button(page, 'Discard changes').tap();
  await expect(page.locator('#window-editor')).toHaveCount(0);
  await expect(page.locator('#launch-editor')).toBeFocused();
});

for (const [from, to] of [
  [390, 1200],
  [1200, 390],
])
  test(`rotating from ${from}px while unsaved text is in question keeps the keyboard in the editor`, async ({
    page,
  }) => {
    await open(page, 'editor', from, 800);
    await page.getByRole('textbox', { name: 'Content' }).fill('draft');
    await (await closeControl(page, 'Text editor')).tap();
    const dialog = page.getByRole('dialog', {
      name: 'Discard unsaved changes?',
    });
    await expect(dialog).toBeVisible();
    await page.setViewportSize({ width: to, height: 800 });
    await expect(button(page, 'Home')).toHaveCount(to < 900 ? 1 : 0);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(page.locator('#window-editor')).toBeFocused();
  });

test('the desktop works in a browser that cannot check visibility', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Reflect.deleteProperty(Element.prototype, 'checkVisibility'),
  );
  // Both a keyboard and a rotation move between the two layouts.
  await open(page, 'terminal', 1024, 700);
  await command(page).tap();
  await keyboard(page, 350);
  await expect(command(page)).toBeFocused();
  await keyboard(page);
  await page.setViewportSize({ width: 390, height: 664 });
  await expect(button(page, 'Home')).toBeVisible();
  await expect(command(page)).toBeVisible();
});

test('Terminal keeps its choices on a short screen with large text', async ({
  page,
  context,
}) => {
  const device = await context.newCDPSession(page);
  await device.send('Page.setFontSizes', {
    fontSizes: { standard: 20, fixed: 20 },
  });
  await open(page, 'terminal', 750, 340);
  await command(page).fill('nonsense');
  await button(page, 'Run').tap();
  await expect(button(page, 'See all commands')).toBeVisible();
});

test('Hammy can be muted and closed above a phone keyboard', async ({
  page,
}) => {
  await open(page, 'terminal', 375, 548);
  await command(page).fill('cat /portfolio/Projects/.postcard');
  await button(page, 'Run').tap();
  await button(page, 'Open Hammy').tap();
  const scene = page.locator('.companion-panel .scene');
  await expect(scene).toBeVisible();
  await command(page).tap();
  await keyboard(page, 290);
  await expect(scene).toBeHidden();
  const mute = button(page, 'Mute Hammy');
  await expect(mute).toBeInViewport({ ratio: 1 });
  await expect(command(page)).toBeInViewport({ ratio: 1 });
  // The end of his reply matters more than his picture.
  for (const height of [330, 400, 430]) {
    await keyboard(page, height);
    await command(page).fill('hello');
    await command(page).press('Enter');
    await expect(command(page)).toHaveValue('');
    await expect(
      page.locator('.entry').last().locator('.terminal-answer'),
    ).toBeInViewport({ ratio: 1 });
    await expect(command(page)).toBeInViewport({ ratio: 1 });
  }
  await mute.tap();
  await button(page, 'Turn sound on').waitFor();
  await button(page, 'Close Hammy').tap();
  await expect(button(page, 'Close Hammy')).toHaveCount(0);
});

for (const [width, height, insets] of [
  [390, 844, { top: 47, right: 0, bottom: 34, left: 0 }],
  [844, 390, { top: 0, right: 47, bottom: 21, left: 47 }],
] as const)
  test(`controls are easy to tap and clear of the safe areas at ${width}×${height}`, async ({
    page,
    context,
  }) => {
    test.slow();
    const device = await context.newCDPSession(page);
    await device.send('Emulation.setSafeAreaInsetsOverride', { insets });
    await page.setViewportSize({ width, height });
    await page.goto('/desktop.html');
    const problems = () =>
      page.evaluate(
        ({ insets, width, height }) => {
          const found: string[] = [];
          for (const control of document.querySelectorAll(
            'a, button, input, select, textarea, summary',
          )) {
            // A link inside a sentence may be as tall as its line.
            const inSentence =
              control.matches('a, .link') &&
              getComputedStyle(control).display === 'inline';
            if (
              !control.checkVisibility({ visibilityProperty: true }) ||
              control.closest('[inert]')
            )
              continue;
            const box = (
              control.closest('label') ?? control
            ).getBoundingClientRect();
            const name =
              control.getAttribute('aria-label') ?? control.textContent;
            const at = JSON.stringify([name, box]);
            if (
              !inSentence &&
              !control.closest('.portfolio p') &&
              (box.width < 43.9 || box.height < 43.9)
            )
              found.push('small ' + at);
            // The strip scrolls sideways, so its own edges count below.
            if (
              !control.closest('.shortcuts') &&
              (box.left < insets.left || box.right > width - insets.right)
            )
              found.push('side ' + at);
            if (
              control.closest('.desk-menu, .desk-status, .shortcuts') &&
              (box.top < insets.top || box.bottom > height - insets.bottom)
            )
              found.push('end ' + at);
          }
          for (const strip of document.querySelectorAll('.shortcuts')) {
            if (!strip.checkVisibility()) continue;
            const box = strip.getBoundingClientRect();
            if (box.left < insets.left || box.right > width - insets.right)
              found.push('strip');
          }
          return found;
        },
        { insets, width, height },
      );
    expect(await problems(), 'launcher').toEqual([]);
    for (const [id, title] of Object.entries(apps)) {
      await page.locator('#launch-' + id).tap();
      await expect(page.locator(`#window-${id} .app-loading`)).toHaveCount(0);
      expect(await problems(), title).toEqual([]);
      for (const menu of [title + ' menu', 'View']) {
        await button(page, menu).tap();
        await expect(page.locator('.menu-panel:popover-open')).toBeVisible();
        expect(await problems(), title + ' ' + menu).toEqual([]);
        await page.keyboard.press('Escape');
      }
      await button(page, 'Home').tap();
    }
  });

test('apps opened full screen spread out once there is room to float', async ({
  page,
}) => {
  await open(page, 'terminal', 390, 664);
  await button(page, 'Home').tap();
  await page.locator('#launch-settings').tap();
  await button(page, 'Home').tap();
  await page.locator('#launch-terminal').tap();
  await page.setViewportSize({ width: 834, height: 1194 });
  await button(page, 'Restore Settings').tap();
  const [terminal, settings] = await Promise.all(
    ['terminal', 'settings'].map((id) =>
      page.locator('#window-' + id).boundingBox(),
    ),
  );
  // The same places as when they open on a screen of this size.
  expect(terminal!.width).toBeGreaterThan(700);
  expect(settings!.width).toBeGreaterThan(700);
  expect(Math.abs(settings!.y - terminal!.y)).toBeGreaterThan(47);
  await expect(button(page, 'Close Terminal')).toBeInViewport({ ratio: 1 });
  await expect(button(page, 'Close Settings')).toBeInViewport({ ratio: 1 });
});

test('an app opened full screen joins the cascade of the others', async ({
  page,
}) => {
  await open(page, 'terminal', 1200, 800);
  await page.setViewportSize({ width: 390, height: 664 });
  await button(page, 'Home').tap();
  await page.locator('#launch-architecture').tap();
  await page.setViewportSize({ width: 1200, height: 800 });
  await button(page, 'Restore Terminal').tap();
  const [terminal, architecture] = await Promise.all(
    ['terminal', 'architecture'].map((id) =>
      page.locator('#window-' + id).boundingBox(),
    ),
  );
  expect(Math.abs(architecture!.y - terminal!.y)).toBeGreaterThan(47);
});

test('rotating with the keyboard on the menu bar moves it into the app', async ({
  page,
}) => {
  await open(page, 'settings', 390, 664);
  await button(page, 'Settings menu').focus();
  await page.setViewportSize({ width: 1200, height: 800 });
  await expect(page.locator('#window-settings')).toBeFocused();
  for (const menu of ['Window', 'Portfolio']) {
    await page.setViewportSize({ width: 1200, height: 800 });
    await button(page, menu).focus();
    await page.setViewportSize({ width: 390, height: 664 });
    await expect(page.locator('#window-settings')).toBeFocused();
  }
});

for (const text of [20, 24, 32])
  test(`every bar fits a phone with ${text}px text`, async ({
    page,
    context,
  }) => {
    test.slow();
    const device = await context.newCDPSession(page);
    await device.send('Page.setFontSizes', {
      fontSizes: { standard: text, fixed: text },
    });
    for (const width of [320, 390, 481, 540]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/desktop.html');
      await expect(page.locator('html')).toHaveCSS('font-size', text + 'px');
      const reachable = async (state: string) => {
        const at = `${state} at ${width}px`;
        expect(
          await page.locator('html').evaluate((el) => el.scrollWidth),
          at,
        ).toBe(width);
        for (const control of await page
          .locator('.desk-menu > button, .desk-status :is(a, button)')
          .filter({ visible: true })
          .all())
          await expect(control, at).toBeInViewport({ ratio: 1 });
      };
      await reachable('launcher');
      for (const [id, title] of Object.entries(apps)) {
        await page.locator('#launch-' + id).tap();
        await expect(page.locator(`#window-${id} .app-loading`)).toHaveCount(0);
        await reachable(title);
        await expect(button(page, 'Commands')).toBeVisible();
        const close = await closeControl(page, title);
        await expect(close).toBeInViewport({ ratio: 1 });
        await page.keyboard.press('Escape');
        await button(page, 'Home').tap();
      }
    }
  });

for (const [width, text] of [
  [390, 24],
  [390, 32],
  [320, 32],
])
  test(`the office buttons stay on a ${width}px screen with ${text}px text`, async ({
    page,
    context,
  }) => {
    const device = await context.newCDPSession(page);
    await device.send('Page.setFontSizes', {
      fontSizes: { standard: text, fixed: text },
    });
    await page.clock.setFixedTime(new Date(2026, 5, 1, 12, 38));
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    expect(
      await page.evaluate(() => getComputedStyle(document.body).fontSize),
    ).toBe(text + 'px');
    const controls = await page
      .locator('header .controls > button')
      .filter({ visible: true })
      .all();
    const name = (await page.locator('header .brand').boundingBox())!;
    // The narrowest phones leave out Full screen.
    expect(controls).toHaveLength(width > 350 ? 4 : 3);
    for (const control of controls) {
      await expect(control).toBeInViewport({ ratio: 1 });
      const box = (await control.boundingBox())!;
      expect(
        box.x >= name.x + name.width || box.y >= name.y + name.height,
      ).toBe(true);
    }
    const look = (await page.locator('#look').boundingBox())!;
    for (const way of await page.locator('#ways > *').all()) {
      await expect(way).toBeInViewport({ ratio: 1 });
      expect((await way.boundingBox())!.y).toBeGreaterThan(
        look.y + look.height,
      );
      // The drawn frame reaches 3 pixels past the button.
      expect(
        await way.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThanOrEqual(3);
    }
    await button(page, 'Room settings').tap();
    const settings = page.locator('#lighting');
    await expect(settings).toBeInViewport({ ratio: 1 });
    const last = (await controls.at(-1)!.boundingBox())!;
    expect((await settings.boundingBox())!.y).toBeGreaterThanOrEqual(
      last.y + last.height,
    );
  });

for (const [width, lettering] of [320, 360, 375, 390, 405].flatMap((width) => [
  [width, 'arrived'] as const,
  [width, 'missing'] as const,
]))
  test(`the office header fits one row of 44px buttons at ${width}px, lettering ${lettering}`, async ({
    page,
  }) => {
    if (lettering === 'missing')
      await page.route('**/jersey-10-latin.woff2', (route) => route.abort());
    // Twelve o’clock is the widest time the clock can show.
    await page.clock.setFixedTime(
      new Date(
        2026,
        5,
        1,
        lettering === 'missing' ? 12 : 0,
        lettering === 'missing' ? 0 : 22,
      ),
    );
    await page.setViewportSize({ width, height: 664 });
    await page.goto('/');
    await expect(button(page, 'Room settings')).toBeVisible();
    const boxes = await page
      .locator('header :is(.brand, .controls > button)')
      .evaluateAll((all) =>
        all
          .filter((el) => el.checkVisibility())
          .map((el) => el.getBoundingClientRect().toJSON()),
      );
    // The narrowest phones leave out Full screen.
    expect(boxes).toHaveLength(width > 350 ? 5 : 4);
    for (const [index, box] of boxes.entries()) {
      expect(box.left).toBeGreaterThanOrEqual(
        index ? boxes[index - 1].right : 0,
      );
      expect(box.right).toBeLessThanOrEqual(width);
      if (index) {
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.top).toBe(boxes[1].top);
      }
    }
  });

test.describe('with a mouse', () => {
  test.use({ hasTouch: false, isMobile: false });

  test('an app opened full screen grows while the browser is dragged wider', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 590, height: 900 });
    await page.goto('/desktop.html');
    await page.locator('#launch-terminal').click();
    for (const width of [610, 900, 1400])
      await page.setViewportSize({ width, height: 900 });
    const terminal = page.locator('#window-terminal');
    await expect
      .poll(async () => (await terminal.boundingBox())!.width)
      .toBeGreaterThan(800);
  });
});

for (const width of [320, 393])
  test(`pages outside the desktop fit a ${width}px screen with 32px text`, async ({
    page,
    context,
  }) => {
    const device = await context.newCDPSession(page);
    await device.send('Page.setFontSizes', {
      fontSizes: { standard: 32, fixed: 32 },
    });
    await page.setViewportSize({ width, height: 700 });
    for (const path of ['/404.html', '/terminal.html']) {
      await page.goto(path);
      // The “Page not found” page uses a font of the device, which can be wide.
      if (path === '/404.html')
        await page.locator('body').evaluate((body) => {
          body.style.letterSpacing = '0.12em';
        });
      expect(
        await page.locator('html').evaluate((el) => el.scrollWidth),
        path,
      ).toBe(width);
    }
    const links = page.getByRole('navigation', { name: 'Terminal links' });
    await expect(links.getByRole('link')).toHaveText([
      'Projects',
      'Desktop',
      'GitHub',
    ]);
    for (const link of await links.getByRole('link').all())
      await expect(link).toBeInViewport({ ratio: 1 });
    await page.goto('/');
    await page.locator('[data-object=cabinet]').press('Enter');
    const cabinet = page.locator('#collection');
    await expect(cabinet).toBeVisible();
    expect(
      await cabinet.evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBe(0);
  });

test('the office hint keeps its distance from Start computer', async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem('portfolio.office.guided.v1', 'true'),
  );
  for (const width of [360, 393, 430]) {
    await page.setViewportSize({ width, height: 659 });
    await page.goto('/');
    await expect(page.locator('.hint')).toBeVisible();
    const hint = (await page.locator('.hint span').boundingBox())!;
    const start = (await page.locator('#enter').boundingBox())!;
    expect(start.x - hint.x - hint.width, String(width)).toBeGreaterThan(8);
  }
});

test('room settings open over the race, which waits', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 659 });
  await page.goto('/');
  await page.locator('[data-object=ps4]').press('Enter');
  const race = page.getByRole('region', { name: 'Racing game' });
  await race.getByRole('button', { name: 'Start' }).tap();
  await button(page, 'Room settings').tap();
  await expect(race.getByRole('button', { name: 'Resume' })).toBeVisible();
  // A tap fails when the panel of the race covers the option.
  for (const name of ['Night', 'Standing lamp', 'Monitor lamp'])
    await button(page, name).tap();
  await expect(page.locator('body')).toHaveAttribute('data-time', 'night');
});

test('a tablet held sideways shows every app in one row', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/desktop.html');
  await page.locator('#launch-files').tap();
  await expect(button(page, 'Open Settings')).toBeVisible();
  const tops = await page
    .locator('.desk-status > button')
    .evaluateAll((all) => all.map((el) => el.getBoundingClientRect().top));
  expect(tops).toHaveLength(7);
  expect(new Set(tops).size).toBe(1);
});

for (const view of ['3d', '2d'])
  test(`a note closes as a button slides its object off a phone in ${view}`, async ({
    page,
  }) => {
    await page.addInitScript((value) => {
      localStorage.setItem('portfolio.office.view.v1', JSON.stringify(value));
    }, view);
    await page.setViewportSize({ width: 393, height: 659 });
    await page.goto('/');
    const note = page.locator('#detail');
    const at = async (key: string) => {
      await page.locator('[data-object=' + key + ']').press('Enter');
      await expect(note).toBeVisible();
      const { width, height } = (await note.boundingBox())!;
      return { width, height };
    };
    // The one before it does not squeeze a note against the screen's edge.
    const first = await at('robot');
    await page.keyboard.press('Escape');
    await at('clock');
    await page.keyboard.press('Escape');
    expect(await at('robot')).toEqual(first);
    // Going round once always takes the robot off this narrow screen.
    let closed = false;
    for (let i = 0; i < 8 && !closed; i++) {
      await button(page, 'Rotate right').press('Enter');
      closed = await note.isHidden();
      const box = (await page.locator('[data-object=robot]').boundingBox())!;
      const middle = box.x + box.width / 2;
      if (!closed)
        expect(middle > 0 && middle < 393, String(middle)).toBe(true);
    }
    expect(closed).toBe(true);
  });
