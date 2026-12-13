import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 1150, height: 760 }, reducedMotion: 'reduce' });

const explorer = (page: Page) =>
  page.getByRole('region', { name: 'File explorer' });
const editor = (page: Page) =>
  page.getByRole('region', { name: 'Text editor' });
const content = (page: Page) =>
  editor(page).getByRole('textbox', { name: 'Content' });

async function openExplorer(page: Page) {
  await page.goto('/');
  await page
    .getByRole('button', { name: 'File explorer', exact: true })
    .press('Enter');
}

async function focusExplorer(page: Page) {
  await page
    .getByRole('button', { name: 'Focus File explorer' })
    .press('Enter');
}

async function createFile(page: Page, name: string, text: string) {
  await explorer(page).getByRole('button', { name: 'New file' }).press('Enter');
  const path = editor(page).getByRole('textbox', { name: 'File path' });
  await path.fill('/home/guest/' + name);
  await path.press('Tab');
  await expect(content(page)).toBeFocused();
  await page.keyboard.insertText(text);
  await page.keyboard.press('Tab');
  await expect(
    editor(page).getByRole('button', { name: 'Save', exact: true }),
  ).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(editor(page).getByRole('status')).toContainText(/Saved/);
}

async function terminalRead(page: Page, input: string, expected: string) {
  const switcher = page.getByRole('button', {
    name: /^(Open|Focus|Restore) Terminal$/,
  });
  await switcher.press('Enter');
  const command = page.getByRole('textbox', { name: 'Terminal command' });
  await command.fill(input);
  await command.press('Enter');
  await expect(page.getByRole('log').locator('.output').last()).toHaveText(
    expected,
  );
}

test('shares keyboard edits across Explorer, Editor and Terminal after reload', async ({
  page,
}) => {
  await openExplorer(page);
  await createFile(page, 'Notes.txt', 'Shared notes');
  await expect(
    explorer(page).getByRole('button', { name: 'Notes.txt' }),
  ).toBeVisible();
  await terminalRead(page, 'cat ~/Notes.txt', 'Shared notes');

  await openExplorer(page);
  await explorer(page)
    .getByRole('button', { name: 'Notes.txt' })
    .press('Enter');
  await expect(content(page)).toHaveValue('Shared notes');
  await content(page).fill('Discard this draft');
  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('button', { name: 'Close Text editor' }).press('Enter');
  await focusExplorer(page);
  await explorer(page)
    .getByRole('button', { name: 'Notes.txt' })
    .press('Enter');
  await expect(content(page)).toHaveValue('Shared notes');
  await terminalRead(page, 'ls', 'Notes.txt');
});

test('keeps an unsaved edit when close is canceled and verifies both stale-write recoveries', async ({
  page,
  context,
}) => {
  await openExplorer(page);
  await createFile(page, 'Notes.txt', 'Base');
  await content(page).fill('Draft to preserve');
  page.once('dialog', (dialog) => void dialog.dismiss());
  await page.getByRole('button', { name: 'Close Text editor' }).click();
  await expect(content(page)).toHaveValue('Draft to preserve');

  const other = await context.newPage();
  await openExplorer(other);
  await explorer(other).getByRole('button', { name: 'Notes.txt' }).click();
  await expect(content(other)).toHaveValue('Base');
  await content(other).fill('Other tab');
  await editor(other)
    .getByRole('button', { name: 'Save', exact: true })
    .click();
  await expect(editor(other).getByRole('status')).toHaveText('Saved.');

  await editor(page).getByRole('button', { name: 'Save', exact: true }).click();
  await expect(editor(page).getByRole('status')).toContainText(
    'The file changed.',
  );
  await expect(
    editor(page).getByRole('textbox', { name: 'Copy path' }),
  ).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(editor(page).getByRole('status')).toContainText(
    'The file changed.',
  );
  await editor(page).getByRole('button', { name: 'Save copy' }).click();
  await expect(
    editor(page).getByRole('button', { name: 'Save', exact: true }),
  ).toBeFocused();
  await expect(editor(page).getByRole('status')).toHaveText('Saved.');
  await terminalRead(page, 'cat Notes.txt', 'Other tab');
  await terminalRead(page, 'cat Copy of Notes.txt', 'Draft to preserve');
  await focusExplorer(page);

  await explorer(page)
    .getByRole('button', { name: 'Notes.txt', exact: true })
    .click();
  await expect(content(page)).toHaveValue('Other tab');
  await content(page).fill('Confirmed overwrite');
  await content(other).fill('Second update');
  await editor(other)
    .getByRole('button', { name: 'Save', exact: true })
    .click();
  await expect(editor(other).getByRole('status')).toHaveText('Saved.');
  await editor(page).getByRole('button', { name: 'Save', exact: true }).click();
  await editor(page).getByRole('button', { name: 'Overwrite file' }).click();
  await expect(editor(page).getByRole('status')).toHaveText('Saved.');
  await terminalRead(page, 'cat Notes.txt', 'Confirmed overwrite');
});

test('protects trusted files and resets guest files only after confirmation', async ({
  page,
}) => {
  await openExplorer(page);
  await createFile(page, 'Keep.txt', 'Keep me');
  await focusExplorer(page);
  const reset = explorer(page).getByRole('button', {
    name: 'Reset guest files',
  });
  page.once('dialog', (dialog) => void dialog.dismiss());
  await reset.click();
  await expect(
    explorer(page).getByRole('button', { name: 'Keep.txt' }),
  ).toBeVisible();
  page.once('dialog', (dialog) => void dialog.accept());
  await reset.click();
  await expect(explorer(page).getByRole('status')).toHaveText(
    'Guest files cleared.',
  );
  await terminalRead(page, 'ls', '(empty directory)');
  await openExplorer(page);
  await expect(
    explorer(page).getByRole('button', { name: 'Keep.txt' }),
  ).toHaveCount(0);

  for (let count = 0; count < 2; count++)
    await explorer(page)
      .getByRole('button', { name: 'Up', exact: true })
      .click();
  await explorer(page).getByRole('button', { name: 'system/' }).press('Enter');
  await expect(
    explorer(page).getByText('/system', { exact: true }).locator('..'),
  ).toBeFocused();
  await explorer(page)
    .getByRole('button', { name: 'version.txt' })
    .press('Enter');
  await expect(editor(page).getByText('This file is read-only.')).toBeVisible();
  await expect(content(page)).toHaveAttribute('readonly', '');
  await expect(
    editor(page).getByRole('button', { name: 'Save', exact: true }),
  ).toBeDisabled();
});

test('reports failed durable saves as session-only and does not resurrect them after reload', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const transaction = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function (stores, mode, options) {
      if (mode === 'readwrite')
        throw new DOMException('Test failed write', 'QuotaExceededError');
      return transaction.call(this, stores, mode, options);
    };
  });
  await openExplorer(page);
  await createFile(page, 'Session.txt', 'Memory only');
  await expect(editor(page).getByRole('status')).toHaveText(
    'Saved for this session only.',
  );
  await terminalRead(page, 'cat Session.txt', 'Memory only');
  await openExplorer(page);
  await terminalRead(
    page,
    'cat Session.txt',
    'NOT_FOUND: /home/guest/Session.txt',
  );
});

test('opens a saved file from the compact launcher', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await openExplorer(page);
  await createFile(page, 'Compact.txt', 'Compact draft');
  const home = page.getByRole('button', { name: 'Home', exact: true });
  await home.click();
  await page
    .getByRole('button', { name: 'File explorer', exact: true })
    .click();
  await explorer(page).getByRole('button', { name: 'Compact.txt' }).click();
  await expect(content(page)).toHaveValue('Compact draft');
  await expect
    .poll(() =>
      editor(page).evaluate(
        (element) => element.scrollWidth <= element.clientWidth,
      ),
    )
    .toBe(true);
});

test('Settings keeps both a saved guest file and an unsaved edit on cancel, then clears both on confirmation', async ({
  page,
}) => {
  await openExplorer(page);
  await createFile(page, 'Keep.txt', 'Saved');
  await content(page).fill('Unsaved');
  await page.getByRole('button', { name: 'Open Settings' }).click();
  const settings = page.getByRole('region', { name: 'Settings window' });
  const reset = settings.getByRole('button', { name: 'Reset guest files' });
  page.once('dialog', (dialog) => void dialog.dismiss());
  await reset.click();
  await expect(content(page)).toHaveValue('Unsaved');
  await terminalRead(page, 'cat Keep.txt', 'Saved');
  await page.getByRole('button', { name: 'Focus Settings' }).click();
  page.once('dialog', (dialog) => void dialog.accept());
  await reset.click();
  await expect(settings.getByRole('status')).toHaveText('Guest files cleared.');
  await expect(content(page)).toHaveValue('');
  await terminalRead(page, 'ls', '(empty directory)');
});

test('a guest postcard can be read without unlocking the companion', async ({
  page,
}) => {
  await openExplorer(page);
  await createFile(page, '.postcard', 'Visitor note');
  await terminalRead(page, 'cat .postcard', 'Visitor note');
  await expect(page.getByRole('button', { name: 'Open Dedenne' })).toHaveCount(
    0,
  );
});
