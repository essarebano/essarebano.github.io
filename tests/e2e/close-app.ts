import { expect, type Page } from '@playwright/test';

/** The Close control of an app. On phones it is in the menu named after it. */
export async function closeControl(page: Page, title: string) {
  const menu = page.getByRole('button', { name: title + ' menu', exact: true });
  const close = page.getByRole('button', {
    name: 'Close ' + title,
    exact: true,
  });
  // A resize just before this can still replace the menu with a title bar.
  await expect(async () => {
    if (!(await close.isVisible())) await menu.click({ timeout: 500 });
    await expect(close).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 5000 });
  return close;
}
