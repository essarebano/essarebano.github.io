import type { Page } from '@playwright/test';

/** The Close control of an app. On phones it is in the menu named after it. */
export async function closeControl(page: Page, title: string) {
  const menu = page.getByRole('button', { name: title + ' menu', exact: true });
  const close = page.getByRole('button', {
    name: 'Close ' + title,
    exact: true,
  });
  if ((await menu.isVisible()) && !(await close.isVisible()))
    await menu.click();
  return close;
}
