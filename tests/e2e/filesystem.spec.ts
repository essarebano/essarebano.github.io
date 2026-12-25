import { expect, test, type Page } from '@playwright/test';

test('lists mounts and reads case-sensitive virtual files in Terminal', async ({
  page,
}) => {
  await page.goto('/terminal.html');
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  const run = page.getByRole('button', { name: /^Run/ });
  const output = page.getByRole('log');
  for (const [command, expected] of [
    ['LS /', 'home/\nportfolio/\nsystem/\ntmp/'],
    [
      'cat /portfolio/README.txt',
      'Portfolio OS\nhttps://github.com/essarebano/essarebano.github.io',
    ],
    [
      'cat /portfolio/readme.txt',
      'Couldn’t find /portfolio/readme.txt. Check spelling and capitalization.',
    ],
    ['ls', '(empty directory)'],
    ['cat', 'Usage: cat path'],
  ]) {
    await input.fill(command);
    await run.click();
    await expect(output.locator('.output').last()).toHaveText(expected);
    if (command === 'cat /portfolio/readme.txt') {
      await page
        .getByRole('button', { name: 'List files in /portfolio' })
        .click();
      await expect(output.locator('.output').last()).toContainText(
        'README.txt',
      );
    }
  }
});

test('keeps read-only files available when guest database access fails', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', {
      get() {
        throw new DOMException('guest storage is blocked', 'SecurityError');
      },
    });
  });
  await page.goto('/terminal.html');
  await page
    .getByRole('textbox', { name: 'Terminal command' })
    .fill('ls /system');
  await page.getByRole('button', { name: /^Run/ }).click();
  await expect(page.getByRole('log')).toContainText('version.txt');
  await expect(page.getByRole('status')).toContainText(
    'Guest file storage is unavailable',
  );
});

async function seedGuestFiles(page: Page) {
  await page.goto('/terminal.html');
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  const run = page.getByRole('button', { name: /^Run/ });
  await input.fill('ls');
  await run.click();
  await expect(page.getByRole('log')).toContainText('(empty directory)');

  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('portfolio.guest-files', 1);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result;
          const transaction = database.transaction('files', 'readwrite');
          transaction.onabort = () => {
            database.close();
            reject(transaction.error);
          };
          transaction.oncomplete = () => {
            database.close();
            resolve();
          };
          transaction.objectStore('files').put(
            {
              version: 1,
              revision: 'seed',
              nodes: [
                [
                  '/home/guest/Projects',
                  { kind: 'directory', revision: 'folder-1' },
                ],
                [
                  '/home/guest/Projects/.postcard',
                  { kind: 'file', revision: 'file-2', text: 'Visitor note' },
                ],
                [
                  '/home/guest/Project Notes.txt ',
                  {
                    kind: 'file',
                    revision: 'file-1',
                    text: '<em>Saved notes</em>',
                  },
                ],
              ],
            },
            'guest',
          );
        };
      }),
  );
}

test('a guest Projects folder takes precedence and its postcard cannot unlock Hammy', async ({
  page,
}) => {
  await seedGuestFiles(page);
  await page.goto('/desktop.html');
  await page.getByRole('button', { name: 'Terminal', exact: true }).click();
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  const output = page.getByRole('log').locator('.output').last();
  const companion = page.getByRole('button', { name: 'Open Hammy' });
  await input.fill('cat Projects/.postcard');
  await input.press('Enter');
  await expect(output).toHaveText('Visitor note');
  await expect(companion).toHaveCount(0);
  await input.fill('cat /portfolio/Projects/.postcard');
  await input.press('Enter');
  await expect(companion).toBeVisible();
});

test('reads a saved guest file across sessions and clears it only after confirmation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1150, height: 760 });
  await seedGuestFiles(page);
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  const run = page.getByRole('button', { name: /^Run/ });
  for (const path of ['/terminal.html', '/desktop.html']) {
    await page.goto(path);
    if (path === '/desktop.html')
      await page.getByRole('button', { name: 'Terminal', exact: true }).click();
    await input.fill('cat ~/Project Notes.txt ');
    await run.click();
    const log = page.getByRole('log');
    await expect(log).toContainText('<em>Saved notes</em>');
    await expect(log.locator('em')).toHaveCount(0);
  }

  await page.getByRole('button', { name: 'Open Settings' }).click();
  const reset = page.getByRole('button', { name: 'Reset this desktop…' });
  const dialog = page.getByRole('dialog');
  const lastOutput = page.getByRole('log').locator('.output').last();
  await reset.click();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: 'Focus Terminal' }).click();
  await input.fill('cat ~/Project Notes.txt ');
  await run.click();
  await expect(lastOutput).toHaveText('<em>Saved notes</em>');

  await page.getByRole('button', { name: 'Focus Settings' }).click();
  await reset.click();
  await dialog.getByRole('button', { name: 'Reset' }).click();
  await expect(page.getByText('Desktop reset.')).toBeVisible();
  for (const reload of [false, true]) {
    // A refresh keeps Terminal, the app in front.
    if (reload) await page.reload();
    else
      await page.getByRole('button', { name: 'Terminal', exact: true }).click();
    await input.fill('ls');
    await run.click();
    await expect(lastOutput).toHaveText('(empty directory)');
  }
});

test('a space after a path is dropped unless a file has that name', async ({
  page,
}) => {
  await seedGuestFiles(page);
  await page.goto('/terminal.html');
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  const output = page.getByRole('log').locator('.output').last();
  for (const [command, expected] of [
    // Phone keyboards add the space after a word they complete.
    ['cd /portfolio/Projects ', '/portfolio/Projects'],
    ['cat PortfolioOS.txt ', /./],
    ['cd .. ', '/portfolio'],
    ['cat ~/Project Notes.txt ', '<em>Saved notes</em>'],
    ['ls README.txt', '/portfolio/README.txt is a file. Read it with cat.'],
    ['cat missing ', /^Couldn’t find \/portfolio\/missing\. Check spelling/],
  ] as const) {
    await input.fill(command);
    await input.press('Enter');
    await expect(output).toHaveText(expected);
    if (expected instanceof RegExp && command.startsWith('cat Portfolio'))
      await expect(output).not.toContainText('Couldn’t find');
  }
});
