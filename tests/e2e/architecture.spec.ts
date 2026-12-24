import { expect, test } from '@playwright/test';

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
      /\/(build-and-release|issue-dependencies)-[^/]+\.png$/.test(request.url())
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
      .toBeGreaterThan(900);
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
  await expect(popup).toHaveURL(/\/issue-dependencies-[^/]+\.png$/);
  await expect
    .poll(() =>
      popup
        .locator('img')
        .evaluate((element: HTMLImageElement) => element.naturalWidth),
    )
    .toBeGreaterThan(3000);
  await popup.close();

  await page.setViewportSize({ width: 1280, height: 900 });
  await viewer.getByRole('button', { name: 'Maximize Architecture' }).click();
  const map = viewer.getByRole('img', { name: /Map of release/ });
  await expect
    .poll(async () => (await map.boundingBox())?.width ?? 0)
    .toBeGreaterThan(1000);
});
