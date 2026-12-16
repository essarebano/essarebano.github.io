import { expect, test } from '@playwright/test';

test('hides file apps from the launcher and taskbar', async ({
  page,
}, info) => {
  await page.goto('/desktop.html');
  const fileApps = page.getByRole('button', {
    name: /^(Open )?(File explorer|Text editor)$/,
  });
  const settings = page.getByRole('button', { name: 'Settings', exact: true });
  await expect(settings).toBeVisible();
  await expect(fileApps).toHaveCount(0);
  if (info.project.name === 'desktop') {
    await settings.click();
    await expect(
      page.getByRole('button', { name: 'Open Terminal' }),
    ).toBeVisible();
    await expect(fileApps).toHaveCount(0);
  }
});
