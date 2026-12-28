import { readFileSync } from 'node:fs';
import { test, expect, type Locator } from '@playwright/test';
import { parsePortfolio } from '../../apps/web/build/content.ts';
import { closeControl } from './close-app';

const { email } = parsePortfolio(
  readFileSync('content/portfolio.md', 'utf8'),
  (name) => readFileSync('content/' + name),
);

test.describe('direct Pages entry points', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 625 } });
  test('serve real documents, including on nested refresh', async ({
    page,
  }) => {
    for (const [route, heading] of [
      ['/about/', 'Essa Rebano'],
      ['/experience/', 'Experience'],
      ['/projects/', 'Projects'],
      ['/projects/portfolio-os/', 'Portfolio OS'],
      ['/resume/', 'CV'],
    ]) {
      expect((await page.goto(route))?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
      await expect(
        page.getByRole('navigation', { name: 'Portfolio' }).getByRole('link'),
      ).toHaveText(['Profile', 'Projects', 'CV', 'Desktop']);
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

test('skills show how each group was used, with every logo drawn', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  for (const width of [320, 360, 390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/about/');
    const groups = page.locator('.skill-group');
    await expect(groups).toHaveCount(12);
    for (const group of await groups.all()) {
      await expect(group.getByRole('heading', { level: 3 })).toBeVisible();
      await expect(group.getByRole('paragraph')).toHaveCount(1);
      await group.scrollIntoViewIfNeeded();
      for (const logo of await group.locator('img').all()) {
        await logo.scrollIntoViewIfNeeded();
        await expect(logo).not.toHaveJSProperty('naturalWidth', 0);
      }
    }
    // No name breaks inside a word, even in a font as wide as Verdana.
    await page.locator('.skills').evaluateAll((lists) => {
      for (const list of lists as HTMLElement[])
        list.style.letterSpacing = '0.08em';
    });
    expect(
      await page.locator('.skills li > :last-child').evaluateAll((all) =>
        all.flatMap(({ firstChild }) => {
          const text = firstChild!.textContent!;
          return [...text.matchAll(/[^\s-]+/g)].flatMap(
            ({ 0: word, index }) => {
              const range = document.createRange();
              range.setStart(firstChild!, index);
              range.setEnd(firstChild!, index + word.length);
              return range.getClientRects().length > 1 ? [word] : [];
            },
          );
        }),
      ),
    ).toEqual([]);
  }
  expect(errors).toEqual([]);
});

test('the main stack leads the skills and is larger', async ({ page }) => {
  await page.goto('/about/');
  const groups = page.locator('.skill-group');
  // The size follows the position, so a new order would shrink the main stack.
  await expect(groups.nth(0).getByRole('listitem').first()).toHaveText('React');
  await expect(groups.nth(1).getByRole('listitem').first()).toHaveText(
    'TypeScript',
  );
  const sizes = await groups.evaluateAll((all) =>
    all.map((group) => [
      group.querySelector('.logo')!.getBoundingClientRect().width,
      parseFloat(getComputedStyle(group.querySelector('.skills')!).fontSize),
    ]),
  );
  const [first, second, ...others] = sizes;
  expect(second).toEqual(first);
  for (const [tile, text] of others) {
    expect(tile).toBeLessThan(first[0]);
    expect(text).toBeLessThan(first[1]);
  }
});

test('a group name sits beside the first logo, or above it without a gap', async ({
  page,
}) => {
  const layout = (area: Locator) =>
    area.locator('.skill-group').evaluateAll((all) =>
      all.map((group) => {
        const name = group.querySelector('.entry-title')!;
        const [title, tools, logo] = [
          name,
          group.querySelector('.skills')!,
          group.querySelector('.logo')!,
        ].map((element) => element.getBoundingClientRect());
        const line = parseFloat(getComputedStyle(name).lineHeight);
        const top =
          group.getBoundingClientRect().top +
          parseFloat(getComputedStyle(group).paddingTop);
        const beside = tools.left > title.right;
        // Beside: its first line is level with the logo. Above: no space on top.
        const off = beside
          ? title.top + line / 2 - (logo.top + logo.height / 2)
          : title.top - top;
        return { beside, level: Math.abs(off) <= 2 };
      }),
    );
  const all = (beside: boolean) =>
    Array.from({ length: 12 }, () => ({ beside, level: true }));
  // At 600px the page is just too narrow for both.
  for (const [width, beside] of [
    [390, false],
    [600, false],
    [1280, true],
  ] as const) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/about/');
    expect(await layout(page.locator('main')), `${width}px`).toEqual(
      all(beside),
    );
  }
  // Larger text needs more room, on the same screen.
  await page.setViewportSize({ width: 800, height: 800 });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%';
  });
  expect(await layout(page.locator('main')), '200% text').toEqual(all(false));
});

test('logo tiles stay light in a dark contrast theme', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active', colorScheme: 'dark' });
  await page.goto('/about/');
  await expect(page.locator('.logo').first()).toHaveCSS(
    'background-color',
    'rgb(255, 253, 244)',
  );
});

test('Get in touch starts an email with only the address filled in', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const route of ['/about/', '/experience/', '/resume/']) {
    await page.goto(route);
    const main = page.getByRole('main');
    const contact = main.getByRole('link', { name: 'Get in touch' });
    await expect(contact).toHaveAttribute('href', 'mailto:' + email);
    await expect(contact).toBeInViewport({ ratio: 1 });
    await expect(main).not.toContainText(email!);
    expect((await contact.boundingBox())!.height).toBeGreaterThanOrEqual(44);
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
  await expect(
    page.getByText('A downloadable CV is not available yet.'),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Profile web page (new tab)' }),
  ).toHaveAttribute('href', '/about/');
  await expect(
    page.locator('#window-profile').getByRole('link', { name: 'Get in touch' }),
  ).toBeInViewport({ ratio: 1 });
  await expect(
    page.getByRole('link', { name: 'github.com/essarebano (new tab)' }),
  ).toHaveAttribute('target', '_blank');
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
  await expect(save).toHaveCSS('background-color', 'rgb(255, 218, 134)');
  await page.reload();
  await expect(save).toHaveCSS('min-height', '44px');
  await page.goto('/storybook/?path=/docs/controls-button--docs');
  await expect(
    page
      .frameLocator('#storybook-preview-iframe')
      .getByRole('heading', { name: 'Button', exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test('Storybook opens on an introduction and shows every foundation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1120, height: 800 });
  await page.goto('/storybook/');
  await expect(page).toHaveURL(/introduction--welcome$/);
  const preview = page.frameLocator('#storybook-preview-iframe');
  await expect(
    preview.getByRole('heading', { name: 'Portfolio OS' }),
  ).toBeVisible();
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
    ['foundations--frames', '--shadow-lifted'],
    ['foundations--motion', '--motion-fast'],
    ['foundations--logo-and-icons', '16-pixel grid'],
  ]) {
    await page.goto('/storybook/iframe.html?viewMode=story&id=' + story);
    await expect(page.getByText(shown).first()).toBeVisible();
    // The fonts and logo come from the site around the catalog.
    const missing = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.images].filter((image) => !image.naturalWidth).length;
    });
    expect(missing).toBe(0);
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
