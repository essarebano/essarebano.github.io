import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { parsePortfolio } from '../../apps/web/build/content.ts';
import { closeControl } from './close-app';

const { email } = parsePortfolio(
  readFileSync('content/portfolio.md', 'utf8'),
  (name) => readFileSync('content/' + name),
);

test.describe('direct Pages entry points', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 625 } });
  test('the unpublished article has no public route', async ({ request }) => {
    expect((await request.get('/case-studies/portfolio-os/')).status()).toBe(
      404,
    );
  });
  test('serve real documents, including on nested refresh', async ({
    page,
  }) => {
    for (const [route, heading] of [
      ['/about/', 'Hey, I’m Essa Rebano!'],
      ['/experience/', 'Experience'],
      ['/projects/', 'Projects'],
      ['/projects/portfolio-os/', 'Portfolio OS'],
      ['/resume/', 'CV'],
    ]) {
      expect((await page.goto(route))?.status()).toBe(200);
      await expect(page.locator('a[href*="case-studies"]')).toHaveCount(0);
      await expect(page.getByRole('main')).not.toContainText(
        /case stud(?:y|ies)/i,
      );
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
      await expect(
        page.getByRole('navigation', { name: 'Portfolio' }).getByRole('link'),
      ).toHaveText(['Profile', 'Projects', 'Desktop']);
      // Structured data is inert; no page script runs here.
      await expect(
        page.locator('script:not([type="application/ld+json"]),[download]'),
      ).toHaveCount(0);
      await expect(page.locator('main')).toHaveCSS('border-top-width', '2px');
      expect(await page.locator('html').evaluate((el) => el.scrollWidth)).toBe(
        320,
      );
      for (const href of await page
        .locator('a[href^="/"]')
        .evaluateAll((links) =>
          links.map((link) => link.getAttribute('href')!),
        )) {
        expect((await page.request.head(href)).status()).toBe(200);
      }
    }
    await page.getByRole('link', { name: 'Projects' }).click();
    await page
      .getByRole('listitem')
      .getByRole('link', { name: 'Portfolio OS' })
      .click();
    await expect(page).toHaveURL('/projects/portfolio-os/');
    // Firefox exposes the 304 when Pages revalidates the cached document.
    expect([200, 304]).toContain((await page.reload())?.status());
    await expect(
      page.getByRole('link', { name: 'Projects', exact: true }),
    ).toHaveAttribute('aria-current', 'location');
    await expect(
      page.getByText('cat /portfolio/Projects/PortfolioOS.txt'),
    ).toBeVisible();
    await expect(page.locator('main')).toHaveCSS('border-top-width', '2px');
  });
});

test('the profile greets, shows the stack and tags the project', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const main = page.getByRole('main');
  for (const width of [320, 390, 700, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/about/');
    await expect(main).toContainText(
      'I’m a software engineer based in the Phil',
    );
    await expect(main.locator('.tools').first()).toContainText('ReactTypeScr');
    await page.evaluate(() => document.fonts.ready);
    const rows = await page
      .locator('.portfolio-header nav a')
      .evaluateAll(
        (links) =>
          new Set(links.map((link) => link.getBoundingClientRect().top)).size,
      );
    expect(rows, `${width}px menu`).toBe(1);
    // The full stop stays on the line of the last word.
    const line = await main.locator('.role').evaluate((role) => {
      const bottom = (node: Node) => {
        const range = document.createRange();
        range.selectNodeContents(node);
        return [...range.getClientRects()].at(-1)!.bottom;
      };
      return bottom(role.lastChild!) - bottom(role.querySelector('strong')!);
    });
    expect(Math.abs(line), `${width}px`).toBeLessThan(8);
    const more = main.getByText('See everything I’ve used');
    await expect(main.locator('.skill-group').first()).toBeHidden();
    await more.click();
    await expect(main.locator('.skill-group')).toHaveCount(10);
    for (const image of await main.locator('img').all()) {
      await image.scrollIntoViewIfNeeded();
      await expect(image).not.toHaveJSProperty('naturalWidth', 0);
    }
    expect(
      await page.locator('html').evaluate((el) => el.scrollWidth),
      `${width}px`,
    ).toBe(width);
  }
  await expect(
    main
      .getByRole('listitem')
      .filter({ hasText: 'A browser desktop with movable windows' })
      .getByRole('list', { name: 'Built with' })
      .getByRole('listitem'),
  ).toHaveText([
    'React',
    'TypeScript',
    'Three.js',
    'Tailwind CSS',
    'Vite',
    'Storybook',
    'Playwright',
  ]);
  expect(errors).toEqual([]);
});

test('the profile shows contact links without a teaser and keeps the CV private', async ({
  page,
}) => {
  await page.goto('/about/');
  const main = page.getByRole('main');
  await expect(
    main.getByRole('heading', { name: 'Get in touch' }),
  ).toBeVisible();
  await expect(main).toContainText('Want my CV? Just ask.');
  await expect(main).not.toContainText('LinkedIn, soon');
  await expect(page.getByRole('link', { name: /CV/ })).toHaveCount(0);
  await expect(main.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute(
    'href',
    'https://www.linkedin.com/in/essarebano/',
  );
  await expect(main.getByRole('heading', { name: 'Experience' })).toHaveCount(
    0,
  );
  await expect(main.getByRole('link', { name: 'GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/essarebano',
  );
  // No role is senior, and no employer is named.
  await expect(main).not.toContainText(/senior/i);
  await main.getByRole('link', { name: 'Ask in the Terminal' }).click();
  await expect(page).toHaveURL('/terminal.html');
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  await input.fill('Does Essa know React?');
  await input.press('Enter');
  await expect(page.getByRole('log')).toContainText('React is Essa’s main');
  await page.getByRole('button', { name: 'Ask about TypeScript' }).click();
  await expect(page.getByRole('log')).toContainText('the team moved to both');
});

test('the full tool list opens with the keyboard and prints', async ({
  page,
}) => {
  await page.goto('/about/');
  const last = page.locator('.skill-group').last();
  await page.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(last).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(last).toBeHidden();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('summary')).toBeHidden();
  expect((await last.boundingBox())!.height).toBeGreaterThan(20);
});

test('logos stay on a light tile in a dark contrast theme', async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: 'active', colorScheme: 'dark' });
  await page.goto('/about/');
  await expect(page.locator('.tools .logo').first()).toHaveCSS(
    'background-color',
    'rgb(255, 253, 244)',
  );
});

for (const text of [16, 24, 32])
  test(`the profile fits a phone with ${text}px text`, async ({
    page,
    context,
  }) => {
    const device = await context.newCDPSession(page);
    await device.send('Page.setFontSizes', {
      fontSizes: { standard: text, fixed: text },
    });
    for (const width of [320, 360, 390, 430]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/about/');
      expect(
        await page.locator('html').evaluate((el) => el.scrollWidth),
        `${width}px`,
      ).toBe(width);
      // The exclamation mark never starts a line of its own.
      const { name, end } = await page.locator('.hello').evaluate((hello) => {
        const range = document.createRange();
        range.selectNode(hello.lastChild!);
        return {
          name: [...hello.querySelector('.mark')!.getClientRects()].at(-1)!
            .bottom,
          end: range.getBoundingClientRect().bottom,
        };
      });
      expect(Math.abs(name - end), `${width}px`).toBeLessThan(4);
    }
  });

test('the email link has only the address filled in', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const route of [
    '/about/',
    '/experience/',
    '/resume/',
    '/projects/',
    '/projects/portfolio-os/',
  ]) {
    await page.goto(route);
    const main = page.getByRole('main');
    const contact = main.getByRole('link', { name: 'Send me an email' });
    for (const link of await contact.all()) {
      await expect(link).toHaveAttribute('href', 'mailto:' + email);
      expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    // A project comes first on its own pages.
    if (!route.startsWith('/projects/'))
      await expect(contact.first()).toBeInViewport({ ratio: 1 });
    else
      await expect(
        main.getByRole('link', { name: 'LinkedIn' }),
      ).toHaveAttribute('href', /linkedin\.com/);
    await expect(main).not.toContainText(email!);
  }
});

test('opens both portfolio apps with usable profile and source links', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/desktop.html');
  await page
    .getByRole('navigation', { name: 'Applications' })
    .getByRole('button', { name: 'Profile' })
    .press('Enter');
  await expect(
    page.getByRole('heading', { name: 'Essa Rebano' }),
  ).toBeVisible();
  await expect(page.getByText('Want my CV? Just ask.')).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Profile web page (new tab)' }),
  ).toHaveAttribute('href', '/about/');
  await expect(
    page
      .locator('#window-profile')
      .getByRole('link', { name: 'Send me an email' })
      .first(),
  ).toBeInViewport({ ratio: 1 });
  await expect(
    page.locator('#window-profile').getByRole('link', {
      name: 'GitHub (new tab)',
    }),
  ).toHaveAttribute('target', '_blank');
  const linkedIn = page.locator('#window-profile').getByRole('link', {
    name: 'LinkedIn (new tab)',
  });
  await expect(linkedIn).toHaveAttribute(
    'href',
    'https://www.linkedin.com/in/essarebano/',
  );
  await expect(linkedIn).toHaveAttribute('target', '_blank');
  await page.getByRole('button', { name: 'Ask in the Terminal' }).click();
  await expect(page.locator('#window-terminal')).toBeVisible();
  await (await closeControl(page, 'Terminal')).click();
  await page.locator('#launch-profile').dispatchEvent('click');
  await (await closeControl(page, 'Profile')).click();
  await page
    .getByRole('navigation', { name: 'Applications' })
    .getByRole('button', { name: 'Projects' })
    .click();
  await expect(
    page.getByText('cat /portfolio/Projects/PortfolioOS.txt'),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Source (new tab)' }),
  ).toHaveAttribute(
    'href',
    'https://github.com/essarebano/essarebano.github.io',
  );
});

// Storybook starts its manager and then the story, which takes a busy machine
// longer than the default five seconds.
const storybookStart = { timeout: 20_000 };

test('loads Storybook manager and a styled story at the Pages subpath', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1120, height: 800 });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await page.goto('/storybook/?path=/story/controls-button--primary');
  const save = page
    .frameLocator('#storybook-preview-iframe')
    .getByRole('button', { name: 'Save', exact: true });
  await expect(save).toHaveCSS(
    'background-color',
    'rgb(255, 218, 134)',
    storybookStart,
  );
  await page.reload();
  await expect(save).toHaveCSS('min-height', '44px', storybookStart);
  await page.goto('/storybook/?path=/docs/controls-button--docs');
  await expect(
    page
      .frameLocator('#storybook-preview-iframe')
      .getByRole('heading', { name: 'Button', exact: true }),
  ).toBeVisible(storybookStart);
  expect(errors).toEqual([]);
});

test('Storybook opens on an introduction and shows every foundation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1120, height: 800 });
  await page.goto('/storybook/');
  await expect(page).toHaveURL(/introduction--welcome$/, storybookStart);
  const preview = page.frameLocator('#storybook-preview-iframe');
  await expect(
    preview.getByRole('heading', { name: 'Portfolio OS' }),
  ).toBeVisible(storybookStart);
  const index = await (await page.request.get('/storybook/index.json')).json();
  const sections = Object.values<{ title: string }>(index.entries).map(
    ({ title }) => title.split('/')[0],
  );
  expect([...new Set(sections)]).toEqual([
    'Introduction',
    'Office',
    'Hammy',
    'Makati',
    'Terminal',
    'Portfolio',
    'Desktop',
    'Foundations',
    'Controls',
  ]);
  for (const [story, shown] of [
    ['foundations-colors--semantic-pairs', '--paper'],
    ['foundations--type', '--lettering-m'],
    ['foundations--spacing', '--space-4'],
    ['foundations--sizes-and-lines', '--size-target'],
    ['foundations--frames', '--shadow-lifted'],
    ['foundations--motion', '--motion-fast'],
    ['foundations--logo-and-icons', '16-pixel grid'],
  ]) {
    await page.goto('/storybook/iframe.html?viewMode=story&id=' + story);
    await expect(page.getByText(shown).first()).toBeVisible();
    // The fonts and logo come from the site around the catalog.
    await page.evaluate(() => document.fonts.ready);
    const missing = () =>
      page.evaluate(
        () =>
          [...document.images].filter((image) => !image.naturalWidth).length,
      );
    await expect.poll(missing, story).toBe(0);
  }
});

const repository = 'https://github.com/essarebano/essarebano.github.io';
const guide = repository + '/blob/main/docs/portfolio-os/ARCHITECTURE.md';

test.describe('evidence on the project page', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 640 } });
  test('links to source, architecture, decisions and Storybook', async ({
    page,
  }) => {
    await page.goto('/projects/portfolio-os/');
    await expect(
      page.getByRole('heading', { name: 'Look under the hood' }),
    ).toBeVisible();
    const row = page.locator('.evidence').getByRole('link');
    await expect(row).toHaveText([
      'Source (new tab)',
      'Architecture (new tab)',
      'Decisions (new tab)',
      'Storybook (new tab)',
    ]);
    expect(
      await row.evaluateAll((links) =>
        links.map((link) => link.getAttribute('href')),
      ),
    ).toEqual([
      repository,
      guide,
      repository + '/tree/main/docs/decisions',
      '/storybook/',
    ]);
    for (const link of await row.all())
      expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await expect(
      page.getByRole('link', { name: 'Open Architecture' }),
    ).toHaveAttribute('href', guide);
    expect(await page.locator('html').evaluate((el) => el.scrollWidth)).toBe(
      320,
    );
  });
});

test('the projects window opens Architecture and Decisions in place', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/desktop.html');
  const projects = page.locator('#window-projects');
  const architecture = page.locator('#window-architecture');
  const open = () => page.locator('#launch-projects').click();
  await open();
  const row = projects.locator('.evidence');
  await expect(
    row.getByRole('link', { name: 'Source (new tab)' }),
  ).toHaveAttribute('href', repository);
  await expect(
    row.getByRole('link', { name: 'Storybook (new tab)' }),
  ).toHaveAttribute('href', '/storybook/');

  await row.getByRole('button', { name: 'Decisions' }).click();
  await expect(architecture).toBeFocused();
  await expect(
    architecture.getByRole('heading', { name: 'Decisions' }),
  ).toBeVisible();
  const first = architecture.getByRole('button', { name: /^ADR 0001:/ });
  await first.press('Enter');
  await expect(
    architecture.getByRole('heading', { name: /^ADR 0001:/ }),
  ).toBeFocused();

  // Asking again moves the open window to the right document. A small screen
  // hides the projects window by now, so the click goes straight to the button.
  for (const button of [
    row.locator('button', { hasText: 'Architecture' }),
    projects.locator('button', { hasText: 'Open Architecture' }),
  ]) {
    await architecture
      .getByRole('combobox', { name: 'Document' })
      .selectOption('decisions');
    await button.dispatchEvent('click');
    await expect(
      architecture.getByRole('heading', { name: 'How this desktop works' }),
    ).toBeVisible();
    await expect(architecture).toBeFocused();
  }
});

test('the demo file adds to the project page and ends with a next step', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const sentences = (text: string) =>
    text
      .split(/(?<=[.!?])\s+|\n+/)
      .map((sentence) =>
        sentence
          .toLowerCase()
          .replace(/[^a-z0-9 ]/g, '')
          .trim(),
      )
      .filter((sentence) => sentence.split(' ').length > 2);
  await page.goto('/projects/portfolio-os/');
  const shown = sentences(await page.getByRole('main').innerText());
  expect(shown.length).toBeGreaterThan(3);

  await page.goto('/terminal.html?demo=project');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  const output = page.getByRole('log').locator('.file-output');
  await expect(output).toContainText('engineering notes');
  const text = await output.innerText();
  expect(sentences(text).length).toBeGreaterThan(5);
  expect(sentences(text).filter((one) => shown.includes(one))).toEqual([]);
  expect(text.trim().split('\n').at(-1)).toMatch(/^Next step: /);
  // The step it names is there.
  await expect(
    page.getByRole('link', { name: 'How this file is read (new tab)' }),
  ).toBeVisible();
});

test('a short phone shows every room setting without scrolling', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Room settings' }).click();
  const menu = page.locator('#lighting');
  await expect(menu.getByRole('button')).toHaveCount(12);
  await expect(menu).toBeInViewport({ ratio: 1 });
  expect(await menu.evaluate((e) => e.scrollHeight - e.clientHeight)).toBe(0);
});
