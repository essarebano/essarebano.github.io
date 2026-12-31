import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { closeControl } from './close-app';
import { sampleOrigin } from '../../playwright.config';

// The site built from the fictional tests/sample content, next to the real one.
test.use({ baseURL: sampleOrigin });

const root = resolve(import.meta.dirname, '../..');
const jobs = ['Senior sample engineer', 'Junior sample engineer'];
const routes = {
  '/about/': 'Hey, I’m Sample Person!',
  '/experience/': 'Experience',
  '/projects/': 'Projects',
  '/projects/portfolio-os/': 'Portfolio OS',
  '/projects/imaginary-atlas/': 'Imaginary atlas',
  '/resume/': 'CV',
  '/case-studies/missing-harbour/': 'The harbour that was not there',
};

async function checkFacts(page: Page, area: Locator) {
  // Markdown marks never show, and markup in the text stays text.
  const text = await area.innerText();
  expect(text).not.toMatch(/^\s*(#{1,6} |[*-] |Company:|Slug:|Summary:)/m);
  expect(text).not.toMatch(/\*\*|`|\]\(/);
  await expect(area.locator('script, b')).toHaveCount(0);
  await expect(page).not.toHaveTitle('sample ran');
}

async function checkJobs(area: Locator) {
  for (const job of jobs)
    await expect(area.getByRole('heading', { name: job })).toBeVisible();
  await expect(
    area.getByRole('heading', { name: 'Junior sample engineer, Placeholder' }),
  ).toBeVisible();
  await expect(area.locator('time')).toHaveText([
    'Mar 2021',
    'Sep 2018',
    'Feb 2021',
  ]);
  await expect(area.locator('time').first()).toHaveAttribute(
    'datetime',
    '2021-03',
  );
  await expect(area).toContainText(
    'Mar 2021 to present · Nowhere, Exampleland',
  );
  const long = area.getByRole('list').filter({ hasText: 'Led the fictional' });
  await expect(long.getByRole('listitem')).toHaveCount(6);
  await expect(area).toContainText(
    `Shipped <script>document.title = 'sample ran'</script> "quoted" text & kept`,
  );
}

async function checkSkills(area: Locator) {
  // The page folds the groups away. Terminal prints them.
  const more = area.getByText('See everything I’ve used');
  const folded = await more.isVisible();
  if (folded) await more.click();
  await expect(
    area.getByRole('heading', { name: 'Sample languages' }),
  ).toBeVisible();
  await expect(area).toContainText('Mostly fictional tools, listed for a');
  if (!folded)
    await expect(area).toContainText(
      'Spoke both of these <i>fluently</i> to an',
    );
  await expect(
    area
      .locator('section')
      .filter({ hasText: 'Sample languages' })
      .getByRole('listitem'),
  ).toHaveText(['Sampletongue', 'Mockscript & <b>Fakup</b>']);
}

async function checkCv(page: Page, area: Locator) {
  const link = area.getByRole('link', { name: 'Download CV (PDF, 1 KB)' });
  await expect(link).toHaveAttribute('download');
  const response = await page.request.get(
    new URL((await link.getAttribute('href'))!, page.url()).href,
  );
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('application/pdf');
}

for (const width of [320, 390])
  test.describe(`static pages at ${width}px`, () => {
    test.use({ javaScriptEnabled: false, viewport: { width, height: 844 } });

    test('every page has one heading order and fits', async ({ page }) => {
      for (const [route, heading] of Object.entries(routes)) {
        expect((await page.goto(route))?.status(), route).toBe(200);
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(
          heading,
        );
        const levels = await page
          .locator('h1, h2, h3, h4, h5, h6')
          .evaluateAll((all) => all.map((h) => Number(h.tagName[1])));
        for (const [i, level] of levels.entries())
          expect(level, route).toBeLessThanOrEqual((levels[i - 1] ?? 0) + 1);
        expect(
          await page.locator('html').evaluate((html) => html.scrollWidth),
          route,
        ).toBe(width);
        await checkFacts(page, page.locator('body'));
        // The font of a device can be wide. Long names still wrap.
        const widest = await page.locator('html').evaluate((html) => {
          document.body.style.letterSpacing = '0.12em';
          return html.scrollWidth;
        });
        expect(widest, route + ' in a wide font').toBe(width);
      }
    });

    test('pages hold jobs, skills, a CV and projects', async ({ page }) => {
      const main = page.getByRole('main');
      await page.goto('/about/');
      await checkSkills(main);
      await checkCv(page, main);
      await expect(main).toContainText(
        'Senior sample engineer, Fictional Widgets, Mar 2021 to present',
      );
      await main
        .getByRole('link', { name: 'Read the full experience' })
        .click();
      await checkJobs(main);
      await expect(page.getByRole('link', { name: 'Profile' })).toHaveAttribute(
        'aria-current',
        'location',
      );
      await page.getByRole('link', { name: 'CV', exact: true }).click();
      await checkCv(page, main);
      await expect(main).toContainText('Updated May 2024');
      await page.getByRole('link', { name: 'Projects' }).click();
      await expect(
        main.getByRole('list').getByRole('heading', { level: 2 }),
      ).toHaveText(['Portfolio OS', 'Imaginary atlas']);
      await main.getByRole('link', { name: 'Imaginary atlas' }).click();
      await expect(
        main.getByRole('heading', { name: 'Pretend decision', level: 3 }),
      ).toBeVisible();
      await expect(
        main.getByRole('link', { name: 'Open the Imaginary atlas demo' }),
      ).toHaveAttribute('href', 'https://example.com/imaginary-atlas');
      // The Terminal demo belongs to one project.
      await expect(main).not.toContainText('Try in Terminal');
    });
  });

test('an article brings its card, page and menu link', async ({ page }) => {
  await page.goto('/projects/');
  const menu = page.getByRole('navigation', { name: 'Portfolio' });
  await menu.getByRole('link', { name: 'Case studies' }).click();
  await expect(page).toHaveURL('/about/#case-studies');
  await expect(
    page.getByRole('heading', { name: 'Case studies' }),
  ).toBeInViewport();
  await page
    .getByRole('link', { name: 'The harbour that was not there' })
    .click();
  await expect(page).toHaveURL('/case-studies/missing-harbour/');
  const main = page.getByRole('main');
  await expect(main).toContainText('Every fictional map was upside down.');
  await expect(
    main.getByRole('list', { name: 'Built with' }).getByRole('listitem'),
  ).toHaveText(['Sampletongue', 'React']);
  await expect(
    menu.getByRole('link', { name: 'Case studies' }),
  ).toHaveAttribute('aria-current', 'location');
  await main.getByRole('link', { name: 'All case studies' }).click();
  await expect(page).toHaveURL('/about/#case-studies');
});

test('a long job entry reads well on a phone and on paper', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/experience/');
  const bullets = page.getByRole('listitem');
  await expect(bullets.first()).toHaveCSS('font-size', '16px');
  await expect(bullets.first()).toHaveCSS('list-style-type', 'disc');
  // Text keeps most of the screen, without a deep indent.
  expect((await bullets.first().boundingBox())!.width).toBeGreaterThan(300);

  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('banner')).toBeHidden();
  await expect(page.getByRole('main')).toHaveCSS('border-top-width', '0px');
  await expect(page.getByText('Sample Person · Fictional')).toBeVisible();
  await checkJobs(page.getByRole('main'));
  for (const title of await page.locator('.entry-title, .entry-detail').all())
    await expect(title).toHaveCSS('break-after', 'avoid');
  for (const bullet of await bullets.all())
    await expect(bullet).toHaveCSS('break-inside', 'avoid');
});

test('the current page stays marked in forced colors', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/projects/');
  await expect(page.getByRole('link', { name: 'Projects' })).toHaveCSS(
    'outline-style',
    'solid',
  );
});

test('the desktop windows show the same facts', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/desktop.html');
  const icons = page.getByRole('navigation', { name: 'Applications' });
  await icons.getByRole('button').nth(0).click();
  const profile = page.locator('.portfolio');
  await expect(
    profile.getByRole('heading', {
      name: 'Hey, I’m Sample Person!',
      level: 2,
    }),
  ).toBeVisible();
  await checkSkills(profile);
  await checkJobs(profile);
  await checkCv(page, profile);
  await checkFacts(page, profile);
  await (await closeControl(page, 'Profile')).click();

  await icons.getByRole('button').nth(1).click();
  const projects = page.locator('.portfolio');
  await expect(
    projects.getByRole('heading', { name: 'Projects', level: 2 }),
  ).toBeVisible();
  await expect(projects.getByRole('heading', { level: 3 })).toHaveText([
    'Portfolio OS',
    'Imaginary atlas',
    'Get in touch',
  ]);
  await expect(projects).toContainText('Drew every fictional road twice.');
  await checkFacts(page, projects);
});

test('Terminal prints the same facts', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/terminal.html');
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  const last = page.getByRole('log').locator('.output').last();
  const run = async (command: string, href: string) => {
    await input.fill(command);
    await input.press('Enter');
    await expect(last.locator(`a[href="${href}"]`)).toBeVisible();
    await checkFacts(page, last);
  };
  await run('skills', '/about/');
  await checkSkills(last);
  await run('experience', '/experience/');
  await checkJobs(last);
  await run('resume', '/resume/');
  await checkCv(page, last);
  await run('projects', '/projects/imaginary-atlas/');
  await expect(last.getByRole('listitem')).toHaveCount(2);
  await expect(last).toContainText(
    'Imaginary atlas · A fictional map of places that were never built.',
  );
});

test('no sample text or file is in the production build', () => {
  const lines = (path: string) =>
    readFileSync(resolve(root, path), 'utf8')
      .split('\n')
      // Level-two headings are shared schema labels, even when an optional
      // section is absent from the public profile. Keep all article titles.
      .filter((line) => !/^##\s/.test(line))
      .map((line) => line.replace(/^(#+|-|[A-Z][a-z]+:)?\s+/, '').trim());
  const real = lines('content/portfolio.md');
  const sample = lines('tests/sample/portfolio.md').filter(
    (line) => line.length > 8 && !real.includes(line),
  );
  expect(sample.length).toBeGreaterThan(30);
  const leaks = (folder: string) =>
    readdirSync(resolve(root, folder), { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .flatMap((entry) => {
        if (/sample-person/.test(entry.name)) return [entry.name];
        const text = readFileSync(
          resolve(entry.parentPath, entry.name),
          'utf8',
        );
        return sample.filter((line) => text.includes(line));
      });
  // The sample build proves that this search finds the text.
  expect(leaks('dist/sample').length).toBeGreaterThan(30);
  expect(leaks('apps/web/dist')).toEqual([]);
});
