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
  await page.goto('/');
  const launch = page.getByRole('button', {
    name: 'Architecture',
    exact: true,
  });
  await expect(launch).toBeVisible();
  expect(architectureRequests).toEqual([]);
  await launch.press('Enter');
  const window = page.getByRole('region', { name: 'Architecture' });
  await expect(
    window.getByRole('heading', { name: 'Planned application dependencies' }),
  ).toBeVisible();
  expect(architectureRequests).toHaveLength(1);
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
  await select.focus();
  await select.press('ArrowDown');
  await expect(
    window.getByRole('heading', { name: /ADR 0001:/ }),
  ).toBeVisible();
  await select.selectOption({ label: 'ADR 0008: Storage implementation' });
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
  await page.goto('/');
  await page.getByRole('button', { name: 'Architecture', exact: true }).click();
  const window = page.getByRole('region', { name: 'Architecture' });
  const select = window.getByRole('combobox', { name: 'Document' });
  await expect(select).toBeVisible();
  await window.getByText('Mermaid source', { exact: true }).click();
  const diagram = window.locator('pre');
  await expect(diagram).toBeVisible();
  await expect
    .poll(() =>
      diagram.evaluate((element) => element.scrollWidth <= element.clientWidth),
    )
    .toBe(true);
  await select.selectOption({ label: 'ADR 0003: Clean desktop persistence' });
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
