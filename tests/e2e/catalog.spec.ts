import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

interface Entry {
  id: string;
  type: 'story' | 'docs';
  title: string;
}
const workshop = resolve(import.meta.dirname, '../../apps/web/src/workshop');
const pages = readdirSync(workshop).filter((file) =>
  file.endsWith('.stories.tsx'),
);
const sections = [
  'Introduction',
  'Office',
  'Hammy',
  'Makati',
  'Terminal',
  'Portfolio',
  'Desktop',
  'Foundations',
  'Controls',
];

async function entries(page: Page) {
  const index = await (await page.request.get('/storybook/index.json')).json();
  return Object.values<Entry>(index.entries);
}
/** How many colors the 3D canvas shows */
const colors = (model: Locator) =>
  model.evaluate(
    (canvas: HTMLCanvasElement) =>
      new Promise<number>((done) =>
        requestAnimationFrame(function look() {
          const copy = document.createElement('canvas');
          copy.width = canvas.width;
          copy.height = canvas.height;
          const context = copy.getContext('2d')!;
          context.drawImage(canvas, 0, 0);
          const { data } = context.getImageData(0, 0, copy.width, copy.height);
          const seen = new Set(new Uint32Array(data.buffer));
          // The browser may have cleared the canvas since its last frame.
          if (seen.size > 1) done(seen.size);
          else requestAnimationFrame(look);
        }),
      ),
  );

/** Opens one entry and waits until Storybook has drawn it. */
async function open(page: Page, { id, type }: Entry) {
  await page.goto(`/storybook/iframe.html?viewMode=${type}&id=${id}`);
  await expect(page.locator('body')).toHaveClass(/sb-show-main/);
  await expect(
    page.locator(
      type === 'docs' ? '#storybook-docs h1' : '#storybook-root > *',
    ),
  ).not.toHaveCount(0);
  // Late pictures and code belong to this entry too.
  await page.waitForLoadState('networkidle');
  const model = page.locator('.shop-stage[data-turns] canvas').first();
  if (type === 'story' && (await model.count()))
    expect(await colors(model), id).toBeGreaterThan(4);
}
function listen(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', ({ message }) => errors.push(message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.url());
  });
  return errors;
}

test('the catalog has every section', async ({ page }) => {
  await open(page, { id: 'introduction--welcome', type: 'story', title: '' });
  const found = await entries(page);
  expect([...new Set(found.map(({ title }) => title.split('/')[0]))]).toEqual(
    sections,
  );
});

for (const section of sections)
  for (const type of ['story', 'docs'] as const)
    // The introduction is a story without a page of text.
    if (section !== 'Introduction' || type === 'story')
      test(`${section} opens every ${type} without errors`, async ({
        page,
      }, info) => {
        test.skip(
          info.project.name === 'touch',
          'The same pages. The turntable has its own touch test.',
        );
        test.setTimeout(180_000);
        const errors = listen(page);
        const mine = (await entries(page)).filter(
          (entry) =>
            entry.type === type && entry.title.split('/')[0] === section,
        );
        expect(mine.length).toBeGreaterThan(0);
        for (const entry of mine) {
          await test.step(entry.id, async () => {
            await open(page, entry);
            if (type === 'docs') {
              const { violations } = await new AxeBuilder({ page })
                .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
                .include('#storybook-docs')
                // Storybook's own table of controls
                .exclude('.docblock-argstable')
                .analyze();
              expect(
                violations
                  .flatMap(({ id, nodes }) =>
                    nodes.map(({ target }) => id + ' ' + target.join(' ')),
                  )
                  // Storybook's own frame around an example
                  .filter((found) => !/\.docs-story[^ >]*$/.test(found)),
                entry.id,
              ).toEqual([]);
            }
            expect(errors, entry.id).toEqual([]);
          });
        }
        const saved = await page.evaluate(async () => ({
          databases: (await indexedDB.databases()).map(({ name }) => name),
          // Storybook keeps notes of its own.
          keys: Object.keys(localStorage).filter(
            (key) => !/storybook/i.test(key),
          ),
        }));
        expect(saved).toEqual({ databases: [], keys: [] });
      });

test('a 3D piece turns with its buttons and with a drag', async ({ page }) => {
  await page.goto(
    '/storybook/iframe.html?viewMode=story&id=hammy-the-hamster--running',
  );
  expect(
    await colors(page.locator('.shop-stage[data-turns] canvas')),
  ).toBeGreaterThan(8);
  const sprite = page.getByRole('img', { name: /pixel sprite/ });
  const picture = () =>
    sprite.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect.poll(picture).not.toBe('');
  const front = await picture();
  // The sheet has him running to every side, so the sprite follows.
  await page.getByRole('button', { name: 'Turn right' }).click();
  await expect.poll(picture).not.toBe(front);
  await page.getByRole('button', { name: 'Face front' }).click();
  await expect.poll(picture).toBe(front);
  const stage = (await page.locator('.shop-stage[data-turns]').boundingBox())!;
  await page.mouse.move(stage.x + 40, stage.y + 60);
  await page.mouse.down();
  await page.mouse.move(stage.x + 190, stage.y + 60, { steps: 4 });
  await page.mouse.up();
  await expect.poll(picture).not.toBe(front);
  await page.getByRole('button', { name: 'Face front' }).click();
  await expect.poll(picture).toBe(front);
  await expect(
    page.getByRole('button', { name: 'Keep turning' }),
  ).toBeDisabled();
});

test('the ends of every slider work', async ({ page }) => {
  const errors = listen(page);
  for (const [id, args] of [
    ['makati-vehicles--jeepney', 'hour:24;rain:1;hazard:!true'],
    ['makati-vehicles--jeepney', 'hour:0'],
    ['makati-people--taho-vendor', 'hour:24;outfit:60'],
    ['makati-food-stalls--barbecue', 'hour:24'],
    ['makati-places--park', 'hour:24'],
    ['terminal-drawings--turning-globe', 'hour:24;typed:40'],
  ]) {
    await page.goto(
      `/storybook/iframe.html?viewMode=story&id=${id}&args=${args}`,
    );
    await expect(page.locator('#storybook-root > *')).not.toHaveCount(0);
    await page.waitForLoadState('networkidle');
    expect(errors, id + ' ' + args).toEqual([]);
    await expect(page.locator('.sb-errordisplay')).toBeHidden();
  }
});

test('the race panel stands like the race on a wide screen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 760 });
  await page.goto(
    '/storybook/iframe.html?viewMode=story&id=office-screens-and-panels--race-panel',
  );
  const road = page.locator('[data-race=screen]');
  const wheel = page.locator('[data-race=wheel]');
  await expect(road).toBeVisible();
  await expect
    .poll(async () => {
      const [left, right] = [
        (await road.boundingBox())!,
        (await wheel.boundingBox())!,
      ];
      return right.x - left.x - left.width;
    })
    .toBeGreaterThan(0);
});

test('every page of stories has a page of text', async ({ page }) => {
  const docs = (await entries(page)).filter(({ type }) => type === 'docs');
  const titles = docs.map(({ title }) => title);
  for (const file of pages) {
    const [, title] = /title: '([^']+)'/.exec(
      readFileSync(resolve(workshop, file), 'utf8'),
    )!;
    expect(titles).toContain(title);
  }
});

test('Hammy can step through a stride with motion reduced', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(
    '/storybook/iframe.html?viewMode=story&id=hammy-the-hamster--stride-by-stride',
  );
  const slider = page.getByRole('slider', { name: /Stride frame/ });
  await expect(slider).toHaveValue('1');
  await expect(slider).toHaveAttribute('max', '12');
  const sprite = page.getByRole('img', { name: /pixel sprite/ });
  const picture = () =>
    sprite.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  await expect
    .poll(() =>
      sprite.evaluate((canvas: HTMLCanvasElement) =>
        canvas
          .getContext('2d')!
          .getImageData(0, 0, canvas.width, canvas.height)
          .data.some((value) => value !== 0),
      ),
    )
    .toBe(true);
  // Compare paused frames within this browser, without a platform-specific
  // reference image. A changing sprite alone would miss a frozen mesh.
  const model = page.locator('.shop-stage[data-turns] canvas');
  const solid = () =>
    model.screenshot().then((image) => image.toString('base64'));
  const front = await picture();
  const pose = await solid();
  await page.getByRole('button', { name: 'Previous frame' }).click();
  await expect(slider).toHaveValue('12');
  await expect.poll(picture).not.toBe(front);
  await expect.poll(solid).not.toBe(pose);
  await page.getByRole('button', { name: 'Next frame' }).click();
  await expect.poll(picture).toBe(front);
  await expect.poll(solid).toBe(pose);
  await page.getByRole('button', { name: 'Sprint', exact: true }).click();
  await expect(slider).toHaveAttribute('max', '8');
  await expect(sprite).toHaveAttribute('aria-label', /sprint/);
  await slider.fill('5');
  await expect(page.getByText('All four paws in the air')).toBeVisible();
  await page.getByRole('button', { name: 'Play' }).click();
  await expect.poll(() => slider.inputValue()).not.toBe('5');
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: 'Full cheeks' }).click();
  await expect(slider).toHaveValue('1');
  await expect(slider).toHaveAttribute('max', '12');
  await expect(page.getByRole('img', { name: /3D plush/ })).toHaveAttribute(
    'aria-label',
    /carrySeeds/,
  );
});
