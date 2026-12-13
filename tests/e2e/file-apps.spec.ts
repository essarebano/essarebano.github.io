import { expect, test, type Page } from '@playwright/test';

test('hides file apps from the launcher and taskbar', async ({
  page,
}, info) => {
  await page.goto('/');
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

async function command(page: Page, input: string) {
  const prompt = page.getByRole('textbox', { name: 'Terminal command' });
  await prompt.fill(input);
  await prompt.press('Enter');
  return page.getByRole('log').locator('.output').last();
}

test('Settings clears saved guest files only after confirmation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1150, height: 760 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Terminal', exact: true }).click();
  await command(page, 'echo Keep-me > Keep.txt');
  await expect(await command(page, 'cat Keep.txt')).toHaveText('Keep-me');

  await page.getByRole('button', { name: 'Open Settings' }).click();
  const reset = page.getByRole('button', { name: 'Reset guest files' });
  page.once('dialog', (dialog) => void dialog.dismiss());
  await reset.click();
  await page.getByRole('button', { name: 'Focus Terminal' }).click();
  await expect(await command(page, 'cat Keep.txt')).toHaveText('Keep-me');

  await page.getByRole('button', { name: 'Focus Settings' }).click();
  page.once('dialog', (dialog) => void dialog.accept());
  await reset.click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Guest files cleared.' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Focus Terminal' }).click();
  await expect(await command(page, 'ls')).toHaveText('(empty directory)');
});
