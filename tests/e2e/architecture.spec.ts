import { readFileSync } from 'node:fs';
import { expect, test, type Locator } from '@playwright/test';

test('opens the architecture document on demand and shows repository sources', async ({
  page,
}) => {
  const architectureRequests: string[] = [];
  page.on('request', (request) => {
    if (/\/Architecture-[^/]+\.js$/.test(request.url())) {
      architectureRequests.push(request.url());
    }
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/desktop.html');
  const launch = page.getByRole('button', {
    name: 'Architecture',
    exact: true,
  });
  await expect(launch).toBeVisible();
  expect(architectureRequests).toEqual([]);
  await launch.press('Enter');
  const window = page.getByRole('region', { name: 'Architecture' });
  await expect(
    window.getByRole('heading', { name: 'How this desktop works' }),
  ).toBeVisible();
  expect(architectureRequests).toHaveLength(1);
  const sections = window
    .getByRole('group', { name: 'Sections' })
    .getByRole('button');
  const sectionHeights = await sections.evaluateAll((items) =>
    items.map((el) => el.clientHeight),
  );
  expect(new Set(sectionHeights).size).toBe(1);
  await window.getByRole('button', { name: 'Window launch' }).press('Enter');
  await expect(
    window.getByRole('heading', { name: 'Opening Terminal' }),
  ).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(
    window.getByRole('button', { name: '1. Launcher' }),
  ).toBeFocused();
  await window.getByRole('button', { name: '2. Window runtime' }).click();
  await expect(
    window.getByRole('link', { name: /windows.ts/ }),
  ).toHaveAttribute('href', /runtime\/src\/windows.ts$/);
  await window
    .getByRole('combobox', { name: 'Document' })
    .selectOption('roadmap');
  await expect(
    window.getByRole('heading', { name: 'Planned application dependencies' }),
  ).toBeVisible();
  await expect(window.getByRole('listitem').first()).toContainText(
    'Desktop / mobile / professional pages',
  );
  await expect(window.getByRole('listitem').first()).toContainText(
    'Application host',
  );
  await window.getByText('Mermaid source', { exact: true }).click();
  await expect(window.locator('pre')).toContainText('flowchart TD');
  await expect(
    window.getByRole('link', { name: /architecture source/ }),
  ).toHaveAttribute('href', /\/docs\/portfolio-os\/ARCHITECTURE\.md$/);

  const select = window.getByRole('combobox', { name: 'Document' });
  await select.selectOption({
    label: '0001 · Workspace',
  });
  await expect(
    window.getByRole('heading', { name: /ADR 0001:/ }),
  ).toBeVisible();
  await select.selectOption({ label: '0008 · Storage' });
  await expect(
    window.getByRole('heading', { name: 'ADR 0008: Storage implementation' }),
  ).toBeVisible();
  await expect(window.getByText('Status: Proposed')).toBeVisible();
  await expect(
    window.getByRole('link', { name: /this decision/ }),
  ).toHaveAttribute(
    'href',
    /\/docs\/decisions\/0008-storage-implementation\.md$/,
  );
  await expect(
    window.getByRole('link', { name: 'architecture notes' }),
  ).toHaveAttribute(
    'href',
    /\/docs\/portfolio-os\/ARCHITECTURE\.md#persistence$/,
  );
});

test('keeps the architecture viewer usable on a narrow touch-size screen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 650 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/desktop.html');
  await page.getByRole('button', { name: 'Architecture', exact: true }).click();
  const window = page.getByRole('region', { name: 'Architecture' });
  const select = window.getByRole('combobox', { name: 'Document' });
  await expect(select).toBeVisible();
  await select.selectOption('roadmap');
  await window.getByText('Mermaid source', { exact: true }).click();
  const diagram = window.locator('pre');
  await expect(diagram).toBeVisible();
  await expect
    .poll(() =>
      diagram.evaluate((element) => element.scrollWidth <= element.clientWidth),
    )
    .toBe(true);
  await select.selectOption({ label: 'Issue dependencies' });
  const image = window.getByRole('img', {
    name: /Map of release and implementation prerequisites/,
  });
  await expect(image).toBeVisible();
  await expect
    .poll(() =>
      image.evaluate((element: HTMLImageElement) => element.naturalWidth),
    )
    .toBeGreaterThan(0);
  await expect
    .poll(async () => (await image.boundingBox())?.width ?? 0)
    .toBeLessThan(320);
  await window.getByRole('button', { name: 'Zoom in' }).click();
  expect((await image.boundingBox())!.width).toBeGreaterThan(320);
  await window.getByRole('button', { name: 'Fit' }).click();
  expect((await image.boundingBox())!.width).toBeLessThan(320);
  for (const name of ['Text version', 'Mermaid source']) {
    expect(
      (await window.getByText(name, { exact: true }).boundingBox())!.height,
    ).toBeGreaterThanOrEqual(44);
  }
  await window.getByText('Text version', { exact: true }).click();
  await expect(window.getByRole('listitem')).toHaveCount(23);
  await expect(
    window.getByRole('listitem').filter({ hasText: 'Formal V01 prerequisite' }),
  ).toBeVisible();
  await select.selectOption({ label: '0003 · Persistence' });
  await expect(
    window.getByRole('heading', {
      name: 'ADR 0003: Clean desktop persistence',
    }),
  ).toBeVisible();
  await expect(window.getByText('Status: Approved')).toBeVisible();
  await expect
    .poll(() =>
      window.evaluate((element) => element.scrollWidth <= element.clientWidth),
    )
    .toBe(true);
  await page.getByRole('button', { name: 'Home', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Architecture', exact: true }),
  ).toBeVisible();
});

test('displays both rendered diagrams with expandable Mermaid source and a full-size image', async ({
  page,
}) => {
  const sourceRoot =
    'https://github.com/essarebano/essarebano.github.io/blob/main/docs/portfolio-os/diagrams/';
  await page
    .context()
    .route(`${sourceRoot}*.mmd`, (route) =>
      route.fulfill({ contentType: 'text/plain', body: 'Diagram source' }),
    );
  const diagramRequests: string[] = [];
  page.on('request', (request) => {
    if (
      /\/(build-and-release|issue-dependencies)-[^/]+\.svg$/.test(request.url())
    ) {
      diagramRequests.push(request.url());
    }
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/desktop.html');
  await page
    .getByRole('button', { name: 'Architecture', exact: true })
    .press('Enter');
  const viewer = page.getByRole('region', { name: 'Architecture window' });
  const picker = viewer.getByRole('combobox', { name: 'Document' });
  await expect(picker).toBeVisible();
  expect(diagramRequests).toEqual([]);
  await picker.press('ArrowDown');
  await expect(
    viewer.getByRole('heading', { name: 'System diagram' }),
  ).toBeVisible();
  await picker.press('ArrowDown');

  for (const { title, alt, source, filename, edges } of [
    {
      title: 'Build and release workflow',
      alt: /from a scoped branch/,
      source: 'Owner approves the waiting release',
      filename: 'build-and-release.mmd',
      edges: 13,
    },
    {
      title: 'Issue dependencies',
      alt: /Map of release and implementation prerequisites/,
      source: 'Nine-app qualification',
      filename: 'issue-dependencies.mmd',
      edges: 23,
    },
  ]) {
    await expect(viewer.getByRole('heading', { name: title })).toBeVisible();
    const sourceLink = viewer.getByRole('link', {
      name: 'View this diagram on GitHub (new tab)',
    });
    await expect(sourceLink).toHaveAttribute('href', sourceRoot + filename);
    const [sourceTab] = await Promise.all([
      page.waitForEvent('popup'),
      sourceLink.press('Enter'),
    ]);
    await expect(sourceTab).toHaveURL(sourceRoot + filename);
    expect(await sourceTab.evaluate(() => window.opener === null)).toBe(true);
    await sourceTab.close();
    await expect(viewer.getByRole('heading', { name: title })).toBeVisible();
    const image = viewer.getByRole('img', { name: alt });
    await expect(image).toBeVisible();
    await expect
      .poll(() =>
        image.evaluate((element: HTMLImageElement) => element.naturalWidth),
      )
      .toBeGreaterThan(300);
    const textVersion = viewer.getByText('Text version', { exact: true });
    await textVersion.press('Enter');
    await expect(viewer.getByRole('listitem')).toHaveCount(edges);
    await expect(
      viewer.getByRole('listitem').filter({ hasText: source }).first(),
    ).toBeVisible();
    await textVersion.press('Enter');
    const summary = viewer.getByText('Mermaid source', { exact: true });
    await summary.press('Enter');
    await expect(viewer.locator('pre')).toBeVisible();
    await expect(viewer.locator('pre')).toContainText(source);
    const downloadLink = viewer.getByRole('link', {
      name: 'Download Mermaid source',
    });
    const response = await page.request.get(
      await downloadLink.evaluate((link: HTMLAnchorElement) => link.href),
    );
    expect(response.ok()).toBe(true);
    expect(await response.text()).toBe(
      await viewer.locator('pre').textContent(),
    );
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      downloadLink.press('Enter'),
    ]);
    expect(download.suggestedFilename()).toBe(filename);
    expect(await download.failure()).toBeNull();
    if (title === 'Build and release workflow') await picker.press('ArrowDown');
  }

  expect(diagramRequests).toHaveLength(2);
  const link = viewer.getByRole('link', {
    name: 'Open full-size diagram (new tab)',
  });
  const [popup] = await Promise.all([
    page.waitForEvent('popup'),
    link.press('Enter'),
  ]);
  await expect(popup).toHaveURL(/\/issue-dependencies-[^/]+\.svg$/);
  await expect(popup.locator('svg')).toContainText('Shared revisioned');
  await popup.close();

  await page.setViewportSize({ width: 1280, height: 900 });
  await viewer.getByRole('button', { name: 'Maximize Architecture' }).click();
  const map = viewer.getByRole('img', { name: /Map of release/ });
  await expect
    .poll(async () => (await map.boundingBox())?.width ?? 0)
    .toBeGreaterThan(1000);
});

test('opens with the system diagram and lists every connection', async ({
  page,
}) => {
  const images: string[] = [];
  page.on('request', (request) => {
    if (/\/system-[^/]+\.svg$/.test(request.url())) images.push(request.url());
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/desktop.html');
  const launch = page.getByRole('button', {
    name: 'Architecture',
    exact: true,
  });
  await expect(launch).toBeVisible();
  expect(images).toEqual([]);
  await launch.click();
  const viewer = page.getByRole('region', { name: 'Architecture window' });
  await expect(viewer.getByRole('img')).toHaveAccessibleName(/^System diagram/);
  await expect(viewer.getByRole('img')).toBeInViewport();
  expect(images).toHaveLength(1);

  await viewer.getByText('Text version', { exact: true }).click();
  const source = readFileSync('docs/portfolio-os/diagrams/system.mmd', 'utf8');
  const rows = viewer.getByRole('listitem');
  await expect(rows).toHaveCount(source.match(/->/g)!.length);
  await expect(
    rows.filter({ hasText: 'React desktop host connects to Window runtime' }),
  ).toHaveCount(1);
  await expect(
    rows.filter({ hasText: 'Guest storage adapter connects to IndexedDB' }),
  ).toHaveCount(1);
});

test('text below a diagram stays in place while it loads', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // The wallpaper is an SVG too, and holding it would hold the page.
  await page.goto('/desktop.html');
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/assets/*.svg', async (route) => {
    await held;
    await route.continue();
  });
  await page.getByRole('button', { name: 'Architecture', exact: true }).click();
  const viewer = page.getByRole('region', { name: 'Architecture window' });
  const picker = viewer.getByRole('combobox', { name: 'Document' });
  const image = viewer.getByRole('img');
  const loaded = () =>
    image.evaluate((element: HTMLImageElement) => element.naturalWidth > 0);
  const places = [];
  for (const id of ['system', 'build-and-release', 'issue-dependencies']) {
    await picker.selectOption(id);
    await expect(image).toBeAttached();
    expect(await loaded()).toBe(false);
    places.push({
      id,
      image: await image.boundingBox(),
      below: await viewer.getByText('Text version').boundingBox(),
    });
  }
  release();
  for (const { id, ...before } of places) {
    await picker.selectOption(id);
    await expect.poll(loaded).toBe(true);
    expect(await image.boundingBox()).toEqual(before.image);
    expect(await viewer.getByText('Text version').boundingBox()).toEqual(
      before.below,
    );
    // The reserved size has the shape of the exported file.
    const [reserved, exported] = await image.evaluate(
      (element: HTMLImageElement) => [
        [element.width / element.height],
        [element.naturalWidth / element.naturalHeight],
      ],
    );
    expect(reserved[0]).toBeCloseTo(exported[0], 1);
  }
});

test.describe('a diagram on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  // The part of the picture, from 0 to 1, in the middle of its scrolling area.
  const middle = (area: Locator) =>
    area.evaluate((view) => {
      const image = view.querySelector('img')!.getBoundingClientRect();
      const box = view.getBoundingClientRect();
      return [
        (box.left + box.width / 2 - image.left) / image.width,
        (box.top + box.height / 2 - image.top) / image.height,
      ];
    });
  const same = async (area: Locator, before: number[]) => {
    const after = await middle(area);
    expect(after[0]).toBeCloseTo(before[0], 1);
    expect(after[1]).toBeCloseTo(before[1], 1);
  };

  test('opens full screen where it was tapped, at a readable size', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/desktop.html');
    await page
      .getByRole('button', { name: 'Architecture', exact: true })
      .click();
    const viewer = page.getByRole('region', { name: 'Architecture window' });
    await viewer
      .getByRole('combobox', { name: 'Document' })
      .selectOption('issue-dependencies');
    const preview = viewer.getByRole('region', { name: 'Diagram preview' });
    const box = (await preview.getByRole('img').boundingBox())!;
    await preview.getByRole('img').click({
      position: { x: box.width * 0.6, y: box.height * 0.55 },
    });
    const dialog = page.getByRole('dialog', {
      name: 'Issue dependencies, full screen',
    });
    await expect(dialog).toBeVisible();
    expect(await dialog.boundingBox()).toEqual({
      x: 0,
      y: 0,
      width: 390,
      height: 844,
    });
    const area = dialog.getByRole('region', { name: 'Full-screen diagram' });
    const image = area.getByRole('img');
    // Labels are 15px in the file, and one image pixel is one CSS pixel here.
    // The file can still be on its way, although its space is reserved.
    await expect
      .poll(() =>
        image.evaluate((element: HTMLImageElement) => element.naturalWidth),
      )
      .toBe((await image.boundingBox())!.width);
    const [x, y] = await middle(area);
    expect(x).toBeCloseTo(0.6, 1);
    expect(y).toBeCloseTo(0.55, 1);
    expect(
      await page.locator('html').evaluate((html) => html.scrollWidth),
    ).toBe(390);
    for (const control of await dialog.getByRole('button').all()) {
      const { width, height } = (await control.boundingBox())!;
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
    }

    const before = await middle(area);
    await dialog.getByRole('button', { name: 'Zoom in' }).click();
    await expect(dialog.getByLabel('Zoom level')).toHaveText('2×');
    await same(area, before);
    await dialog.getByRole('button', { name: 'Zoom out' }).click();
    await expect(dialog.getByLabel('Zoom level')).toHaveText('1×');
    await same(area, before);
    await dialog.getByRole('button', { name: 'Fit' }).click();
    await expect
      .poll(async () => (await image.boundingBox())!.width)
      .toBeLessThan(390);
  });

  test('a pinch zooms the diagram around the fingers', async ({ browser }) => {
    const context = await browser.newContext({
      hasTouch: true,
      viewport: { width: 390, height: 844 },
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    await page.goto('/desktop.html');
    await page
      .getByRole('button', { name: 'Architecture', exact: true })
      .click();
    await page.getByRole('button', { name: 'Full screen' }).click();
    const dialog = page.getByRole('dialog');
    const area = dialog.getByRole('region', { name: 'Full-screen diagram' });
    const before = await middle(area);
    const box = (await area.boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const client = await context.newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove', apart: number) =>
      client.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: [
          { x: x - apart, y, id: 0 },
          { x: x + apart, y, id: 1 },
        ],
      });
    await touch('touchStart', 50);
    for (const apart of [60, 70, 80, 90, 100]) await touch('touchMove', apart);
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
    await expect(dialog.getByLabel('Zoom level')).toHaveText('2×');
    await same(area, before);
    expect(await page.evaluate(() => visualViewport!.scale)).toBe(1);
    await context.close();
  });

  test('full screen keeps focus and gives it back', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/desktop.html');
    await page
      .getByRole('button', { name: 'Architecture', exact: true })
      .click();
    const open = page.getByRole('button', { name: 'Full screen' });
    const dialog = page.getByRole('dialog');
    const close = dialog.getByRole('button', { name: 'Close' });
    await open.press('Enter');
    await expect(close).toBeFocused();
    // Tab never reaches the desktop behind the dialog.
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab');
      expect(
        await page.evaluate(
          () =>
            document.activeElement === document.body ||
            !!document.activeElement?.closest('dialog'),
        ),
      ).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(open).toBeFocused();

    await open.click();
    await close.click();
    await expect(dialog).toHaveCount(0);
    await expect(open).toBeFocused();

    await open.click();
    await expect(dialog).toBeVisible();
    await page.goBack();
    await expect(dialog).toHaveCount(0);
    await expect(open).toBeFocused();
  });

  test('zooming the preview keeps the same part in view', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/desktop.html');
    await page
      .getByRole('button', { name: 'Architecture', exact: true })
      .click();
    const area = page.getByRole('region', { name: 'Diagram preview' });
    const before = await middle(area);
    const zoomIn = page.getByRole('button', { name: 'Zoom in' });
    for (const level of ['2×', '4×']) {
      await zoomIn.click();
      await expect(page.getByLabel('Zoom level')).toHaveText(level);
      await same(area, before);
    }
    await page.getByRole('button', { name: 'Zoom out' }).click();
    await same(area, before);
  });

  test('Fit shows the whole of a wide diagram on the smallest phone', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/desktop.html#app=architecture&doc=issue-dependencies');
    await page.getByRole('button', { name: 'Full screen' }).click();
    const dialog = page.getByRole('dialog');
    const area = dialog.getByRole('region', { name: 'Full-screen diagram' });
    const overflow = () =>
      area.evaluate((view) => [
        view.scrollWidth - view.clientWidth,
        view.scrollHeight - view.clientHeight,
      ]);
    expect((await overflow())[0]).toBeGreaterThan(0);
    await dialog.getByRole('button', { name: 'Fit' }).click();
    await expect.poll(overflow).toEqual([0, 0]);
    // That is also as far as the button goes.
    const zoomOut = dialog.getByRole('button', { name: 'Zoom out' });
    await expect(zoomOut).toHaveAttribute('aria-disabled', 'true');
    await dialog.getByRole('button', { name: 'Zoom in' }).click();
    await zoomOut.click();
    await expect.poll(overflow).toEqual([0, 0]);
  });

  test('Back closes only the picture, and closing it leaves no extra step', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const link = '/desktop.html#app=architecture&doc=issue-dependencies';
    const open = page.getByRole('button', { name: 'Full screen' });
    const dialog = page.getByRole('dialog');
    const picture = () => page.evaluate(() => Boolean(history.state?.picture));
    const reader = page.getByRole('region', { name: 'Document content' });

    // By link, where the entry below belongs to another page.
    await page.goto('/about/');
    await page.goto(link);
    await open.scrollIntoViewIfNeeded();
    const place = await reader.evaluate((el) => {
      el.scrollTop = 40;
      return el.scrollTop;
    });
    await open.click();
    await expect(dialog).toBeVisible();
    await page.goBack();
    await expect(dialog).toHaveCount(0);
    await expect(open).toBeFocused();
    await expect(page).toHaveURL(link);
    expect(await reader.evaluate((el) => el.scrollTop)).toBe(place);
    // Forward has no picture to show and stays put.
    await page.evaluate(() => history.forward());
    await expect.poll(picture).toBe(false);
    await expect(dialog).toHaveCount(0);

    for (const close of ['Close', 'Escape']) {
      await open.click();
      await expect.poll(picture).toBe(true);
      if (close === 'Close')
        await dialog.getByRole('button', { name: 'Close' }).click();
      else await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
      await expect.poll(picture).toBe(false);
      await expect(open).toBeFocused();
      await expect(page).toHaveURL(link);
    }

    // A refresh closes the picture and steps off its entry.
    await open.click();
    await expect.poll(picture).toBe(true);
    await page.reload();
    await expect(open).toBeVisible();
    await expect.poll(picture).toBe(false);
    await expect(dialog).toHaveCount(0);
    await expect(page).toHaveURL(link);
    await page.goBack();
    await expect(page).toHaveURL('/about/');

    // From the launcher, Back still leads there afterwards.
    await page.goto('/desktop.html');
    const architecture = page.getByRole('button', {
      name: 'Architecture',
      exact: true,
    });
    await architecture.click();
    await open.click();
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect.poll(picture).toBe(false);
    await open.click();
    await expect(dialog).toBeVisible();
    await page.goBack();
    await expect(dialog).toHaveCount(0);
    await expect(open).toBeVisible();
    await page.goBack();
    await expect(architecture).toBeFocused();
    await page.goBack();
    await expect(page).toHaveURL('/about/');
  });
});
